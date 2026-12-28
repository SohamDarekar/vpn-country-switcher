from __future__ import annotations

import json
from pathlib import Path

import pytest

from app.countries import canonical, retroloc_country
from app.servers import CatalogLoader, ServersError, parse_catalog


def test_only_surfshark_wireguard_with_key(servers_json: Path):
    cat = CatalogLoader(servers_json, "Canada").load()
    names = set(cat.countries)
    assert "Atlantis" not in names  # openvpn only
    assert "New Caledonia" not in names  # empty wgpubkey
    assert "Narnia" not in names  # other provider
    assert {"Singapore", "New Zealand", "Japan", "Hong Kong", "United States", "Mongolia", "South Korea"} <= names
    assert cat.countries["United States"].cities == {"Dallas", "Seattle"}
    assert cat.countries["New Zealand"].servers == 2


def test_home_country_not_selectable(servers_json: Path):
    cat = CatalogLoader(servers_json, "Canada").load()
    assert "Canada" in cat.countries
    assert "Canada" not in cat.selectable()
    assert not cat.is_selectable("Canada")
    assert not cat.is_selectable("Atlantis")
    assert cat.is_selectable("Japan")


def test_retroloc_physical_country(servers_json: Path):
    cat = CatalogLoader(servers_json, "Canada").load()
    assert cat.countries["Mongolia"].accepted == {"Mongolia", "Hong Kong"}
    assert cat.countries["Japan"].accepted == {"Japan"}  # "Japan Tokyo" -> Japan itself
    assert cat.countries["South Korea"].accepted == {"South Korea"}  # "Korea" alias


@pytest.mark.parametrize("content", [b"", b"{not json", b"{}", b'{"surfshark": {"servers": []}}',
                                     b'{"surfshark": {"servers": [{"vpn": "openvpn", "country": "X"}]}}'])
def test_bad_files_raise(tmp_path: Path, content: bytes):
    p = tmp_path / "s.json"
    p.write_bytes(content)
    with pytest.raises(ServersError):
        CatalogLoader(p, "Canada").load()


def test_missing_file_raises(tmp_path: Path):
    with pytest.raises(ServersError, match="not readable"):
        CatalogLoader(tmp_path / "nope.json", "Canada").load()


def test_reload_on_mtime_change(servers_json: Path):
    import os

    loader = CatalogLoader(servers_json, "Canada")
    assert "Japan" in loader.load().countries
    data = json.loads(servers_json.read_text())
    data["surfshark"]["servers"] = [s for s in data["surfshark"]["servers"] if s["country"] != "Japan"]
    servers_json.write_text(json.dumps(data))
    st = servers_json.stat()
    os.utime(servers_json, (st.st_atime, st.st_mtime + 10))
    assert "Japan" not in loader.load().countries


@pytest.mark.parametrize("reported,expected", [
    ("SG", "Singapore"), ("sg", "Singapore"), ("Singapore", "Singapore"), ("singapore", "Singapore"),
    ("Czechia", "Czech Republic"), ("Morocco", "Marocco"), ("Korea", "South Korea"), ("KR", "South Korea"),
    ("Macao", "Macau"), ("Türkiye", "Turkey"), ("United States of America", "United States"), ("US", "United States"),
    ("AU", "Australia"), ("Australia", "Australia"), ("Viet Nam", "Vietnam"),
])
def test_canonical(reported, expected):
    assert canonical(reported, {"Singapore", "Czech Republic", "Marocco"}) == expected


def test_canonical_empty():
    assert canonical(None) is None
    assert canonical("") is None


def test_retroloc_country_parsing():
    known = {"Canada", "Hong Kong", "Germany", "Slovakia", "United States"}
    assert retroloc_country("Canada Toronto", known) == "Canada"
    assert retroloc_country("Hong Kong", known) == "Hong Kong"
    assert retroloc_country("Germany Frankfurt am Main st001", known) == "Germany"
    assert retroloc_country("Slovekia", known) == "Slovakia"
    assert retroloc_country("Korea", known) == "South Korea"
    assert retroloc_country("Nowhere", known) is None
    assert retroloc_country(None, known) is None


def test_parse_real_shape():
    data = {"surfshark": {"servers": [{"vpn": "wireguard", "country": "Japan", "city": "Tokyo", "wgpubkey": "x"}]}}
    assert list(parse_catalog(data, "Canada").countries) == ["Japan"]
