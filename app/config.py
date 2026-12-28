"""Settings, read once from environment variables (see .env.example).

Values that depend on the deployment have no default: problems() names every one
that is missing, and the app refuses to start (see main.load_settings).

Secrets are never logged. The password hash is stored base64-encoded because
argon2 hashes contain "$", which Docker Compose / Coolify would interpolate.
"""

from __future__ import annotations

import base64
import binascii
import ipaddress
import os
from dataclasses import dataclass
from pathlib import Path

from .countries import ISO2, canonical


class ConfigError(Exception):
    pass


FAVOURITES = ("Singapore", "New Zealand", "Japan", "Hong Kong", "United States")


def decode_b64(value: str, name: str) -> str:
    value = value.strip()
    if not value:
        return ""
    try:
        return base64.b64decode(value, validate=True).decode("utf-8")
    except (binascii.Error, UnicodeDecodeError) as exc:
        raise ConfigError(f"{name} is not valid base64") from exc


def _list(value: str) -> tuple[str, ...]:
    return tuple(v.strip() for v in value.split(",") if v.strip())


IPNetwork = ipaddress.IPv4Network | ipaddress.IPv6Network
LOOPBACK = "127.0.0.0/8,::1"


def parse_networks(value: str, name: str) -> tuple[IPNetwork, ...]:
    out = []
    for item in _list(value):
        try:
            out.append(ipaddress.ip_network(item))
        except ValueError as exc:
            raise ConfigError(f"{name}: {item!r} is not an IP address or CIDR range") from exc
    return tuple(out)


def _bool(value: str | None, default: bool) -> bool:
    if value is None or value == "":
        return default
    return value.strip().lower() in {"1", "true", "yes", "on"}


