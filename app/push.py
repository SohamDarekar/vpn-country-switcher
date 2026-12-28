"""Web Push (VAPID) notifications for switch stages.

Optional: without VS_VAPID_* everything works and nothing is sent.
Sending runs in background tasks; a failed or slow send never affects a switch.
Notifications never contain secrets.
"""

from __future__ import annotations

import asyncio
import base64
import binascii
import hashlib
import json
import logging
import os
import re
import tempfile
import threading
import time
from pathlib import Path
from typing import Callable
from urllib.parse import urlsplit

log = logging.getLogger("vpn-switcher.push")

EVENTS = ("stopping", "restarting", "ready", "failed", "rollback_failed")
DEFAULT_PREFS = {e: True for e in EVENTS}
MAX_SUBSCRIPTIONS = 20

# Only real push services: the server POSTs to the endpoint, so never allow arbitrary hosts.
ALLOWED_PUSH_HOST_SUFFIXES = (
    ".push.apple.com",
    ".push.services.mozilla.com",
    "fcm.googleapis.com",
    ".notify.windows.com",
)
B64URL_RE = re.compile(r"^[A-Za-z0-9_-]+={0,2}$")


class PushError(Exception):
    def __init__(self, message: str, status: int | None = None):
        super().__init__(message)
        self.status = status


class InvalidSubscription(ValueError):
    pass


def _b64url_decode(s: str) -> bytes:
    return base64.urlsafe_b64decode(s + "=" * (-len(s) % 4))


def validate_vapid(public_key: str, private_key: str, subject: str) -> list[str]:
    """Problems with the VAPID settings (names only, never values)."""
    if not (public_key or private_key or subject):
        return []
    out = []
    if not (public_key and private_key and subject):
        out.append("VS_VAPID_PUBLIC_KEY, VS_VAPID_PRIVATE_KEY and VS_VAPID_SUBJECT must all be set")
        return out
    try:
        if len(_b64url_decode(public_key)) != 65:
            out.append("VS_VAPID_PUBLIC_KEY is not a 65-byte P-256 public key")
    except (binascii.Error, ValueError):
        out.append("VS_VAPID_PUBLIC_KEY is not base64url")
    try:
        if len(_b64url_decode(private_key)) != 32:
            out.append("VS_VAPID_PRIVATE_KEY is not a 32-byte P-256 private key")
    except (binascii.Error, ValueError):
        out.append("VS_VAPID_PRIVATE_KEY is not base64url")
    if not re.match(r"^(mailto:[^@\s]+@[^@\s]+|https://\S+)$", subject):
        out.append("VS_VAPID_SUBJECT must be mailto:you@example.com or an https URL")
    return out


def validate_subscription(sub: object) -> dict:
    if not isinstance(sub, dict):
        raise InvalidSubscription("subscription must be an object")
    endpoint = sub.get("endpoint")
    keys = sub.get("keys")
    if not isinstance(endpoint, str) or len(endpoint) > 1024:
        raise InvalidSubscription("bad endpoint")
    u = urlsplit(endpoint)
    host = (u.hostname or "").lower()
    if u.scheme != "https" or not any(host == s.lstrip(".") or host.endswith(s) for s in ALLOWED_PUSH_HOST_SUFFIXES):
        raise InvalidSubscription("endpoint is not a known push service")
    if not isinstance(keys, dict):
        raise InvalidSubscription("missing keys")
    p256dh, auth = keys.get("p256dh"), keys.get("auth")
    for v in (p256dh, auth):
        if not isinstance(v, str) or not B64URL_RE.match(v) or len(v) > 200:
            raise InvalidSubscription("bad keys")
    return {"endpoint": endpoint, "keys": {"p256dh": p256dh, "auth": auth}}


def clean_prefs(prefs: object) -> dict:
    out = dict(DEFAULT_PREFS)
    if isinstance(prefs, dict):
        for e in EVENTS:
            if isinstance(prefs.get(e), bool):
                out[e] = prefs[e]
    return out


def sub_id(endpoint: str) -> str:
    return hashlib.sha256(endpoint.encode()).hexdigest()[:16]


class PushStore:
    """Subscriptions in a JSON file (0600), keyed by endpoint."""

    def __init__(self, path: Path):
        self.path = path
        self._lock = threading.Lock()

    def _read(self) -> list[dict]:
        try:
            data = json.loads(self.path.read_text())
            return data if isinstance(data, list) else []
        except (OSError, ValueError):
            return []

    def _write(self, subs: list[dict]) -> None:
        self.path.parent.mkdir(parents=True, exist_ok=True)
        fd, tmp = tempfile.mkstemp(prefix=".push-", dir=self.path.parent)
        try:
            with os.fdopen(fd, "w") as fh:
                os.fchmod(fh.fileno(), 0o600)
                json.dump(subs, fh)
            os.replace(tmp, self.path)
        except BaseException:
            try:
                os.unlink(tmp)
            except FileNotFoundError:
                pass
            raise

    def all(self) -> list[dict]:
        with self._lock:
            return self._read()

    def get(self, endpoint: str) -> dict | None:
        return next((s for s in self.all() if s["endpoint"] == endpoint), None)

    def upsert(self, sub: dict, prefs: dict, label: str = "") -> dict:
        with self._lock:
            subs = [s for s in self._read() if s["endpoint"] != sub["endpoint"]]
            entry = {**sub, "prefs": clean_prefs(prefs), "label": label[:80], "created": time.time()}
            subs.append(entry)
            self._write(subs[-MAX_SUBSCRIPTIONS:])
            return entry

    def set_prefs(self, endpoint: str, prefs: dict) -> dict | None:
        with self._lock:
            subs = self._read()
            for s in subs:
                if s["endpoint"] == endpoint:
                    s["prefs"] = clean_prefs(prefs)
                    self._write(subs)
                    return s
            return None

    def remove(self, endpoint: str) -> bool:
        with self._lock:
            subs = self._read()
            kept = [s for s in subs if s["endpoint"] != endpoint]
            if len(kept) != len(subs):
                self._write(kept)
                return True
            return False


