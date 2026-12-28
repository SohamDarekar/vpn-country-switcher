"""Which Surfshark servers are virtual locations.

Gluetun's servers.json drops Surfshark's "tags" field, so the "virtual" marker
comes from Surfshark's public server API (the same source Gluetun's updater uses).
A snapshot is bundled; a fresher copy is fetched daily and cached in /data.
A virtual server hands out IPs registered to its country while the machine is
elsewhere, so IP location databases may report a different country.
"""

from __future__ import annotations

import json
import logging
import os
import tempfile
import time
from datetime import datetime, timezone
from pathlib import Path

import httpx

log = logging.getLogger("vpn-switcher.virtual")

API_URL = "https://api.surfshark.com/v4/server/clusters/generic"
BUNDLED = Path(__file__).parent / "data" / "surfshark_virtual.json"
REFRESH_EVERY = 24 * 3600
MIN_HOSTS = 10  # sanity check against a broken API answer


def _parse_file(path: Path) -> tuple[set[str], str] | None:
    try:
        data = json.loads(path.read_text())
        hosts = {h for h in data["virtual_hosts"] if isinstance(h, str)}
        return hosts, str(data.get("fetched", ""))
    except (OSError, ValueError, KeyError, TypeError):
        return None


def parse_api(clusters: object) -> set[str]:
    if not isinstance(clusters, list):
        raise ValueError("not a list")
    hosts = set()
    names = 0
    for c in clusters:
        if not isinstance(c, dict) or not isinstance(c.get("connectionName"), str):
            continue
        names += 1
        tags = c.get("tags") or []
        if isinstance(tags, list) and "virtual" in tags:
            hosts.add(c["connectionName"])
    if names < 50 or len(hosts) < MIN_HOSTS:
        raise ValueError("unexpected server list")
    return hosts


class VirtualIndex:
    def __init__(self, cache_path: Path | None, bundled: Path = BUNDLED):
        self.cache_path = cache_path
        self.hosts: set[str] = set()
        self.source = "none"
        self.fetched = ""
        self._last_attempt = 0.0
        for path, label in ((cache_path, "cache"), (bundled, "bundled")):
            if path is None:
                continue
            parsed = _parse_file(path)
            if parsed:
                self.hosts, self.fetched = parsed
                self.source = label
                break

    def is_virtual_host(self, hostname: str) -> bool:
        return hostname in self.hosts

    def is_virtual(self, hostnames: set[str]) -> bool:
        """A country counts as virtual if any of its WireGuard servers is."""
        return any(h in self.hosts for h in hostnames)

    def stale(self) -> bool:
        if not self.fetched:
            return True
        try:
            age = datetime.now(timezone.utc) - datetime.fromisoformat(self.fetched)
        except ValueError:
            return True
        return age.total_seconds() > REFRESH_EVERY

    async def refresh(self, http: httpx.AsyncClient, force: bool = False) -> bool:
        """Fetch the current list. Never raises; keeps the old list on any problem."""
        now = time.monotonic()
        if not force and (not self.stale() or now - self._last_attempt < 3600):
            return False
        self._last_attempt = now
        try:
            r = await http.get(API_URL, timeout=15, headers={"Accept": "application/json"})
            r.raise_for_status()
            hosts = parse_api(r.json())
        except Exception as exc:
            log.warning("could not refresh Surfshark virtual list (%s); using %s copy", type(exc).__name__, self.source)
            return False
        self.hosts = hosts
        self.fetched = datetime.now(timezone.utc).isoformat(timespec="seconds")
        self.source = "api"
        if self.cache_path:
            try:
                self.cache_path.parent.mkdir(parents=True, exist_ok=True)
                fd, tmp = tempfile.mkstemp(prefix=".virtual-", dir=self.cache_path.parent)
                with os.fdopen(fd, "w") as fh:
                    json.dump({"source": API_URL, "fetched": self.fetched, "virtual_hosts": sorted(hosts)}, fh)
                os.replace(tmp, self.cache_path)
            except OSError:
                pass
        log.info("Surfshark virtual list refreshed: %d virtual servers", len(hosts))
        return True
