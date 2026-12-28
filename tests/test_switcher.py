from __future__ import annotations

import asyncio
import json
from pathlib import Path

import pytest

from app import envfile
from app.config import Settings
from app.servers import CatalogLoader
from app.switcher import Switcher, SwitchRejected
from tests.conftest import DUMMY_KEY, EXPECTED_CONTAINERS, with_

HOME_IP = "192.0.2.7"


class FakeOps:
    """Simulates the stack: after a restart, the exit country follows gluetun.env."""

    def __init__(self, env_file: Path):
        self.env_file = env_file
        self.restarts = 0
        self.notifications: list[tuple[str, str]] = []
        self.down_polls = 0
        self.report: dict[str, str] = {}  # configured country -> reported exit country override
        self.restart_error: Exception | None = None
        self.never_down = False
        self.unhealthy: set[str] = set()
        self.vpn_leaks: set[str] = set()  # domains the VPN Pi-hole fails to block
        self.gravity_vals = (1000, 1000)
        self.exit_ip = "192.0.2.60"
        self.home_ip_error: Exception | None = None
        self.fail_after_restarts: int | None = None  # make everything fail from restart N on
        self.qbit_error = False
        self.ip_by_country: dict[str, str] = {}  # configured country -> exit IP override
        self.public_ip_script: list = []  # items consumed first: Exception to raise or (ip, country)
        self.public_ip_calls = 0

    async def home_ip(self):
        if self.home_ip_error:
            raise self.home_ip_error
        return HOME_IP

    async def restart(self):
        if self.restart_error:
            raise self.restart_error
        self.restarts += 1
        self.down_polls = 0
        return "Service restarting request queued."

    async def stack_up(self):
        return not self.never_down

    async def stack_down(self):
        self.down_polls += 1
        return not self.never_down and self.down_polls >= 2

    def _broken(self):
        return self.fail_after_restarts is not None and self.restarts >= self.fail_after_restarts

    async def containers(self):
        st = {n: "running:healthy" for n in EXPECTED_CONTAINERS}
        for n in self.unhealthy:
            st[n] = "exited:unhealthy"
        if self._broken():
            st["gluetun"] = "restarting:unhealthy"
        return st

    async def vpn_status(self):
        return "running"

    async def public_ip(self):
        self.public_ip_calls += 1
        if self.public_ip_script:
            item = self.public_ip_script.pop(0)
            if isinstance(item, Exception):
                raise item
            return {"public_ip": item[0], "country": item[1], "city": "x"}
        configured = envfile.read_country(self.env_file)
        ip = self.ip_by_country.get(configured, self.exit_ip)
        return {"public_ip": ip, "country": self.report.get(configured, configured), "city": "x"}

    async def resolve(self, server, name):
        if name == "example.com":
            return ["104.20.23.154"]  # public address of example.com; documentation IPs count as private
        if server != "127.0.0.1" and name in self.vpn_leaks:
            return ["192.0.2.142"]
        return ["0.0.0.0"]

    async def gravity(self):
        return self.gravity_vals

    async def qbittorrent(self):
        if self.qbit_error:
            from app.clients import CheckError
            raise CheckError("HTTP 502")
        return 200

    async def notify(self, title, message):
        self.notifications.append((title, message))


def make(settings: Settings, ops: FakeOps | None = None) -> tuple[Switcher, FakeOps]:
    ops = ops or FakeOps(settings.env_file)
    return Switcher(settings, ops, CatalogLoader(settings.servers_json, settings.home_country)), ops


async def run_switch(sw: Switcher, country: str):
    job = await sw.start_switch(country)
    await sw.wait()
    return job


def assert_no_secret_leak(sw: Switcher, job):
    blob = json.dumps(job.summary()) + json.dumps([e.message for e in job.events])
    blob += sw.history_path.read_text() + sw.state_path.read_text()
    assert DUMMY_KEY.decode() not in blob
    assert "192.0.2.2" not in blob


async def test_success(settings: Settings):
    sw, ops = make(settings)
    job = await run_switch(sw, "New Zealand")
    assert job.result == "success", job.failures
    assert envfile.read_country(settings.env_file) == "New Zealand"
    assert ops.restarts == 1
    assert job.exit_country == "New Zealand"
    assert len(envfile.list_backups(settings.backup_dir)) == 1
    assert sw.history(5)[0]["result"] == "success"
    assert not sw.busy
    assert ops.notifications == []
    assert_no_secret_leak(sw, job)
    # lock released: another switch can run
    job2 = await run_switch(sw, "Singapore")
    assert job2.result == "success"


