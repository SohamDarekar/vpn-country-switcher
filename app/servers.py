"""Surfshark WireGuard country list from Gluetun's servers.json.

Only Surfshark entries with vpn == "wireguard" and a non-empty wgpubkey count.
If the file is missing, unreadable or yields nothing, ServersError is raised and
switching is refused (there is no free-text fallback).
"""

from __future__ import annotations

import json
from dataclasses import dataclass, field
from pathlib import Path

from .countries import retroloc_country


class ServersError(Exception):
    pass


@dataclass
class CountryInfo:
    name: str
    cities: set[str] = field(default_factory=set)
    servers: int = 0
    physical: set[str] = field(default_factory=set)  # countries derived from retroloc
    hostnames: set[str] = field(default_factory=set)

    @property
    def accepted(self) -> set[str]:
        """Exit countries that count as a match for this choice."""
        return {self.name} | self.physical


@dataclass
class Catalog:
    countries: dict[str, CountryInfo]
    mtime: float
    home_country: str

    def selectable(self) -> list[str]:
        return sorted(n for n in self.countries if n != self.home_country)

    def is_selectable(self, name: str) -> bool:
        return name in self.countries and name != self.home_country

    def info(self, name: str) -> CountryInfo:
        return self.countries[name]


def parse_catalog(data: object, home_country: str, mtime: float = 0.0) -> Catalog:
    try:
        servers = data["surfshark"]["servers"]  # type: ignore[index]
    except (KeyError, TypeError) as exc:
        raise ServersError("servers.json has no surfshark.servers list") from exc
    if not isinstance(servers, list):
        raise ServersError("surfshark.servers is not a list")

    countries: dict[str, CountryInfo] = {}
    retrolocs: dict[str, set[str]] = {}
    for s in servers:
        if not isinstance(s, dict):
            continue
        if s.get("vpn") != "wireguard" or not s.get("wgpubkey"):
            continue
        name = s.get("country")
        if not isinstance(name, str) or not name.strip():
            continue
        info = countries.setdefault(name, CountryInfo(name=name))
        info.servers += 1
        if isinstance(s.get("city"), str) and s["city"]:
            info.cities.add(s["city"])
        if isinstance(s.get("hostname"), str) and s["hostname"]:
            info.hostnames.add(s["hostname"])
        if isinstance(s.get("retroloc"), str) and s["retroloc"]:
            retrolocs.setdefault(name, set()).add(s["retroloc"])

    if not countries:
        raise ServersError("servers.json contains no Surfshark WireGuard servers")

    known = set(countries)
    for name, rls in retrolocs.items():
        for rl in rls:
            phys = retroloc_country(rl, known)
            if phys and phys != name:
                countries[name].physical.add(phys)
    return Catalog(countries=countries, mtime=mtime, home_country=home_country)


class CatalogLoader:
    """Loads servers.json, reloading when its mtime changes."""

    def __init__(self, path: Path, home_country: str):
        self.path = path
        self.home_country = home_country
        self._cache: Catalog | None = None

    def load(self) -> Catalog:
        try:
            mtime = self.path.stat().st_mtime
        except OSError as exc:
            raise ServersError(f"servers.json not readable: {exc.strerror}") from exc
        if self._cache and self._cache.mtime == mtime:
            return self._cache
        try:
            with self.path.open("rb") as fh:
                data = json.load(fh)
        except OSError as exc:
            raise ServersError(f"servers.json not readable: {exc.strerror}") from exc
        except ValueError as exc:
            raise ServersError("servers.json is not valid JSON") from exc
        self._cache = parse_catalog(data, self.home_country, mtime)
        return self._cache