@dataclass(frozen=True)
class Settings:
    env_file: Path = Path("/gluetun-env/gluetun.env")
    servers_json: Path = Path("/servers.json")
    data_dir: Path = Path("/data")
    port: int = 3142

    coolify_url: str = "http://127.0.0.1:8000/api/v1"
    coolify_token: str = ""
    service_uuid: str = ""

    gluetun_url: str = ""
    gluetun_api_key: str = ""

    pihole_main_url: str = ""
    pihole_main_password: str = ""
    pihole_vpn_url: str = ""
    pihole_vpn_password: str = ""

    main_dns: str = "127.0.0.1"
    exit_dns: str = ""
    qbittorrent_url: str = ""
    home_country: str = ""  # an exit here means a leak; never selectable
    home_ip_url: str = "https://1.1.1.1/cdn-cgi/trace"

    password_hash: str = ""
    session_secret: str = ""
    session_days: int = 30
    cookie_secure: bool = True
    allowed_origins: tuple[str, ...] = ()
    # Direct peers whose X-Forwarded-For header is believed
    trusted_proxies: tuple[IPNetwork, ...] = parse_networks(LOOPBACK, "default")

    ntfy_url: str = ""
    ntfy_topic: str = ""
    ntfy_token: str = ""

    vapid_public_key: str = ""
    vapid_private_key: str = ""
    vapid_subject: str = ""

    force_fail: bool = False

    expected_containers: tuple[str, ...] = ()
    favourites: tuple[str, ...] = FAVOURITES

    # Timeouts (seconds)
    stop_wait: float = 90.0
    stop_poll: float = 1.0
    verify_timeout: float = 240.0
    verify_poll: float = 3.0
    gravity_grace: float = 45.0
    final_settle: float = 10.0

    @property
    def push_file(self) -> Path:
        return self.data_dir / "push-subscriptions.json"

    @property
    def backup_dir(self) -> Path:
        return self.data_dir / "backups"

    @classmethod
    def from_env(cls, env: dict[str, str] | None = None) -> "Settings":
        e = dict(os.environ if env is None else env)

        def g(name: str, default: str = "") -> str:
            return e.get(name, "").strip() or default  # compose passes unset variables as ""

        origins = tuple(o.rstrip("/") for o in _list(g("VS_ALLOWED_ORIGINS")))
        s = cls(
            env_file=Path(g("VS_ENV_FILE", str(cls.env_file))),
            servers_json=Path(g("VS_SERVERS_JSON", str(cls.servers_json))),
            data_dir=Path(g("VS_DATA_DIR", str(cls.data_dir))),
            port=int(g("VS_PORT", "3142")),
            coolify_url=g("VS_COOLIFY_URL", cls.coolify_url).rstrip("/"),
            coolify_token=g("VS_COOLIFY_TOKEN"),
            service_uuid=g("VS_SERVICE_UUID"),
            gluetun_url=g("VS_GLUETUN_URL").rstrip("/"),
            gluetun_api_key=g("VS_GLUETUN_API_KEY"),
            pihole_main_url=g("VS_PIHOLE_MAIN_URL").rstrip("/"),
            pihole_main_password=g("VS_PIHOLE_MAIN_PASSWORD"),
            pihole_vpn_url=g("VS_PIHOLE_VPN_URL").rstrip("/"),
            pihole_vpn_password=g("VS_PIHOLE_VPN_PASSWORD"),
            main_dns=g("VS_MAIN_DNS", cls.main_dns),
            exit_dns=g("VS_EXIT_DNS"),
            qbittorrent_url=g("VS_QBITTORRENT_URL").rstrip("/"),
            home_country=canonical(g("VS_HOME_COUNTRY")) or "",
            expected_containers=_list(g("VS_EXPECTED_CONTAINERS")),
            home_ip_url=g("VS_HOME_IP_URL", cls.home_ip_url),
            password_hash=decode_b64(g("VS_PASSWORD_HASH_B64"), "VS_PASSWORD_HASH_B64"),
            session_secret=g("VS_SESSION_SECRET"),
            session_days=int(g("VS_SESSION_DAYS", "30")),
            cookie_secure=_bool(e.get("VS_COOKIE_SECURE"), True),
            allowed_origins=origins,
            trusted_proxies=parse_networks(g("VS_TRUSTED_PROXIES", LOOPBACK), "VS_TRUSTED_PROXIES"),
            ntfy_url=g("VS_NTFY_URL").rstrip("/"),
            ntfy_topic=g("VS_NTFY_TOPIC"),
            ntfy_token=g("VS_NTFY_TOKEN"),
            vapid_public_key=g("VS_VAPID_PUBLIC_KEY").strip(),
            vapid_private_key=g("VS_VAPID_PRIVATE_KEY").strip(),
            vapid_subject=g("VS_VAPID_SUBJECT").strip(),
            force_fail=_bool(e.get("VS_FORCE_FAIL"), False),
        )
        return s

    def problems(self) -> list[str]:
        """Missing required settings (names only, never values)."""
        out = []
        for name, val in (
            ("VS_COOLIFY_TOKEN", self.coolify_token),
            ("VS_GLUETUN_API_KEY", self.gluetun_api_key),
            ("VS_PIHOLE_MAIN_PASSWORD", self.pihole_main_password),
            ("VS_PIHOLE_VPN_PASSWORD", self.pihole_vpn_password),
            ("VS_PASSWORD_HASH_B64", self.password_hash),
            ("VS_SESSION_SECRET", self.session_secret),
            ("VS_ALLOWED_ORIGINS", self.allowed_origins),
            ("VS_SERVICE_UUID", self.service_uuid),
            ("VS_GLUETUN_URL", self.gluetun_url),
            ("VS_PIHOLE_MAIN_URL", self.pihole_main_url),
            ("VS_PIHOLE_VPN_URL", self.pihole_vpn_url),
            ("VS_QBITTORRENT_URL", self.qbittorrent_url),
            ("VS_EXIT_DNS", self.exit_dns),
            ("VS_HOME_COUNTRY", self.home_country),
            ("VS_EXPECTED_CONTAINERS", self.expected_containers),
        ):
            if not val:
                out.append(f"{name} is not set")
        if self.session_secret and len(self.session_secret) < 32:
            out.append("VS_SESSION_SECRET must be at least 32 characters")
        if self.home_country and self.home_country not in ISO2.values():
            out.append("VS_HOME_COUNTRY is not a known country name or two-letter code")
        return out
