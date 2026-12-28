from __future__ import annotations

import shutil
from dataclasses import replace
from pathlib import Path

import pytest

from app.config import Settings

FIXTURES = Path(__file__).parent / "fixtures"
DUMMY_KEY = b"DUMMYPRIVATEKEYdummyprivatekeyDUMMY0000000="
HOME_COUNTRY = "Canada"
EXPECTED_CONTAINERS = ("gluetun", "dns", "pihole-vpn", "sync", "exit-node", "qbittorrent")
ORIGIN = "https://vpn.example.ts.net:3142"


@pytest.fixture
def env_file(tmp_path: Path) -> Path:
    d = tmp_path / "gluetun-env"
    d.mkdir()
    p = d / "gluetun.env"
    shutil.copyfile(FIXTURES / "gluetun.env", p)
    p.chmod(0o600)
    return p


@pytest.fixture
def servers_json(tmp_path: Path) -> Path:
    p = tmp_path / "servers.json"
    shutil.copyfile(FIXTURES / "servers.json", p)
    return p


@pytest.fixture
def settings(tmp_path: Path, env_file: Path, servers_json: Path) -> Settings:
    return Settings(
        env_file=env_file,
        servers_json=servers_json,
        data_dir=tmp_path / "data",
        coolify_token="t",
        gluetun_api_key="k",
        pihole_main_password="p1",
        pihole_vpn_password="p2",
        password_hash="$argon2id$dummy",
        session_secret="s" * 40,
        service_uuid="example-service-uuid",
        gluetun_url="http://127.0.0.1:18000",
        pihole_main_url="http://127.0.0.1:18001",
        pihole_vpn_url="http://127.0.0.1:18002",
        qbittorrent_url="http://127.0.0.1:18003",
        exit_dns="192.0.2.53",
        home_country=HOME_COUNTRY,
        expected_containers=EXPECTED_CONTAINERS,
        allowed_origins=(ORIGIN,),
        stop_wait=0.3,
        stop_poll=0.01,
        verify_timeout=0.4,
        verify_poll=0.01,
        gravity_grace=0.1,
        final_settle=0.0,
    )


def with_(settings: Settings, **kw) -> Settings:
    return replace(settings, **kw)
