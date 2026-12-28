"""Switch engine: lock -> backup -> edit -> restart -> verify -> (rollback) -> record.

Rollback only ever restores gluetun.env from the backup taken by this job.
"""

from __future__ import annotations

import asyncio
import fcntl
import json
import os
import re
import time
import uuid
from dataclasses import asdict, dataclass, field
from datetime import datetime, timezone
from pathlib import Path
from typing import Awaitable, Callable

import httpx

from . import envfile
from .clients import CheckError, is_blocked_answer, is_real_answer, short_error
from .config import Settings
from .countries import canonical
from .servers import Catalog, CatalogLoader, ServersError
from .virtual import VirtualIndex

BLOCK_CANDIDATES = (
    "doubleclick.net",
    "ad.doubleclick.net",
    "googleadservices.com",
    "ads.google.com",
    "pagead2.googlesyndication.com",
    "adservice.google.com",
    "googlesyndication.com",
    "app-measurement.com",
    "ads.yahoo.com",
    "adnxs.com",
    "ads.linkedin.com",
    "analytics.tiktok.com",
)
MIN_BLOCK_SAMPLES = 3
MISMATCH_LIMIT = 3  # identical country mismatches in a row -> fail now
GLUETUN_CHECKS = ("Gluetun VPN", "Exit IP")


def virtual_warning(chosen: str, reported: str) -> str:
    return (f"Virtual location: this IP is registered to {chosen}, but location databases may place it in "
            f"{reported}. Most sites should see {chosen}; some may see {reported}.")
HISTORY_KEEP = 200


class SwitchRejected(Exception):
    """Request refused before anything was changed."""

    def __init__(self, message: str, status: int = 400):
        super().__init__(message)
        self.status = status


@dataclass
class CheckResult:
    ok: bool
    detail: str
    fatal: bool = False  # don't retry, fail now
    transient: bool = False  # connection hiccup: retry soon, not a reading


@dataclass
class Event:
    ts: float
    stage: str
    status: str  # info | running | ok | fail | warn
    message: str
    deadline: float | None = None  # epoch seconds, set on the "Verifying" event
    phase: str = ""  # human stage at the time of the event (see Job.phase)


@dataclass
class Job:
    id: str
    kind: str  # switch | restore
    from_country: str
    to_country: str
    started: float
    finished: float | None = None
    result: str = "running"  # running | success | rolled_back | rollback_failed | aborted
    # preparing | stopping | restarting | verifying | ready | rolling_back | rolled_back | rollback_failed | aborted
    phase: str = "preparing"
    backup: str | None = None
    failures: list[str] = field(default_factory=list)
    warnings: list[str] = field(default_factory=list)
    exit_ip: str | None = None
    exit_country: str | None = None
    virtual: bool = False
    verify_started: float | None = None   # epoch seconds, for the UI timer
    verify_deadline: float | None = None  # epoch seconds
    events: list[Event] = field(default_factory=list)

    def summary(self) -> dict:
        d = asdict(self)
        d.pop("events")
        d["reason"] = plain_reason(self.failures[0], self.to_country) if self.failures else None
        return d


def plain_reason(failure: str, target: str) -> str:
    """One plain-language sentence for the first failure (no IPs)."""
    f = failure
    for prefix in ("verify: ", "rollback: ", "restore: "):
        if f.startswith(prefix):
            f = f[len(prefix):]
            break
    if "HOME IP" in f:
        return "Traffic was leaving through your home connection instead of the VPN."
    m = re.search(r"exit IP \S+ is in (.+)$", f)
    if m:
        return f"The VPN exit was in {m.group(1)}."
    m = re.search(r"reported in '([^']*)', expected (.+?)(?: \(|$)", f)
    if m:
        return f"The exit IP was located in {m.group(1) or 'an unknown country'} instead of {m.group(2)}."
    table = [
        ("Containers", "Some containers of the VPN stack did not become healthy."),
        ("Gluetun VPN", "The VPN tunnel did not connect."),
        ("Exit IP", "The VPN's exit IP could not be checked."),
        ("DNS via exit node", "DNS through the exit node did not work."),
        ("Ad blocking parity", "The VPN Pi-hole did not block ads like the main Pi-hole."),
        ("qBittorrent", "qBittorrent did not come back."),
        ("Coolify restart request failed", "Coolify did not accept the restart request."),
        ("stack did not go down", "The VPN stack did not restart."),
        ("forced failure", "Test mode forced this switch to fail."),
        ("home public IP", "Your home connection could not be checked, so nothing was changed."),
        ("Coolify API not usable", "Coolify could not be reached, so nothing was changed."),
        ("internal error", "The app hit an unexpected error."),
        ("restore failed", "The backup could not be restored."),
    ]
    for key, text in table:
        if key in f:
            return text
    return "A verification check failed."


