from __future__ import annotations

import json
import time
from pathlib import Path

import httpx
import pytest

from app import envfile
from app.config import Settings
from app.servers import CatalogLoader
from app.switcher import Switcher, virtual_warning
from app.virtual import BUNDLED, VirtualIndex, parse_api
from tests.conftest import with_
from tests.test_switcher import HOME_IP, FakeOps

VIRTUAL_HOSTS = ["in-del.prod.surfshark.com", "in-mum.prod.surfshark.com", "mn-uln.prod.surfshark.com"]


@pytest.fixture
def vindex(tmp_path: Path) -> VirtualIndex:
    f = tmp_path / "bundled.json"
    f.write_text(json.dumps({"fetched": "2026-12-09T00:00:00+00:00", "virtual_hosts": VIRTUAL_HOSTS}))
    return VirtualIndex(None, bundled=f)


def make(settings: Settings, vindex: VirtualIndex):
    ops = FakeOps(settings.env_file)
    return Switcher(settings, ops, CatalogLoader(settings.servers_json, settings.home_country), virtual=vindex), ops


async def run(sw, country):
    job = await sw.start_switch(country)
    await sw.wait()
    return job


def messages(job):
    return [e.message for e in job.events]


# ---------- virtual location rules ----------

async def test_virtual_unexpected_country_passes_with_warning(settings, vindex):
    sw, ops = make(settings, vindex)
    ops.report["India"] = "Germany"
    job = await run(sw, "India")
    assert job.result == "success", job.failures
    assert job.virtual is True
    assert job.exit_country == "Germany"
    assert virtual_warning("India", "Germany") in job.warnings
    assert job.warnings[0].startswith("Virtual location: this IP is registered to India, but location databases may place it in Germany.")
    assert envfile.read_country(settings.env_file) == "India"


async def test_virtual_matching_country_no_warning(settings, vindex):
    sw, ops = make(settings, vindex)
    job = await run(sw, "India")
    assert job.result == "success" and job.warnings == []


async def test_virtual_reporting_home_country_fails(settings, vindex):
    sw, ops = make(settings, vindex)
    ops.report["India"] = "CA"
    job = await run(sw, "India")
    assert job.result == "rolled_back"
    assert any("is in Canada" in f for f in job.failures)
    assert envfile.read_country(settings.env_file) == "Singapore"


async def test_virtual_exiting_from_home_ip_fails(settings, vindex):
    sw, ops = make(settings, vindex)
    ops.ip_by_country["India"] = HOME_IP
    ops.report["India"] = "Germany"
    job = await run(sw, "India")
    assert job.result == "rolled_back"
    assert any("HOME IP" in f for f in job.failures)
    assert envfile.read_country(settings.env_file) == "Singapore"


async def test_physical_mismatch_still_fails_and_fast(settings, vindex):
    sw, ops = make(with_(settings, verify_timeout=30.0, verify_poll=0.01), vindex)
    ops.report["Japan"] = "Germany"
    t0 = time.monotonic()
    job = await run(sw, "Japan")
    assert job.result == "rolled_back"
    assert time.monotonic() - t0 < 5  # did not wait out the 30 s timeout
    assert any("3 readings in a row" in f for f in job.failures)


async def test_three_identical_mismatches_fail_fast(settings, vindex):
    sw, ops = make(with_(settings, verify_timeout=30.0, verify_poll=0.01), vindex)
    ops.report["Japan"] = "Germany"
    calls_before = ops.public_ip_calls
    job = await sw.start_switch("Japan")
    await sw.wait()
    # forward phase: exactly 3 readings, then rollback verify reads Singapore once
    assert ops.public_ip_calls - calls_before == 4
    assert job.result == "rolled_back"


async def test_changing_mismatch_resets_counter(settings, vindex):
    sw, ops = make(with_(settings, verify_timeout=0.5), vindex)
    ops.public_ip_script = [("192.0.2.91", "Germany"), ("192.0.2.91", "Germany"), ("192.0.2.91", "France"),
                            ("192.0.2.91", "Japan")]
    job = await run(sw, "Japan")
    assert job.result == "success", job.failures


async def test_remote_protocol_error_retried_not_counted(settings, vindex):
    sw, ops = make(with_(settings, verify_timeout=30.0, verify_poll=0.01), vindex)
    rpe = httpx.RemoteProtocolError("Server disconnected without sending a response.")
    ops.public_ip_script = [("192.0.2.91", "Germany"), rpe, ("192.0.2.91", "Germany"), rpe, rpe,
                            ("192.0.2.91", "Germany")]
    job = await run(sw, "Japan")
    # 3 real mismatches (errors in between not counted, not resetting) -> fail fast
    assert job.result == "rolled_back"
    assert any("3 readings in a row" in f for f in job.failures)
    msgs = messages(job)
    assert msgs.count("Gluetun API busy, retrying") == 1
    assert not any("RemoteProtocolError" in m for m in msgs)


