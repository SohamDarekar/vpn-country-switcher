from __future__ import annotations

import base64
import re
from pathlib import Path

import pytest

from app.config import Settings
from app.main import create_app

ROOT = Path(__file__).parents[1]
REQUIRED = {
    "VS_COOLIFY_TOKEN": "t", "VS_GLUETUN_API_KEY": "k", "VS_PIHOLE_MAIN_PASSWORD": "p1", "VS_PIHOLE_VPN_PASSWORD": "p2",
    "VS_PASSWORD_HASH_B64": base64.b64encode(b"$argon2id$dummy").decode(), "VS_SESSION_SECRET": "s" * 40,
    "VS_ALLOWED_ORIGINS": "https://vpn.example.ts.net:3142", "VS_SERVICE_UUID": "example-service-uuid",
    "VS_GLUETUN_URL": "http://127.0.0.1:18000", "VS_PIHOLE_MAIN_URL": "http://127.0.0.1:18001",
    "VS_PIHOLE_VPN_URL": "http://127.0.0.1:18002", "VS_QBITTORRENT_URL": "http://127.0.0.1:18003",
    "VS_EXIT_DNS": "192.0.2.53", "VS_HOME_COUNTRY": "CA", "VS_EXPECTED_CONTAINERS": "gluetun, dns",
}


@pytest.fixture
def clean_env(monkeypatch, tmp_path):
    import os
    for k in list(os.environ):
        if k.startswith("VS_"):
            monkeypatch.delenv(k)
    for k, v in REQUIRED.items():
        monkeypatch.setenv(k, v)
    monkeypatch.setenv("VS_DATA_DIR", str(tmp_path))
    return monkeypatch


def test_complete_env_starts(clean_env):
    assert create_app()
    s = Settings.from_env()
    assert s.home_country == "Canada" and s.expected_containers == ("gluetun", "dns")


@pytest.mark.parametrize("name", REQUIRED)
@pytest.mark.parametrize("value", [None, "", "  "])
def test_each_missing_value_stops_startup(clean_env, name, value):
    clean_env.delenv(name) if value is None else clean_env.setenv(name, value)
    with pytest.raises(SystemExit, match=f"refusing to start(.|\n)*{name} is not set"):
        create_app()


@pytest.mark.parametrize("name,value", [("VS_HOME_COUNTRY", "Atlantis"), ("VS_PASSWORD_HASH_B64", "secret $$$"),
                                        ("VS_SESSION_SECRET", "short"), ("VS_PORT", "abc")])
def test_invalid_values_stop_startup(clean_env, name, value):
    clean_env.setenv(name, value)
    with pytest.raises(SystemExit, match="refusing to start") as exc:
        create_app()
    if name in ("VS_PASSWORD_HASH_B64", "VS_SESSION_SECRET"):
        assert value not in str(exc.value)


def test_compose_and_example_cover_every_required_variable():
    compose = (ROOT / "docker-compose.yml").read_text() if (ROOT / "docker-compose.yml").exists() else None
    if compose is None:
        pytest.skip("compose file is not copied into the image test stage")
    example = (ROOT / ".env.example").read_text()
    for name in REQUIRED:
        assert f"{name}: ${{{name}}}\n" in compose, name  # passed through, no fallback
    for name in re.findall(r"\$\{(VS_\w+)", compose):
        assert re.search(rf"^#?{name}=", example, re.M), name
