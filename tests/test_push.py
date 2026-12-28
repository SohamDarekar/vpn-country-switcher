from __future__ import annotations

import io
import json
import threading
from contextlib import redirect_stdout
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app import envfile, vapidgen
from app.auth import hash_password
from app.config import Settings
from app.main import create_app
from app.push import (
    InvalidSubscription,
    PushError,
    PushNotifier,
    PushStore,
    validate_subscription,
    validate_vapid,
)
from app.servers import CatalogLoader
from app.switcher import Switcher, short_reason
from tests.conftest import ORIGIN, with_
from tests.test_switcher import HOME_IP, FakeOps

APPLE = "https://web.push.apple.com/QGxkZXZpY2V0b2tlbg"
MOZ = "https://updates.push.services.mozilla.com/wpush/v2/gAAAAAB"
KEYS = {"p256dh": "BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XLjhUb-B", "auth": "tBHItJI5svbpez7KI4CCXg"}  # gitleaks:allow


def gen_keys(subject="mailto:me@example.com") -> dict[str, str]:
    buf = io.StringIO()
    with redirect_stdout(buf):
        assert vapidgen.main(["x", subject]) == 0
    return dict(line.split("=", 1) for line in buf.getvalue().splitlines())


class MockSender:
    def __init__(self, fail_status: int | None = None, raise_exc: Exception | None = None):
        self.calls: list[dict] = []
        self.fail_status = fail_status
        self.raise_exc = raise_exc
        self.lock = threading.Lock()

    def __call__(self, sub, payload, private_key, claims):
        with self.lock:
            self.calls.append({"endpoint": sub["endpoint"], **json.loads(payload), "claims": claims})
        if self.raise_exc:
            raise self.raise_exc
        if self.fail_status:
            raise PushError(f"push service returned {self.fail_status}", self.fail_status)

    @property
    def titles(self):
        return [c["title"] for c in self.calls]


@pytest.fixture
def vapid():
    return gen_keys()


def notifier(settings: Settings, vapid, sender) -> PushNotifier:
    store = PushStore(settings.push_file)
    store.upsert({"endpoint": APPLE, "keys": KEYS}, {})
    return PushNotifier(store, vapid["VS_VAPID_PUBLIC_KEY"], vapid["VS_VAPID_PRIVATE_KEY"],
                        vapid["VS_VAPID_SUBJECT"], sender=sender)


# ---------- keys / validation ----------

def test_vapidgen_keys_work_with_pywebpush(vapid):
    from py_vapid import Vapid

    assert "$" not in "".join(vapid.values())
    assert vapid["VS_VAPID_SUBJECT"] == "mailto:me@example.com"
    assert validate_vapid(vapid["VS_VAPID_PUBLIC_KEY"], vapid["VS_VAPID_PRIVATE_KEY"], vapid["VS_VAPID_SUBJECT"]) == []
    v = Vapid.from_string(private_key=vapid["VS_VAPID_PRIVATE_KEY"])
    headers = v.sign({"sub": vapid["VS_VAPID_SUBJECT"], "aud": "https://web.push.apple.com"})
    assert headers["Authorization"].startswith("vapid t=")
    # public key printed matches the private key
    assert vapid["VS_VAPID_PUBLIC_KEY"] in headers["Authorization"]


def test_vapidgen_adds_mailto():
    assert gen_keys("me@example.com")["VS_VAPID_SUBJECT"] == "mailto:me@example.com"


def test_validate_vapid_partial_and_bad():
    assert validate_vapid("", "", "") == []
    assert validate_vapid("abc", "", "")
    assert validate_vapid("abc", "def", "mailto:a@b.c")
    k = gen_keys()
    assert validate_vapid(k["VS_VAPID_PUBLIC_KEY"], k["VS_VAPID_PRIVATE_KEY"], "me@example.com")


