from __future__ import annotations

import base64

import pytest
from fastapi.testclient import TestClient

from app.auth import RateLimiter, Sessions, hash_password, verify_password
from app.config import ConfigError, Settings
from app.main import create_app
from tests.conftest import EXPECTED_CONTAINERS, ORIGIN, with_
from tests.test_switcher import FakeOps

PW = "correct horse battery"


@pytest.fixture(scope="module")
def pw_hash():
    return hash_password(PW)


@pytest.fixture
def client(settings: Settings, pw_hash):
    s = with_(settings, password_hash=pw_hash, cookie_secure=False)
    app = create_app(s, ops=FakeOps(s.env_file))
    with TestClient(app, base_url="http://127.0.0.1:3142", client=("127.0.0.1", 50000)) as c:
        yield c


def login(c, password=PW, ip="192.0.2.84"):
    return c.post("/api/login", json={"password": password},
                  headers={"Origin": ORIGIN, "X-Forwarded-For": ip})


def test_password_hash_b64_survives_dollar_signs(pw_hash):
    assert "$" in pw_hash
    b64 = base64.b64encode(pw_hash.encode()).decode()
    assert "$" not in b64
    s = Settings.from_env({"VS_PASSWORD_HASH_B64": b64})
    assert s.password_hash == pw_hash
    assert verify_password(s.password_hash, PW)
    assert not verify_password(s.password_hash, "wrong")
    with pytest.raises(ConfigError):
        Settings.from_env({"VS_PASSWORD_HASH_B64": "not base64 $$$"})


def test_sessions_fingerprint_and_expiry(pw_hash):
    s = Sessions("x" * 40, pw_hash, 30)
    tok = s.issue()
    assert s.valid(tok)
    assert not s.valid(tok + "x")
    assert not s.valid(None)
    assert not Sessions("x" * 40, hash_password("other password!"), 30).valid(tok)  # password rotated
    assert not Sessions("y" * 40, pw_hash, 30).valid(tok)  # secret rotated
    assert not Sessions("x" * 40, pw_hash, -1).valid(tok)  # expired


def test_rate_limiter():
    now = [0.0]
    rl = RateLimiter(per_client=5, global_limit=20, window=900, clock=lambda: now[0])
    for _ in range(5):
        assert not rl.blocked("a")
        rl.fail("a")
    assert rl.blocked("a")
    assert not rl.blocked("b")
    now[0] = 901
    assert not rl.blocked("a")


def test_api_requires_login(client):
    for path in ("/api/status", "/api/countries", "/api/history", "/api/job", "/api/events"):
        assert client.get(path).status_code == 401, path
    r = client.post("/api/switch", json={"country": "Japan"}, headers={"Origin": ORIGIN})
    assert r.status_code == 401


def test_login_flow_and_cookie_flags(client):
    assert client.get("/api/session").json() == {"authenticated": False}
    r = login(client, "wrong")
    assert r.status_code == 401
    r = login(client)
    assert r.status_code == 200
    sc = r.headers["set-cookie"].lower()
    assert "httponly" in sc and "samesite=strict" in sc and "max-age=2592000" in sc
    assert client.get("/api/session").json() == {"authenticated": True}
    assert client.get("/api/status").status_code == 200
    client.post("/api/logout", json={}, headers={"Origin": ORIGIN})
    assert client.get("/api/status").status_code == 401


def test_cookie_secure_flag_on_by_default(settings: Settings, pw_hash):
    s = with_(settings, password_hash=pw_hash)
    with TestClient(create_app(s, ops=FakeOps(s.env_file)), base_url="https://127.0.0.1:3142", client=("127.0.0.1", 50000)) as c:
        r = login(c)
        assert "secure" in r.headers["set-cookie"].lower()


def test_login_rate_limited(client):
    for _ in range(5):
        assert login(client, "nope", ip="192.0.2.9").status_code == 401
    r = login(client, PW, ip="192.0.2.9")
    assert r.status_code == 429
    assert "retry-after" in r.headers
    assert login(client, PW, ip="192.0.2.10").status_code == 200  # other client fine


def test_post_needs_origin_and_json(client):
    login(client)
    assert client.post("/api/switch", json={"country": "Japan"}).status_code == 403
    assert client.post("/api/switch", json={"country": "Japan"}, headers={"Origin": "https://evil.example"}).status_code == 403
    r = client.post("/api/switch", content="country=Japan",
                    headers={"Origin": ORIGIN, "Content-Type": "application/x-www-form-urlencoded"})
    assert r.status_code == 415


def test_countries_and_validation(client):
    login(client)
    data = client.get("/api/countries").json()
    names = [c["name"] for c in data["countries"]]
    assert data["favourites"] == ["Singapore", "New Zealand", "Japan", "Hong Kong", "United States"]
    assert "Canada" not in names and "Atlantis" not in names
    r = client.post("/api/switch", json={"country": "Atlantis"}, headers={"Origin": ORIGIN})
    assert r.status_code == 400
    r = client.post("/api/switch", json={"country": "$(reboot)"}, headers={"Origin": ORIGIN})
    assert r.status_code == 400


def test_switch_via_api(client, settings: Settings):
    login(client)
    r = client.post("/api/switch", json={"country": "Japan"}, headers={"Origin": ORIGIN})
    assert r.status_code == 202
    import time
    for _ in range(200):
        j = client.get("/api/job").json()
        if j["job"]["result"] != "running":
            break
        time.sleep(0.02)
    assert j["job"]["result"] == "success"
    st = client.get("/api/status").json()
    assert st["configured_country"] == "Japan"
    assert st["last"]["to_country"] == "Japan"
    assert set(st["containers"]) == set(EXPECTED_CONTAINERS)


def test_headers_and_static(client):
    r = client.get("/")
    assert r.status_code == 200
    assert "default-src 'self'" in r.headers["content-security-policy"]
    assert r.headers["cache-control"] == "no-store"
    assert client.get("/api/session").headers["cache-control"] == "no-store"
    sw = client.get("/sw.js")
    assert sw.status_code == 200 and "javascript" in sw.headers["content-type"]
    m = client.get("/manifest.webmanifest")
    assert m.json()["display"] == "standalone" and m.json()["name"] == "VPN Switcher"
    for icon in ("apple-touch-icon.png", "icon-192.png", "icon-512.png", "icon-maskable-512.png"):
        assert client.get(f"/static/icons/{icon}").status_code == 200


def test_service_worker_never_caches_api():
    from pathlib import Path

    js = (Path(__file__).parents[1] / "app/static/sw.js").read_text()
    assert 'url.pathname.startsWith("/api/")' in js


def test_no_dev_routes_and_spa_routes_in_production(client):
    assert login(client).status_code == 200
    assert client.get("/api/dev/scenario").status_code == 404
    assert client.post("/api/dev/scenario", json={"name": "fail"}, headers={"Origin": ORIGIN}).status_code == 404
    for path in ("/", "/locations", "/activity", "/settings", "/switch"):
        r = client.get(path)
        assert r.status_code == 200 and "text/html" in r.headers["content-type"]
        assert "Content-Security-Policy" in r.headers