async def test_wrong_country_rolls_back(settings: Settings):
    sw, ops = make(settings)
    ops.report["Japan"] = "KR"
    job = await run_switch(sw, "Japan")
    assert job.result == "rolled_back"
    assert envfile.read_country(settings.env_file) == "Singapore"
    assert ops.restarts == 2
    assert any("reported in 'KR'" in f for f in job.failures)
    assert ops.notifications and "rolled back" in ops.notifications[0][0]


async def test_virtual_location_retroloc_accepted(settings: Settings):
    sw, ops = make(settings)
    ops.report["Mongolia"] = "Hong Kong"
    job = await run_switch(sw, "Mongolia")
    assert job.result == "success", job.failures


async def test_alias_accepted(settings: Settings):
    sw, ops = make(settings)
    ops.report["United States"] = "US"
    job = await run_switch(sw, "United States")
    assert job.result == "success", job.failures


async def test_home_country_exit_is_fatal(settings: Settings):
    sw, ops = make(settings)
    ops.report["Japan"] = "Canada"
    job = await run_switch(sw, "Japan")
    assert job.result == "rolled_back"
    assert any("is in Canada" in f for f in job.failures)


async def test_home_ip_is_fatal(settings: Settings):
    sw, ops = make(settings)
    ops.exit_ip = HOME_IP
    job = await run_switch(sw, "Japan")
    # rollback verify also sees the home IP, so the rollback fails too
    assert job.result == "rollback_failed"
    assert any("HOME IP" in f for f in job.failures)
    assert envfile.read_country(settings.env_file) == "Singapore"
    assert ops.notifications[-1][0] == "VPN switch ROLLBACK FAILED"


async def test_blocking_leak_rolls_back(settings: Settings):
    sw, ops = make(settings)
    ops.vpn_leaks = {"doubleclick.net"}
    job = await run_switch(sw, "Japan")
    assert job.result in ("rolled_back", "rollback_failed")
    assert any("does not block: doubleclick.net" in f for f in job.failures)
    assert envfile.read_country(settings.env_file) == "Singapore"


async def test_gravity_mismatch_is_warning_only(settings: Settings):
    sw, ops = make(settings)
    ops.gravity_vals = (1000, 990)
    job = await run_switch(sw, "Japan")
    assert job.result == "success"
    assert job.warnings and "main 1,000 vs VPN 990" in job.warnings[0]
    assert envfile.read_country(settings.env_file) == "Japan"


async def test_unhealthy_container_rolls_back(settings: Settings):
    sw, ops = make(settings)
    ops.unhealthy = {"pihole-vpn"}
    job = await run_switch(sw, "Japan")
    assert job.result == "rollback_failed"  # still unhealthy after rollback
    assert any("pihole-vpn=exited:unhealthy" in f for f in job.failures)
    assert envfile.read_country(settings.env_file) == "Singapore"


async def test_rollback_succeeds_when_only_new_country_breaks(settings: Settings):
    sw, ops = make(settings)
    calls = {"n": 0}
    orig = ops.qbittorrent

    async def qbit():
        # broken while Japan is configured
        if envfile.read_country(settings.env_file) == "Japan":
            from app.clients import CheckError
            raise CheckError("HTTP 502")
        calls["n"] += 1
        return await orig()

    ops.qbittorrent = qbit
    job = await run_switch(sw, "Japan")
    assert job.result == "rolled_back"
    assert calls["n"] >= 1


async def test_restart_request_fails_no_second_restart(settings: Settings):
    from app.clients import CheckError

    sw, ops = make(settings)
    ops.restart_error = CheckError("Coolify restart returned HTTP 403")
    job = await run_switch(sw, "Japan")
    assert job.result == "rolled_back"
    assert ops.restarts == 0
    assert envfile.read_country(settings.env_file) == "Singapore"
    assert any("HTTP 403" in f for f in job.failures)


async def test_stack_never_goes_down(settings: Settings):
    sw, ops = make(settings)
    ops.never_down = True
    job = await run_switch(sw, "Japan")
    assert job.result == "rollback_failed"
    assert any("did not go down" in f for f in job.failures)
    assert envfile.read_country(settings.env_file) == "Singapore"