@pytest.mark.parametrize("endpoint", [
    "http://web.push.apple.com/x", "https://evil.example/x", "https://web.push.apple.com.evil.example/x",
    "https://127.0.0.1/x", "ftp://fcm.googleapis.com/x", None, 5,
])
def test_subscription_endpoint_rejected(endpoint):
    with pytest.raises(InvalidSubscription):
        validate_subscription({"endpoint": endpoint, "keys": KEYS})


@pytest.mark.parametrize("endpoint", [APPLE, MOZ, "https://fcm.googleapis.com/fcm/send/abc",
                                      "https://wns2-par02p.notify.windows.com/w/?token=x"])
def test_subscription_endpoint_accepted(endpoint):
    assert validate_subscription({"endpoint": endpoint, "keys": KEYS})["endpoint"] == endpoint


def test_subscription_bad_keys():
    with pytest.raises(InvalidSubscription):
        validate_subscription({"endpoint": APPLE, "keys": {"p256dh": "a b", "auth": "x"}})
    with pytest.raises(InvalidSubscription):
        validate_subscription({"endpoint": APPLE})


# ---------- store ----------

def test_store_mode_prefs_remove(tmp_path: Path):
    store = PushStore(tmp_path / "data" / "push-subscriptions.json")
    store.upsert({"endpoint": APPLE, "keys": KEYS}, {"stopping": False, "bogus": True})
    assert (tmp_path / "data" / "push-subscriptions.json").stat().st_mode & 0o777 == 0o600
    assert store.get(APPLE)["prefs"] == {"stopping": False, "restarting": True, "ready": True, "failed": True, "rollback_failed": True}
    store.upsert({"endpoint": APPLE, "keys": KEYS}, {})  # re-subscribe replaces, no duplicate
    assert len(store.all()) == 1
    store.set_prefs(APPLE, {"ready": False})
    assert store.get(APPLE)["prefs"]["ready"] is False
    assert store.remove(APPLE) and store.all() == []
    assert not store.remove(APPLE)


# ---------- notifier ----------

async def test_410_removes_subscription(settings, vapid):
    sender = MockSender(fail_status=410)
    n = notifier(settings, vapid, sender)
    n.notify("ready", "Ready: Japan", "x")
    await n.drain()
    assert len(sender.calls) == 1
    assert n.store.all() == []


async def test_404_removes_and_500_keeps(settings, vapid):
    n = notifier(settings, vapid, MockSender(fail_status=500))
    n.notify("ready", "t", "b")
    await n.drain()
    assert len(n.store.all()) == 1
    n.sender = MockSender(fail_status=404)
    n.notify("ready", "t", "b")
    await n.drain()
    assert n.store.all() == []


async def test_prefs_respected(settings, vapid):
    sender = MockSender()
    n = notifier(settings, vapid, sender)
    n.store.set_prefs(APPLE, {"stopping": False})
    n.notify("stopping", "Stopping", "b")
    n.notify("ready", "Ready", "b")
    await n.drain()
    assert sender.titles == ["Ready"]


async def test_disabled_without_keys(settings):
    sender = MockSender()
    n = PushNotifier(PushStore(settings.push_file), "", "", "", sender=sender)
    assert not n.enabled and n.problems == []
    n.notify("ready", "x", "y")
    await n.drain()
    assert sender.calls == []


# ---------- switcher integration ----------

def make_switcher(settings, vapid, sender, **kw):
    n = notifier(settings, vapid, sender)
    s = with_(settings, **kw) if kw else settings
    ops = FakeOps(s.env_file)
    return Switcher(s, ops, CatalogLoader(s.servers_json, s.home_country), push=n), ops, n


async def run(sw, n, country):
    job = await sw.start_switch(country)
    await sw.wait()
    await n.drain()
    return job


