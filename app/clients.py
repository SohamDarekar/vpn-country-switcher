"""Thin clients for everything the switcher talks to. No secrets in messages."""

from __future__ import annotations

import ipaddress

import dns.asyncquery
import dns.exception
import dns.message
import dns.rcode
import dns.rdatatype
import httpx


class CheckError(Exception):
    pass


def _short(exc: Exception) -> str:
    if isinstance(exc, httpx.HTTPStatusError):
        return f"HTTP {exc.response.status_code}"
    if isinstance(exc, httpx.TimeoutException):
        return "timeout"
    if isinstance(exc, httpx.ConnectError):
        return "connection refused/unreachable"
    return type(exc).__name__


class CoolifyClient:
    def __init__(self, http: httpx.AsyncClient, base_url: str, token: str, service_uuid: str):
        self.http, self.base, self.token, self.uuid = http, base_url, token, service_uuid

    @property
    def _headers(self) -> dict[str, str]:
        return {"Authorization": f"Bearer {self.token}", "Accept": "application/json"}

    async def restart(self) -> str:
        r = await self.http.post(f"{self.base}/services/{self.uuid}/restart", headers=self._headers, timeout=20)
        if r.status_code != 200:
            raise CheckError(f"Coolify restart returned HTTP {r.status_code}")
        try:
            return str(r.json().get("message", ""))
        except ValueError:
            return ""

    async def container_statuses(self) -> dict[str, str]:
        r = await self.http.get(f"{self.base}/services/{self.uuid}", headers=self._headers, timeout=10)
        if r.status_code != 200:
            raise CheckError(f"Coolify service lookup returned HTTP {r.status_code}")
        body = r.json()
        out: dict[str, str] = {}
        for group in ("applications", "databases"):
            for item in body.get(group) or []:
                name = item.get("name")
                if name:
                    out[name] = str(item.get("status") or "unknown")
        return out


class GluetunClient:
    def __init__(self, http: httpx.AsyncClient, base_url: str, api_key: str):
        self.http, self.base, self.key = http, base_url, api_key

    async def _get(self, path: str) -> dict:
        r = await self.http.get(f"{self.base}{path}", headers={"X-API-Key": self.key}, timeout=5)
        r.raise_for_status()
        return r.json()

    async def vpn_status(self) -> str:
        return str((await self._get("/v1/vpn/status")).get("status", ""))

    async def public_ip(self) -> dict:
        return await self._get("/v1/publicip/ip")

    async def reachable(self) -> bool:
        """True if the control server answers at all (any HTTP status)."""
        try:
            await self.http.get(f"{self.base}/v1/vpn/status", headers={"X-API-Key": self.key}, timeout=2)
            return True
        except httpx.HTTPError:
            return False


class PiholeClient:
    """Pi-hole v6 API. Always logs out afterwards (sessions are limited)."""

    def __init__(self, http: httpx.AsyncClient, base_url: str, password: str):
        self.http, self.base, self.password = http, base_url, password

    async def gravity_count(self) -> int:
        r = await self.http.post(f"{self.base}/api/auth", json={"password": self.password}, timeout=10)
        if r.status_code != 200:
            raise CheckError(f"Pi-hole login at {self.base} returned HTTP {r.status_code}")
        sess = r.json().get("session") or {}
        sid = sess.get("sid")
        if not sess.get("valid") or not sid:
            raise CheckError(f"Pi-hole login at {self.base} was rejected")
        headers = {"X-FTL-SID": sid}
        try:
            r = await self.http.get(f"{self.base}/api/stats/summary", headers=headers, timeout=10)
            r.raise_for_status()
            return int(r.json()["gravity"]["domains_being_blocked"])
        finally:
            try:
                await self.http.delete(f"{self.base}/api/auth", headers=headers, timeout=5)
            except httpx.HTTPError:
                pass


async def resolve_a(server: str, name: str, port: int = 53, timeout: float = 3.0) -> list[str]:
    """A records for name from a specific server. [] on NXDOMAIN/NODATA."""
    q = dns.message.make_query(name, dns.rdatatype.A)
    try:
        resp = await dns.asyncquery.udp(q, server, port=port, timeout=timeout)
    except dns.exception.Timeout as exc:
        raise CheckError(f"DNS timeout from {server}") from exc
    except OSError as exc:
        raise CheckError(f"DNS error from {server}: {exc.strerror or type(exc).__name__}") from exc
    rc = resp.rcode()
    if rc == dns.rcode.NXDOMAIN:
        return []
    if rc != dns.rcode.NOERROR:
        raise CheckError(f"DNS {dns.rcode.to_text(rc)} from {server}")
    out = []
    for rrset in resp.answer:
        if rrset.rdtype == dns.rdatatype.A:
            out.extend(r.address for r in rrset)
    return out


def is_blocked_answer(ips: list[str]) -> bool:
    return bool(ips) and all(ip == "0.0.0.0" for ip in ips)


def is_real_answer(ips: list[str]) -> bool:
    if not ips:
        return False
    for ip in ips:
        a = ipaddress.ip_address(ip)
        if a.is_unspecified or a.is_loopback or a.is_private:
            return False
    return True


async def home_public_ip(http: httpx.AsyncClient, url: str) -> str:
    """Home (non-VPN) public IP. The app uses host networking, so this goes out directly."""
    r = await http.get(url, timeout=8)
    r.raise_for_status()
    for line in r.text.splitlines():
        if line.startswith("ip="):
            ip = line[3:].strip()
            ipaddress.ip_address(ip)
            return ip
    raise CheckError("could not read home public IP")


async def http_alive(http: httpx.AsyncClient, url: str) -> int:
    r = await http.get(url, timeout=5)
    if r.status_code >= 500:
        raise CheckError(f"HTTP {r.status_code}")
    return r.status_code


async def ntfy(http: httpx.AsyncClient, url: str, topic: str, token: str, title: str, message: str, priority: str = "high") -> None:
    if not url or not topic:
        return
    headers = {"Title": title, "Priority": priority, "Tags": "warning"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    try:
        await http.post(f"{url}/{topic}", content=message.encode(), headers=headers, timeout=10)
    except httpx.HTTPError:
        pass


short_error = _short