async def test_forced_failure(settings: Settings):
    sw, ops = make(with_(settings, force_fail=True))
    job = await run_switch(sw, "Japan")
    assert job.result == "rolled_back"
    assert any("forced failure" in f for f in job.failures)
    assert envfile.read_country(settings.env_file) == "Singapore"
    assert ops.restarts == 2


async def test_home_ip_unknown_aborts_without_change(settings: Settings):
    from app.clients import CheckError

    sw, ops = make(settings)
    ops.home_ip_error = CheckError("timeout")
    before = settings.env_file.read_bytes()
    job = await run_switch(sw, "Japan")
    assert job.result == "aborted"
    assert settings.env_file.read_bytes() == before
    assert ops.restarts == 0
    assert envfile.list_backups(settings.backup_dir) == []


@pytest.mark.parametrize("bad", ["Atlantis", "Canada", "japan", "", None, 5, 'Japan"; reboot', "Singapore"])
async def test_rejected_inputs(settings: Settings, bad):
    sw, ops = make(settings)
    before = settings.env_file.read_bytes()
    with pytest.raises(SwitchRejected):
        await sw.start_switch(bad)
    assert settings.env_file.read_bytes() == before
    assert ops.restarts == 0


async def test_missing_servers_json_refuses(settings: Settings):
    settings.servers_json.unlink()
    sw, _ = make(settings)
    with pytest.raises(SwitchRejected) as exc:
        await sw.start_switch("Japan")
    assert exc.value.status == 503


async def test_concurrent_switch_rejected(settings: Settings):
    sw, ops = make(settings)
    job = await sw.start_switch("Japan")
    with pytest.raises(SwitchRejected) as exc:
        await sw.start_switch("New Zealand")
    assert exc.value.status == 409
    # file lock also blocks a second process / instance
    sw2, _ = make(settings, ops)
    with pytest.raises(SwitchRejected):
        await sw2.start_switch("New Zealand")
    await sw.wait()
    assert job.result == "success"


async def test_missing_config_refuses(settings: Settings):
    sw, _ = make(with_(settings, coolify_token=""))
    with pytest.raises(SwitchRejected, match="VS_COOLIFY_TOKEN"):
        await sw.start_switch("Japan")


async def test_interrupted_detection_and_restore(settings: Settings):
    sw, ops = make(settings)
    # simulate a crash mid-switch: backup taken, file edited, state says running
    b = envfile.backup(settings.env_file, settings.backup_dir)
    envfile.write_country(settings.env_file, "Japan")
    (settings.data_dir / "state.json").write_text(json.dumps(
        {"id": "x", "kind": "switch", "from_country": "Singapore", "to_country": "Japan", "started": 1.0, "result": "running"}))
    sw2, ops2 = make(settings)
    assert sw2.interrupted and sw2.interrupted["to_country"] == "Japan"
    job = await sw2.start_restore_last()
    await sw2.wait()
    assert job.result == "success"
    assert job.backup == b.name
    assert envfile.read_country(settings.env_file) == "Singapore"
    assert sw2.interrupted is None


async def test_events_stream_to_subscribers(settings: Settings):
    sw, _ = make(settings)
    q = sw.subscribe()
    await run_switch(sw, "Japan")
    kinds = []
    while not q.empty():
        kinds.append((await q.get())[0])
    assert kinds[-1] == "done"
    assert kinds.count("event") > 5


async def test_coolify_api_unusable_aborts_without_change(settings: Settings):
    from app.clients import CheckError

    sw, ops = make(settings)

    async def broken():
        raise CheckError("Coolify service lookup returned HTTP 403")

    ops.containers = broken
    before = settings.env_file.read_bytes()
    job = await run_switch(sw, "Japan")
    assert job.result == "aborted"
    assert any("HTTP 403" in f for f in job.failures)
    assert settings.env_file.read_bytes() == before
    assert ops.restarts == 0


async def test_final_container_check_catches_late_unhealthy(settings: Settings):
    sw, ops = make(with_(settings, verify_timeout=0.3))
    orig = ops.containers
    calls = {"n": 0}

    async def flaky():
        # healthy for preflight + first verify check, then exit-node dies (Coolify was stale)
        calls["n"] += 1
        st = await orig()
        if envfile.read_country(settings.env_file) == "Japan" and calls["n"] > 2:
            st["exit-node"] = "exited:unhealthy"
        return st

    ops.containers = flaky
    job = await run_switch(sw, "Japan")
    assert job.result == "rolled_back", job.failures
    assert any("Containers (final)" in f and "exit-node" in f for f in job.failures)
