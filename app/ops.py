"""Live implementation of the operations the switcher needs (mocked in tests)."""

from __future__ import annotations

import httpx

from .clients import (
    CoolifyClient,
    GluetunClient,
    PiholeClient,
    home_public_ip,
    http_alive,
    ntfy,
    resolve_a,
)
from .config import Settings


class LiveOps:
    def __init__(self, settings: Settings, http: httpx.AsyncClient):
        self.s = settings
        self.http = http
        self.coolify = CoolifyClient(http, settings.coolify_url, settings.coolify_token, settings.service_uuid)
        self.gluetun = GluetunClient(http, settings.gluetun_url, settings.gluetun_api_key)
        self.pihole_main = PiholeClient(http, settings.pihole_main_url, settings.pihole_main_password)
        self.pihole_vpn = PiholeClient(http, settings.pihole_vpn_url, settings.pihole_vpn_password)

    async def home_ip(self) -> str:
        return await home_public_ip(self.http, self.s.home_ip_url)

    async def restart(self) -> str:
        return await self.coolify.restart()

    async def stack_down(self) -> bool:
        if not await self.gluetun.reachable():
            return True
        try:
            st = await self.coolify.container_statuses()
        except Exception:
            return False
        g = st.get("gluetun", "")
        return bool(g) and not g.startswith("running")

    async def stack_up(self) -> bool:
        """First sign of the stack coming back: Gluetun's control server answers again."""
        return await self.gluetun.reachable()

    async def containers(self) -> dict[str, str]:
        return await self.coolify.container_statuses()

    async def vpn_status(self) -> str:
        return await self.gluetun.vpn_status()

    async def public_ip(self) -> dict:
        return await self.gluetun.public_ip()

    async def resolve(self, server: str, name: str) -> list[str]:
        return await resolve_a(server, name)

    async def gravity(self) -> tuple[int, int]:
        return await self.pihole_main.gravity_count(), await self.pihole_vpn.gravity_count()

    async def qbittorrent(self) -> int:
        return await http_alive(self.http, self.s.qbittorrent_url + "/")

    async def notify(self, title: str, message: str) -> None:
        await ntfy(self.http, self.s.ntfy_url, self.s.ntfy_topic, self.s.ntfy_token, title, message)