async def test_events_in_order_success(settings, vapid):
    sender = MockSender()
    sw, ops, n = make_switcher(settings, vapid, sender)
    job = await run(sw, n, "New Zealand")
    assert job.result == "success"
    assert [e for e, _ in n.sent] == ["stopping", "restarting", "ready"]
    assert sender.titles == ["Switching to New Zealand", "Restarting VPN stack", "Ready: New Zealand"]
    assert sender.calls[0]["body"].startswith("Stopping Singapore.")
    assert sender.calls[-1]["body"] == "Exit IP 192.0.2.60, ads blocked."
    # one tag per switch, and tapping opens that switch
    assert {c["tag"] for c in sender.calls} == {f"vpn-switcher-{job.id}"}
    assert {c["url"] for c in sender.calls} == {f"/switch?id={job.id}"}
    assert [c["final"] for c in sender.calls] == [False, False, True]
    assert all(c["claims"] == {"sub": "mailto:me@example.com"} for c in sender.calls)


async def test_events_in_order_rollback(settings, vapid):
    sender = MockSender()
    sw, ops, n = make_switcher(settings, vapid, sender)
    ops.report["Japan"] = "KR"
    job = await run(sw, n, "Japan")
    assert job.result == "rolled_back"
    assert [e for e, _ in n.sent] == ["stopping", "restarting", "failed"]
    assert sender.titles[-1] == "Switch failed, rolled back to Singapore"
    assert sender.calls[-1]["body"] == "The exit IP was located in KR instead of Japan."


async def test_events_in_order_rollback_failed(settings, vapid):
    sender = MockSender()
    sw, ops, n = make_switcher(settings, vapid, sender)
    ops.exit_ip = HOME_IP
    job = await run(sw, n, "Japan")
    assert job.result == "rollback_failed"
    assert [e for e, _ in n.sent] == ["stopping", "restarting", "rollback_failed"]
    assert sender.titles[-1] == "Rollback failed, action needed"
    assert sender.calls[-1]["urgent"] is True
    assert sender.calls[-1]["body"].startswith("Traffic was leaving through your home connection")
    blob = json.dumps(sender.calls)
    assert HOME_IP not in blob  # no IPs in failure reasons


async def test_send_failure_does_not_affect_switch(settings, vapid):
    sender = MockSender(raise_exc=RuntimeError("network down"))
    sw, ops, n = make_switcher(settings, vapid, sender)
    job = await run(sw, n, "Japan")
    assert job.result == "success"
    assert envfile.read_country(settings.env_file) == "Japan"
    assert len(sender.calls) == 3


async def test_slow_sender_does_not_block_switch(settings, vapid):
    import time as _t

    def slow(*a):
        _t.sleep(0.5)

    sw, ops, n = make_switcher(settings, vapid, slow)
    n.send_timeout = 0.1
    t0 = _t.monotonic()
    job = await sw.start_switch("Japan")
    await sw.wait()
    assert job.result == "success"
    await n.drain()


def test_short_reason():
    assert short_reason("verify: Exit IP: exit IP 192.0.2.4 is the HOME IP (leak)") == "Exit IP check failed"
    assert short_reason("verify: Coolify restart request failed (HTTP 403)") == "Coolify restart request failed"
    assert short_reason("could not determine home public IP (timeout); nothing changed") == "could not determine home public IP"
    assert "192.0.2.4" not in short_reason("something odd at 192.0.2.4 happened")


# ---------- API ----------

@pytest.fixture
def api(settings, vapid):
    sender = MockSender()
    s = with_(settings, password_hash=hash_password("pw-for-tests!"), cookie_secure=False,
              vapid_public_key=vapid["VS_VAPID_PUBLIC_KEY"], vapid_private_key=vapid["VS_VAPID_PRIVATE_KEY"],
              vapid_subject=vapid["VS_VAPID_SUBJECT"])
    with TestClient(create_app(s, ops=FakeOps(s.env_file), push_sender=sender), base_url="http://127.0.0.1:3142") as c:
        c.post("/api/login", json={"password": "pw-for-tests!"}, headers={"Origin": ORIGIN})
        yield c, sender, s


def post(c, path, body):
    return c.post(path, json=body, headers={"Origin": ORIGIN})