async def test_transient_errors_then_success(settings, vindex):
    sw, ops = make(settings, vindex)
    ops.public_ip_script = [httpx.RemoteProtocolError("x"), httpx.ReadTimeout("x"), httpx.ConnectError("x")]
    job = await run(sw, "Japan")
    assert job.result == "success", job.failures
    assert messages(job).count("Gluetun API busy, retrying") == 1


async def test_transient_until_deadline_fails_with_clear_reason(settings, vindex):
    sw, ops = make(with_(settings, verify_timeout=0.3), vindex)
    ops.public_ip_script = [httpx.RemoteProtocolError("x")] * 1000
    job = await run(sw, "Japan")
    assert job.result in ("rolled_back", "rollback_failed")
    assert any("Exit IP: no answer (RemoteProtocolError)" in f for f in job.failures)


async def test_verify_deadline_recorded(settings, vindex):
    sw, ops = make(settings, vindex)
    job = await run(sw, "Japan")
    assert job.verify_started and job.verify_deadline
    assert 0 < job.verify_deadline - job.verify_started <= settings.verify_timeout + 0.5
    assert any(m.startswith("Verifying, gives up after") for m in messages(job))


# ---------- VirtualIndex ----------

def test_bundled_snapshot_marks_india_virtual():
    v = VirtualIndex(None)
    assert v.source == "bundled"
    assert v.is_virtual({"in-del.prod.surfshark.com"})
    assert not v.is_virtual({"sg-sng.prod.surfshark.com", "jp-tok.prod.surfshark.com"})
    assert len(json.loads(BUNDLED.read_text())["virtual_hosts"]) >= 40


def test_catalog_virtual_flags(settings, vindex):
    cat = CatalogLoader(settings.servers_json, settings.home_country).load()
    assert vindex.is_virtual(cat.countries["India"].hostnames)
    assert not vindex.is_virtual(cat.countries["Singapore"].hostnames)


def api_clusters(n_virtual=12, n_total=60):
    out = []
    for i in range(n_total):
        out.append({"connectionName": f"x{i}.prod.surfshark.com", "tags": ["virtual", "p2p"] if i < n_virtual else ["p2p"]})
    return out


def test_parse_api_rejects_garbage():
    assert len(parse_api(api_clusters())) == 12
    for bad in ({}, [], [{"x": 1}] * 100, api_clusters(n_virtual=2)):
        with pytest.raises(ValueError):
            parse_api(bad)


async def test_refresh_success_writes_cache(tmp_path, vindex):
    cache = tmp_path / "data" / "surfshark-virtual.json"
    v = VirtualIndex(cache, bundled=Path("/nonexistent"))
    transport = httpx.MockTransport(lambda req: httpx.Response(200, json=api_clusters()))
    async with httpx.AsyncClient(transport=transport) as h:
        assert await v.refresh(h, force=True)
    assert v.source == "api" and len(v.hosts) == 12
    assert VirtualIndex(cache).hosts == v.hosts  # reloaded from cache
    assert not v.stale()


async def test_refresh_failure_keeps_old_list(vindex):
    before = set(vindex.hosts)
    transport = httpx.MockTransport(lambda req: httpx.Response(500))
    async with httpx.AsyncClient(transport=transport) as h:
        assert not await vindex.refresh(h, force=True)
    assert vindex.hosts == before and vindex.source == "bundled"


async def test_phases_and_plain_reason(settings, vindex):
    from app.switcher import plain_reason

    sw, ops = make(settings, vindex)
    job = await run(sw, "Japan")
    phases = [e.phase for e in job.events]
    order = [p for i, p in enumerate(phases) if i == 0 or phases[i - 1] != p]
    assert order == ["preparing", "stopping", "restarting", "verifying", "ready"]
    assert job.summary()["reason"] is None

    sw, ops = make(settings, vindex)
    ops.report["New Zealand"] = "KR"
    job = await run(sw, "New Zealand")
    phases = [e.phase for e in job.events]
    order = [p for i, p in enumerate(phases) if i == 0 or phases[i - 1] != p]
    assert order == ["preparing", "stopping", "restarting", "verifying", "rolling_back", "rolled_back"]
    assert job.summary()["reason"] == "The exit IP was located in KR instead of New Zealand."

    assert plain_reason("verify: Exit IP: exit IP 192.0.2.4 is the HOME IP (leak)", "X").startswith("Traffic was leaving")
    assert plain_reason("could not determine home public IP (timeout); nothing changed", "X").endswith("nothing was changed.")
    assert "192.0.2.4" not in plain_reason("verify: something 192.0.2.4", "X")
