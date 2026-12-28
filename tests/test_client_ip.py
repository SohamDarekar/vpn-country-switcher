from __future__ import annotations

import logging
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from starlette.requests import Request

from app.auth import hash_password
from app.config import ConfigError, Settings, parse_networks
from app.main import client_ip, create_app
from tests.conftest import ORIGIN, with_
from tests.test_switcher import FakeOps

LOOPBACK = Settings().trusted_proxies
PROXY = parse_networks("192.0.2.10, 192.0.2.128/28, 2001:db8::/64", "test")


def req(peer: str | None, *xff: str) -> Request:
    return Request({"type": "http", "client": (peer, 1234) if peer else None,
                    "headers": [(b"x-forwarded-for", v.encode()) for v in xff]})


@pytest.mark.parametrize("trusted,peer,xff,expected", [
    # default: loopback only
    (LOOPBACK, "127.0.0.1", ["192.0.2.50"], "192.0.2.50"),
    (LOOPBACK, "::1", ["192.0.2.50"], "192.0.2.50"),
    (LOOPBACK, "192.0.2.10", ["192.0.2.50"], "192.0.2.10"),
    # configured proxy; loopback is replaced, not added
    (PROXY, "192.0.2.10", ["192.0.2.50"], "192.0.2.50"),
    (PROXY, "192.0.2.130", ["192.0.2.50"], "192.0.2.50"),
    (PROXY, "::ffff:192.0.2.10", ["192.0.2.50"], "192.0.2.50"),
    (PROXY, "2001:db8::5", ["192.0.2.50"], "192.0.2.50"),
    (PROXY, "192.0.2.11", ["192.0.2.50"], "192.0.2.11"),
    (PROXY, "127.0.0.1", ["192.0.2.50"], "127.0.0.1"),
    # forged entries on the left are never used
    (PROXY, "192.0.2.10", ["192.0.2.99, 192.0.2.50"], "192.0.2.50"),
    (PROXY, "192.0.2.10", ["192.0.2.99", "192.0.2.50"], "192.0.2.50"),
    (PROXY, "192.0.2.10", ["192.0.2.99, 192.0.2.50, 192.0.2.130"], "192.0.2.50"),
    # missing or garbage header
    (PROXY, "192.0.2.10", [], "192.0.2.10"),
    (PROXY, "192.0.2.10", ["garbage"], "192.0.2.10"),
    (PROXY, "192.0.2.10", ["192.0.2.99, garbage"], "192.0.2.10"),
    (PROXY, None, ["192.0.2.50"], "unknown"),
])
def test_client_ip(trusted, peer, xff, expected):
    assert client_ip(req(peer, *xff), trusted) == expected


def test_trusted_proxies_setting():
    assert Settings.from_env({}).trusted_proxies == LOOPBACK
    assert Settings.from_env({"VS_TRUSTED_PROXIES": ""}).trusted_proxies == LOOPBACK  # unset in compose
    assert Settings.from_env({"VS_TRUSTED_PROXIES": "192.0.2.10"}).trusted_proxies == parse_networks("192.0.2.10/32", "x")
    for bad in ("caddy", "192.0.2.10/24", "*"):
        with pytest.raises(ConfigError, match="VS_TRUSTED_PROXIES"):
            Settings.from_env({"VS_TRUSTED_PROXIES": bad})


def test_rate_limit_cannot_be_dodged_by_untrusted_peer(settings, caplog):
    s = with_(settings, password_hash=hash_password("pw-for-tests!"), cookie_secure=False)
    with TestClient(create_app(s, ops=FakeOps(s.env_file)), base_url="http://192.0.2.1:3142",
                    client=("192.0.2.10", 5000)) as c, caplog.at_level(logging.INFO, "vpn-switcher"):
        codes = [c.post("/api/login", json={"password": "nope"},
                        headers={"Origin": ORIGIN, "X-Forwarded-For": f"192.0.2.{100 + i}"}).status_code for i in range(6)]
    assert codes == [401] * 5 + [429]
    assert caplog.text.count("ignoring X-Forwarded-For from untrusted peer 192.0.2.10") == 1
    assert "login failed from 192.0.2.10 (peer 192.0.2.10)" in caplog.text


def test_uvicorn_does_not_rewrite_the_peer():
    dockerfile = Path(__file__).parents[1] / "Dockerfile"
    if not dockerfile.exists():
        pytest.skip("Dockerfile is not copied into the image test stage")
    assert "--no-proxy-headers" in dockerfile.read_text()