def test_api_push_flow(api):
    c, sender, s = api
    cfg = c.get("/api/push/config").json()
    assert cfg["enabled"] and cfg["public_key"]
    assert post(c, "/api/push/subscribe", {"subscription": {"endpoint": "https://evil.example/x", "keys": KEYS}}).status_code == 400
    r = post(c, "/api/push/subscribe", {"subscription": {"endpoint": APPLE, "keys": KEYS}, "prefs": {"stopping": False}})
    assert r.status_code == 200 and r.json()["prefs"]["stopping"] is False
    assert s.push_file.stat().st_mode & 0o777 == 0o600
    assert post(c, "/api/push/status", {"endpoint": APPLE}).json()["subscribed"]
    assert post(c, "/api/push/prefs", {"endpoint": APPLE, "prefs": {"stopping": True}}).json()["prefs"]["stopping"]
    r = post(c, "/api/push/test", {"endpoint": APPLE})
    assert r.status_code == 200 and sender.titles == ["VPN Switcher"]
    assert post(c, "/api/push/unsubscribe", {"endpoint": APPLE}).json()["removed"]
    assert post(c, "/api/push/test", {"endpoint": APPLE}).status_code == 502


def test_api_push_requires_login(settings):
    with TestClient(create_app(settings, ops=FakeOps(settings.env_file)), base_url="http://127.0.0.1:3142") as c:
        assert c.get("/api/push/config").status_code == 401


def test_api_push_disabled(settings):
    s = with_(settings, password_hash=hash_password("pw-for-tests!"), cookie_secure=False)
    with TestClient(create_app(s, ops=FakeOps(s.env_file)), base_url="http://127.0.0.1:3142") as c:
        c.post("/api/login", json={"password": "pw-for-tests!"}, headers={"Origin": ORIGIN})
        cfg = c.get("/api/push/config").json()
        assert cfg == {"enabled": False, "public_key": None, "events": ["stopping", "restarting", "ready", "failed", "rollback_failed"], "problems": []}
        assert post(c, "/api/push/subscribe", {"subscription": {"endpoint": APPLE, "keys": KEYS}}).status_code == 409
        assert c.get("/api/status").json()["config_problems"] == []  # no warnings when push is unset


def test_sw_push_handlers_present():
    js = (Path(__file__).parents[1] / "app/static/sw.js").read_text()
    assert 'addEventListener("push"' in js and "showNotification" in js
    assert 'addEventListener("notificationclick"' in js and "openWindow" in js


async def test_stages_delivered_in_order_even_if_first_send_is_slow(settings, vapid):
    import time as _t

    order = []

    def sender(sub, payload, key, claims):
        title = json.loads(payload)["title"]
        if title.startswith("Stopping"):
            _t.sleep(0.2)
        order.append(title)

    n = notifier(settings, vapid, sender)
    n.notify("stopping", "Stopping VPN stack", "b")
    n.notify("restarting", "VPN stack restarting", "b")
    n.notify("ready", "Ready: Japan", "b")
    await n.drain()
    assert order == ["Stopping VPN stack", "VPN stack restarting", "Ready: Japan"]


def test_payload_for_rejects_odd_job_ids():
    from app.push import payload_for

    p = payload_for("ready", "t", "b", "abc123")
    assert p["tag"] == "vpn-switcher-abc123" and p["url"] == "/switch?id=abc123"
    p = payload_for("ready", "t", "b", "../x?y")
    assert p["tag"] == "vpn-switcher-ready" and p["url"] == "/"


async def test_old_prefs_get_rollback_failed_on(settings, vapid):
    sender = MockSender()
    n = notifier(settings, vapid, sender)
    n.store.set_prefs(APPLE, {"stopping": True, "restarting": True, "ready": True, "failed": False})
    n.notify("rollback_failed", "Rollback failed, action needed", "b")
    n.notify("failed", "Switch failed", "b")
    await n.drain()
    assert sender.titles == ["Rollback failed, action needed"]


def test_sw_closes_same_tag_and_deep_links():
    js = (Path(__file__).parents[1] / "app/static/sw.js").read_text()
    assert "getNotifications({ tag })" in js and "n.close()" in js
    assert "data.url" in js and "navigate" in js