Sender = Callable[[dict, str, str, dict], None]


def pywebpush_sender(subscription: dict, payload: str, private_key: str, claims: dict) -> None:
    from pywebpush import WebPushException, webpush

    try:
        webpush(
            subscription_info=subscription,
            data=payload,
            vapid_private_key=private_key,
            vapid_claims=dict(claims),
            ttl=3600,
            headers={"Urgency": "high"},
            timeout=10,
        )
    except WebPushException as exc:
        status = exc.response.status_code if exc.response is not None else None
        raise PushError(f"push service returned {status}", status) from None


def payload_for(event: str, title: str, body: str, job_id: str | None = None) -> dict:
    """JSON the service worker turns into a notification. Tapping it opens that switch."""
    safe_id = job_id if job_id and job_id.isalnum() and len(job_id) <= 32 else None
    return {
        "title": title,
        "body": body,
        "tag": f"vpn-switcher-{safe_id}" if safe_id else f"vpn-switcher-{event}",
        "url": f"/switch?id={safe_id}" if safe_id else "/",
        "final": event in ("ready", "failed", "rollback_failed", "test"),
        "urgent": event == "rollback_failed",
    }


class PushNotifier:
    def __init__(self, store: PushStore, public_key: str, private_key: str, subject: str,
                 sender: Sender = pywebpush_sender, send_timeout: float = 15.0):
        self.store = store
        self.public_key = public_key
        self._private_key = private_key
        self._claims = {"sub": subject}
        self.sender = sender
        self.send_timeout = send_timeout
        self.problems = validate_vapid(public_key, private_key, subject)
        self.enabled = bool(public_key and private_key and subject) and not self.problems
        self._tasks: set[asyncio.Task] = set()
        self._order: asyncio.Lock | None = None  # stages must arrive in order
        self.sent: list[tuple[str, str]] = []  # (event, title), for tests/diagnostics

    def notify(self, event: str, title: str, body: str, job_id: str | None = None) -> None:
        """Fire and forget. Never raises.

        All notifications of one switch share the tag ``vpn-switcher-<job id>`` so browsers that honour
        tags (Firefox, Chrome) replace the previous stage. Safari on iOS does not reliably replace by
        tag, so there each stage shows as its own notification, grouped under the app."""
        if not self.enabled or event not in EVENTS:
            return
        try:
            task = asyncio.get_running_loop().create_task(self._fanout(event, title, body, job_id))
        except RuntimeError:
            return
        self._tasks.add(task)
        task.add_done_callback(self._tasks.discard)

    async def drain(self) -> None:
        while self._tasks:
            await asyncio.gather(*list(self._tasks), return_exceptions=True)

    async def _fanout(self, event: str, title: str, body: str, job_id: str | None = None) -> None:
        if self._order is None:
            self._order = asyncio.Lock()
        async with self._order:  # tasks queue on the lock in creation order
            try:
                subs = [s for s in self.store.all() if s.get("prefs", DEFAULT_PREFS).get(event, True)]
                self.sent.append((event, title))
                await asyncio.gather(*(self._send_one(s, event, title, body, job_id) for s in subs),
                                     return_exceptions=True)
            except Exception as exc:  # never propagate
                log.warning("push fan-out failed: %s", type(exc).__name__)

    async def send_test(self, endpoint: str) -> tuple[bool, str]:
        sub = self.store.get(endpoint)
        if not sub:
            return False, "this device is not subscribed"
        return await self._send_one(sub, "test", "VPN Switcher", "Test notification: notifications work.")

    async def _send_one(self, sub: dict, event: str, title: str, body: str,
                        job_id: str | None = None) -> tuple[bool, str]:
        payload = json.dumps(payload_for(event, title, body, job_id))
        info = {"endpoint": sub["endpoint"], "keys": sub["keys"]}
        try:
            await asyncio.wait_for(
                asyncio.to_thread(self.sender, info, payload, self._private_key, self._claims), self.send_timeout)
            return True, "sent"
        except PushError as exc:
            if exc.status in (404, 410):
                self.store.remove(sub["endpoint"])
                log.info("push subscription %s expired (%s), removed", sub_id(sub["endpoint"]), exc.status)
                return False, "subscription expired and was removed"
            log.warning("push to %s failed: %s", sub_id(sub["endpoint"]), exc)
            return False, str(exc)
        except asyncio.TimeoutError:
            log.warning("push to %s timed out", sub_id(sub["endpoint"]))
            return False, "timeout"
        except Exception as exc:
            log.warning("push to %s failed: %s", sub_id(sub["endpoint"]), type(exc).__name__)
            return False, type(exc).__name__