def describe(exc: Exception) -> str:
    return str(exc) if isinstance(exc, CheckError) and str(exc) else short_error(exc)


_IP_RE = re.compile(r"\b\d{1,3}(?:\.\d{1,3}){3}\b")


def short_reason(failure: str) -> str:
    """'verify: Exit IP: exit IP 1.2.3.4 ...' -> 'Exit IP check failed'. No IPs or details."""
    text = failure
    for prefix in ("verify: ", "rollback: ", "restore: "):
        if text.startswith(prefix):
            text = text[len(prefix):]
            break
    parts = text.split(": ")
    if len(parts) >= 2 and len(parts[0]) <= 30:
        reason = f"{parts[0]} check failed"
    else:
        reason = text.split(" (")[0]
    return _IP_RE.sub("<ip>", reason)[:90]


def utc_iso(ts: float) -> str:
    return datetime.fromtimestamp(ts, timezone.utc).isoformat(timespec="seconds")


class Switcher:
    def __init__(self, settings: Settings, ops, catalog_loader: CatalogLoader,
                 clock: Callable[[], float] = time.monotonic, push=None, virtual: VirtualIndex | None = None):
        self.s = settings
        self.ops = ops
        self.push = push
        self.virtual = virtual or VirtualIndex(None)
        self.catalog_loader = catalog_loader
        self.clock = clock
        self.job: Job | None = None
        self._task: asyncio.Task | None = None
        self._lock_fh = None
        self._listeners: set[asyncio.Queue] = set()
        self.s.data_dir.mkdir(parents=True, exist_ok=True)
        self.state_path = self.s.data_dir / "state.json"
        self.history_path = self.s.data_dir / "history.jsonl"
        self.lock_path = self.s.data_dir / "switch.lock"
        self.interrupted: dict | None = self._detect_interrupted()

    # ---------- persistence ----------

    def _detect_interrupted(self) -> dict | None:
        try:
            state = json.loads(self.state_path.read_text())
        except (OSError, ValueError):
            return None
        if state.get("result") == "running":
            return state
        return None

    def _save_state(self, job: Job) -> None:
        tmp = self.state_path.with_suffix(".tmp")
        tmp.write_text(json.dumps(job.summary()))
        os.replace(tmp, self.state_path)

    def _append_history(self, job: Job) -> None:
        entry = job.summary()
        entry["started_iso"] = utc_iso(entry["started"])
        entry["finished_iso"] = utc_iso(entry["finished"]) if entry["finished"] else None
        with self.history_path.open("a") as fh:
            fh.write(json.dumps(entry) + "\n")
        lines = self.history_path.read_text().splitlines()
        if len(lines) > HISTORY_KEEP:
            tmp = self.history_path.with_suffix(".tmp")
            tmp.write_text("\n".join(lines[-HISTORY_KEEP:]) + "\n")
            os.replace(tmp, self.history_path)

    def history(self, limit: int = 20) -> list[dict]:
        try:
            lines = self.history_path.read_text().splitlines()
        except OSError:
            return []
        out = []
        for line in reversed(lines[-limit:]):
            try:
                out.append(json.loads(line))
            except ValueError:
                continue
        return out

    def dismiss_interrupted(self) -> None:
        self.interrupted = None
        try:
            state = json.loads(self.state_path.read_text())
            state["result"] = "interrupted"
            self.state_path.write_text(json.dumps(state))
        except (OSError, ValueError):
            pass

    # ---------- lock ----------

    def _acquire(self) -> None:
        fh = open(self.lock_path, "a+")
        try:
            fcntl.flock(fh.fileno(), fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            fh.close()
            raise SwitchRejected("another switch is already running", 409)
        self._lock_fh = fh

    def _release(self) -> None:
        if self._lock_fh:
            fcntl.flock(self._lock_fh.fileno(), fcntl.LOCK_UN)
            self._lock_fh.close()
            self._lock_fh = None

    @property
    def busy(self) -> bool:
        return self._task is not None and not self._task.done()

    # ---------- events ----------

    def subscribe(self) -> asyncio.Queue:
        q: asyncio.Queue = asyncio.Queue()
        self._listeners.add(q)
        return q

    def unsubscribe(self, q: asyncio.Queue) -> None:
        self._listeners.discard(q)

    def _emit(self, job: Job, stage: str, status: str, message: str, deadline: float | None = None) -> None:
        ev = Event(time.time(), stage, status, message, deadline, job.phase)
        job.events.append(ev)
        for q in list(self._listeners):
            q.put_nowait(("event", ev))

    def _broadcast_done(self, job: Job) -> None:
        for q in list(self._listeners):
            q.put_nowait(("done", job.summary()))

    # ---------- public API ----------

    def catalog(self) -> Catalog:
        return self.catalog_loader.load()

    def is_virtual(self, catalog: Catalog, country: str) -> bool:
        info = catalog.countries.get(country)
        return bool(info) and self.virtual.is_virtual(info.hostnames)

    async def start_switch(self, country: str) -> Job:
        if self.busy:
            raise SwitchRejected("another switch is already running", 409)
        try:
            catalog = self.catalog()
        except ServersError as exc:
            raise SwitchRejected(f"server list unavailable, switching disabled: {exc}", 503)
        if not isinstance(country, str) or not catalog.is_selectable(country):
            raise SwitchRejected("unknown or not allowed country")
        try:
            current = envfile.read_country(self.s.env_file)
        except (OSError, envfile.EnvFileError) as exc:
            raise SwitchRejected(f"cannot read gluetun.env: {exc}", 500)
        if current == country:
            raise SwitchRejected(f"already set to {country}")
        problems = self.s.problems()
        if problems:
            raise SwitchRejected("app is not fully configured: " + "; ".join(problems), 500)
        self._acquire()
        job = Job(id=uuid.uuid4().hex[:12], kind="switch", from_country=current, to_country=country, started=time.time(),
                  virtual=self.is_virtual(catalog, country))
        self.job = job
        self._save_state(job)
        self._task = asyncio.create_task(self._run(job, catalog))
        return job

    async def start_restore_last(self) -> Job:
        """Restore the newest backup (used after an interrupted switch)."""
        if self.busy:
            raise SwitchRejected("another switch is already running", 409)
        backups = envfile.list_backups(self.s.backup_dir)
        if not backups:
            raise SwitchRejected("no backups found", 404)
        latest = backups[-1]
        try:
            catalog = self.catalog()
            target = envfile.country_of_backup(latest)
            current = envfile.read_country(self.s.env_file)
        except (ServersError, OSError, envfile.EnvFileError) as exc:
            raise SwitchRejected(f"cannot restore: {exc}", 500)
        if target not in catalog.countries:
            raise SwitchRejected("backup's country is not in the server list", 500)
        self._acquire()
        job = Job(id=uuid.uuid4().hex[:12], kind="restore", from_country=current, to_country=target,
                  started=time.time(), backup=latest.name, virtual=self.is_virtual(catalog, target))
        self.job = job
        self._save_state(job)
        self._task = asyncio.create_task(self._run_restore(job, catalog, latest))
        return job

    async def wait(self) -> None:
        if self._task:
            await self._task

    # ---------- job bodies ----------

    async def _run(self, job: Job, catalog: Catalog) -> None:
        env = self.s.env_file
        backup_path: Path | None = None
        modified = False
        try:
            self._emit(job, "preflight", "running", "Reading home public IP")
            try:
                home_ip = await self.ops.home_ip()
            except Exception as exc:
                job.result = "aborted"
                job.phase = "aborted"
                job.failures.append(f"could not determine home public IP ({describe(exc)}); nothing changed")
                self._emit(job, "preflight", "fail", job.failures[-1])
                return
            self._emit(job, "preflight", "ok", "Home public IP known (used to detect leaks)")

            self._emit(job, "preflight", "running", "Checking the Coolify API")
            try:
                statuses = await self.ops.containers()
            except Exception as exc:
                job.result = "aborted"
                job.phase = "aborted"
                job.failures.append(f"Coolify API not usable ({describe(exc)}); nothing changed")
                self._emit(job, "preflight", "fail", job.failures[-1])
                return
            bad = [n for n in self.s.expected_containers if statuses.get(n) != "running:healthy"]
            self._emit(job, "preflight", "warn" if bad else "ok",
                       "Coolify API ok" + (f"; currently not healthy: {', '.join(bad)}" if bad else ""))

            backup_path = envfile.backup(env, self.s.backup_dir)
            job.backup = backup_path.name
            self._emit(job, "backup", "ok", f"Backed up gluetun.env as {backup_path.name}")

            envfile.write_country(env, job.to_country)
            modified = True
            self._emit(job, "edit", "ok", f'SERVER_COUNTRIES set to "{job.to_country}"')

            ok, restarted = await self._restart_and_verify(job, catalog, job.to_country, home_ip, forced=self.s.force_fail)
            if ok:
                job.result = "success"
                job.phase = "ready"
                self._emit(job, "done", "ok", f"Switched to {job.to_country}")
                return

            job.phase = "rolling_back"
            self._emit(job, "rollback", "running", f"Verification failed, restoring {job.from_country}")
            envfile.restore(backup_path, env)
            modified = False
            self._emit(job, "rollback", "ok", "gluetun.env restored from backup")
            if restarted:
                ok2, _ = await self._restart_and_verify(job, catalog, job.from_country, home_ip, forced=False, phase="rollback")
            else:
                self._emit(job, "rollback", "info", "Stack was never restarted; verifying it is still fine")
                ok2 = await self._verify(job, catalog, job.from_country, home_ip, forced=False, phase="rollback")
            if ok2:
                job.result = "rolled_back"
                job.phase = "rolled_back"
                self._emit(job, "done", "warn", f"Switch failed; rolled back to {job.from_country}")
                await self._notify(job, "VPN switch rolled back")
            else:
                job.result = "rollback_failed"
                job.phase = "rollback_failed"
                self._emit(job, "done", "fail", "Rollback verification FAILED: manual action needed (see runbook)")
                await self._notify(job, "VPN switch ROLLBACK FAILED")
        except Exception as exc:  # unexpected: best-effort restore
            job.failures.append(f"internal error: {short_error(exc)}")
            self._emit(job, "error", "fail", job.failures[-1])
            if modified and backup_path is not None:
                try:
                    envfile.restore(backup_path, env)
                    self._emit(job, "rollback", "ok", "gluetun.env restored from backup (stack not restarted by app)")
                except Exception as exc2:
                    job.failures.append(f"restore failed: {short_error(exc2)}")
            job.result = "rollback_failed"
            job.phase = "rollback_failed"
            await self._notify(job, "VPN switch ROLLBACK FAILED")
        finally:
            self._finish(job)

    async def _run_restore(self, job: Job, catalog: Catalog, backup_path: Path) -> None:
        try:
            home_ip = await self.ops.home_ip()
            envfile.restore(backup_path, self.s.env_file)
            self._emit(job, "restore", "ok", f"Restored {backup_path.name} ({job.to_country})")
            ok, _ = await self._restart_and_verify(job, catalog, job.to_country, home_ip, forced=False, phase="restore")
            job.result = "success" if ok else "rollback_failed"
            job.phase = "ready" if ok else "rollback_failed"
            self._emit(job, "done", "ok" if ok else "fail",
                       "Restore verified" if ok else "Restore verification FAILED: manual action needed")
            if not ok:
                await self._notify(job, "VPN restore FAILED")
        except Exception as exc:
            job.failures.append(f"internal error: {short_error(exc)}")
            job.result = "rollback_failed"
            job.phase = "rollback_failed"
            self._emit(job, "error", "fail", job.failures[-1])
        finally:
            self.interrupted = None
            self._finish(job)

    def _push(self, event: str, title: str, body: str, job: Job | None = None) -> None:
        if self.push is None:
            return
        try:
            self.push.notify(event, title, body, job.id if job else None)
        except Exception:
            pass

    def _push_result(self, job: Job) -> None:
        reason = plain_reason(job.failures[0], job.to_country) if job.failures else ""
        if job.result == "success":
            body = f"Exit IP {job.exit_ip or 'unknown'}, ads blocked."
            if job.virtual and job.exit_country and job.exit_country != job.to_country:
                body += f" Virtual location: some sites may see {job.exit_country}."
            self._push("ready", f"Ready: {job.to_country}", body, job)
        elif job.result == "rolled_back":
            self._push("failed", f"Switch failed, rolled back to {job.from_country}", reason, job)
        elif job.result == "rollback_failed":
            self._push("rollback_failed", "Rollback failed, action needed",
                       f"{reason} The VPN may be down. Open the app for details.".strip(), job)
        elif job.result == "aborted":
            self._push("failed", f"Switch to {job.to_country} not started", reason, job)

    def _finish(self, job: Job) -> None:
        job.finished = time.time()
        self._push_result(job)
        try:
            self._save_state(job)
            self._append_history(job)
        finally:
            self._release()
            self._broadcast_done(job)

    async def _notify(self, job: Job, title: str) -> None:
        msg = (f"{job.from_country} -> {job.to_country}: {job.result}. "
               f"Failed: {'; '.join(job.failures) or 'n/a'}")
        await self.ops.notify(title, msg)

    # ---------- restart + verification ----------

    async def _restart_and_verify(self, job: Job, catalog: Catalog, target: str, home_ip: str,
                                  forced: bool, phase: str = "verify") -> tuple[bool, bool]:
        """Returns (verified_ok, restart_was_triggered)."""
        stage = "restart" if phase == "verify" else f"{phase}-restart"
        self._emit(job, stage, "running", "Asking Coolify to restart the vpn stack")
        try:
            msg = await self.ops.restart()
        except Exception as exc:
            job.failures.append(f"{phase}: Coolify restart request failed ({describe(exc)})")
            self._emit(job, stage, "fail", job.failures[-1])
            return False, False
        if phase != "rollback":
            job.phase = "stopping"
        self._emit(job, stage, "ok", f"Coolify: {msg or 'restart queued'}")
        if phase != "rollback":
            # Sent before the stack goes down, so it still arrives on a device that uses the exit node.
            self._push("stopping", f"Switching to {job.to_country}",
                       f"Stopping {job.from_country or 'the VPN'}. The exit node is offline for about 30 seconds.", job)

        self._emit(job, stage, "running", "Waiting for the stack to go down")
        deadline = self.clock() + self.s.stop_wait
        while True:
            try:
                if await self.ops.stack_down():
                    break
            except Exception:
                pass
            if self.clock() >= deadline:
                job.failures.append(f"{phase}: stack did not go down within {int(self.s.stop_wait)}s after restart request")
                self._emit(job, stage, "fail", job.failures[-1])
                return False, True
            await asyncio.sleep(self.s.stop_poll)
        if phase != "rollback":
            job.phase = "restarting"
        self._emit(job, stage, "ok", "Stack stopped")

        verify_deadline = self.clock() + self.s.verify_timeout
        self._emit(job, stage, "running", "Waiting for the containers to come back up")
        while True:
            try:
                if await self.ops.stack_up():
                    if phase != "rollback":
                        job.phase = "verifying"
                    self._emit(job, stage, "ok", "Containers are coming back up")
                    if phase != "rollback":
                        self._push("restarting", "Restarting VPN stack",
                                   f"Connecting to {target}, then checking everything.", job)
                    break
            except Exception:
                pass
            if self.clock() >= verify_deadline:
                break  # verification below fails with details
            await asyncio.sleep(self.s.stop_poll)
        return await self._verify(job, catalog, target, home_ip, forced, phase, verify_deadline), True

    async def _wait_check(self, job: Job, stage: str, label: str, fn: Callable[[], Awaitable[CheckResult]],
                          deadline: float, critical: bool = True) -> bool:
        self._emit(job, stage, "running", label)
        last_detail = None
        busy_shown = False
        backoff = min(1.0, self.s.verify_poll)
        while True:
            try:
                res = await fn()
            except httpx.TransportError as exc:  # RemoteProtocolError, resets, timeouts
                res = CheckResult(False, f"no answer ({type(exc).__name__})", transient=True)
            except Exception as exc:
                res = CheckResult(False, describe(exc))
            if res.ok:
                self._emit(job, stage, "ok", f"{label}: {res.detail}")
                return True
            if res.transient:
                if not busy_shown:
                    busy = "Gluetun API busy, retrying" if label in GLUETUN_CHECKS else f"{label}: connection interrupted, retrying"
                    self._emit(job, stage, "info", busy)
                    busy_shown = True
            elif res.detail != last_detail:
                self._emit(job, stage, "info", f"{label}: {res.detail}")
                last_detail = res.detail
            if res.fatal or self.clock() >= deadline:
                msg = f"{stage}: {label}: {res.detail}"
                if critical:
                    job.failures.append(msg)
                    self._emit(job, stage, "fail", msg)
                else:
                    job.warnings.append(msg)
                    self._emit(job, stage, "warn", msg)
                return False
            if res.transient:
                await asyncio.sleep(backoff)
                backoff = min(backoff * 2, self.s.verify_poll)
            else:
                backoff = min(1.0, self.s.verify_poll)
                await asyncio.sleep(self.s.verify_poll)

    async def _verify(self, job: Job, catalog: Catalog, target: str, home_ip: str, forced: bool,
                      phase: str = "verify", deadline: float | None = None) -> bool:
        stage = phase
        if deadline is None:
            deadline = self.clock() + self.s.verify_timeout
        job.verify_started = time.time()
        job.verify_deadline = job.verify_started + max(0.0, deadline - self.clock())
        self._emit(job, stage, "info", f"Verifying, gives up after {int(deadline - self.clock())}s",
                   deadline=job.verify_deadline)
        info = catalog.countries.get(target)
        accepted = info.accepted if info else {target}
        virtual = self.is_virtual(catalog, target)
        mismatch = {"country": None, "count": 0}
        known = set(catalog.countries)
        expected = self.s.expected_containers

        async def containers() -> CheckResult:
            st = await self.ops.containers()
            bad = [f"{n}={st.get(n, 'missing')}" for n in expected if st.get(n) != "running:healthy"]
            if bad:
                return CheckResult(False, "waiting: " + ", ".join(bad))
            return CheckResult(True, f"all {len(expected)} running and healthy")

        async def vpn() -> CheckResult:
            status = await self.ops.vpn_status()
            return CheckResult(status == "running", f"VPN status {status or 'unknown'}")

        async def exit_ip() -> CheckResult:
            data = await self.ops.public_ip()
            ip = (data.get("public_ip") or "").strip()
            if not ip:
                return CheckResult(False, "public IP not known yet")
            reported = data.get("country") or ""
            country = canonical(reported, known)
            job.exit_ip, job.exit_country = ip, country
            if ip == home_ip:
                return CheckResult(False, f"exit IP {ip} is the HOME IP (leak)", fatal=True)
            if country == self.s.home_country:
                return CheckResult(False, f"exit IP {ip} is in {self.s.home_country}", fatal=True)
            if country in accepted:
                return CheckResult(True, f"{ip} in {country}")
            if virtual:
                if not country:
                    return CheckResult(False, f"exit IP {ip}, country not known yet")
                warning = virtual_warning(target, country)
                if warning not in job.warnings:
                    job.warnings.append(warning)
                    self._emit(job, stage, "warn", warning)
                return CheckResult(True, f"{ip} (virtual {target}; databases say {country})")
            key = country or "unknown"
            mismatch["count"] = mismatch["count"] + 1 if mismatch["country"] == key else 1
            mismatch["country"] = key
            detail = f"exit IP {ip} reported in '{reported or 'unknown'}', expected {target}"
            if mismatch["count"] >= MISMATCH_LIMIT:
                return CheckResult(False, f"{detail} ({MISMATCH_LIMIT} readings in a row)", fatal=True)
            return CheckResult(False, detail)

        async def dns_exit() -> CheckResult:
            ips = await self.ops.resolve(self.s.exit_dns, "example.com")
            if is_real_answer(ips):
                return CheckResult(True, f"example.com -> {ips[0]} via {self.s.exit_dns} (exit node online)")
            return CheckResult(False, f"example.com via {self.s.exit_dns} gave {ips or 'no answer'}")

        async def blocking() -> CheckResult:
            sample = []
            for d in BLOCK_CANDIDATES:
                if is_blocked_answer(await self.ops.resolve(self.s.main_dns, d)):
                    sample.append(d)
                if len(sample) >= 5:
                    break
            if len(sample) < MIN_BLOCK_SAMPLES:
                return CheckResult(False, f"main Pi-hole blocks only {len(sample)} test domains (need {MIN_BLOCK_SAMPLES})")
            leaked = [d for d in sample if not is_blocked_answer(await self.ops.resolve(self.s.exit_dns, d))]
            if leaked:
                return CheckResult(False, "VPN Pi-hole does not block: " + ", ".join(leaked))
            return CheckResult(True, f"{len(sample)} domains blocked on both ({', '.join(sample)})")

        async def qbit() -> CheckResult:
            code = await self.ops.qbittorrent()
            return CheckResult(True, f"web UI answers (HTTP {code})")

        async def gravity() -> CheckResult:
            main, vpn_ = await self.ops.gravity()
            if main == vpn_:
                return CheckResult(True, f"both {main:,}")
            return CheckResult(False, f"main {main:,} vs VPN {vpn_:,}")

        checks = [
            ("Containers", containers),
            ("Gluetun VPN", vpn),
            ("Exit IP", exit_ip),
            ("DNS via exit node", dns_exit),
            ("Ad blocking parity", blocking),
            ("qBittorrent", qbit),
        ]
        all_ok = True
        for label, fn in checks:
            if not await self._wait_check(job, stage, label, fn, deadline):
                all_ok = False
                break
        if all_ok:
            # Coolify's status can be stale right after the stop, and reported "healthy"
            # a few seconds before Docker did. Re-check after a settle delay.
            self._emit(job, stage, "info", f"Waiting {int(self.s.final_settle)}s before the final container check")
            await asyncio.sleep(self.s.final_settle)
            all_ok = await self._wait_check(job, stage, "Containers (final)", containers,
                                            max(deadline, self.clock() + min(30.0, self.s.verify_timeout)))
        if all_ok:
            gdeadline = min(deadline, self.clock() + self.s.gravity_grace)
            await self._wait_check(job, stage, "Gravity count", gravity, max(gdeadline, self.clock()), critical=False)
        if all_ok and forced:
            job.failures.append(f"{stage}: forced failure (VS_FORCE_FAIL test mode)")
            self._emit(job, stage, "fail", job.failures[-1])
            all_ok = False
        return all_ok
