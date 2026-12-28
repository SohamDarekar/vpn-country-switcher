"""Local prototype server with a fake VPN stack. Nothing real is touched.

    .venv/bin/python tools/dev_server.py            # http://127.0.0.1:8765, password: devpassword

Serves the built UI from app/static (run `npm run build` in web/ first), or use the Vite dev
server (`npm run dev` in web/, http://127.0.0.1:5173) which proxies /api here.

Dev-only scenario endpoint (never in production): POST /api/dev/scenario {"name": ...}
  idle | slow | success | virtual | fail | rollback_failed
"""

from __future__ import annotations

import asyncio
import hashlib
import json
import os
import shutil
import sys
import tempfile
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

import uvicorn  # noqa: E402
from fastapi import Request  # noqa: E402

from app import envfile  # noqa: E402
from app.auth import hash_password  # noqa: E402
from app.config import Settings  # noqa: E402
from app.main import create_app  # noqa: E402
from app.vapidgen import b64url  # noqa: E402
from tests.conftest import EXPECTED_CONTAINERS, HOME_COUNTRY  # noqa: E402
from tests.test_switcher import FakeOps  # noqa: E402

SCENARIOS = ("idle", "slow", "success", "virtual", "fail", "rollback_failed")


def fake_ip(country: str) -> str:
    h = hashlib.sha256(country.encode()).digest()
    return f"192.0.2.{h[3] % 250 + 2}"


class ScenarioOps(FakeOps):
    def __init__(self, env_file: Path):
        super().__init__(env_file)
        self.scenario = "idle"
        self.gravity_vals = (472272, 472272)
        self.speed = 1.0

    def set(self, name: str) -> None:
        self.scenario = name
        self.restarts = 0
        self.report.clear()
        self.unhealthy = set()
        self.speed = 3.0 if name == "slow" else 1.0

    async def _pause(self, s: float) -> None:
        await asyncio.sleep(s * self.speed)

    async def stack_down(self):
        await self._pause(0.8)
        return await super().stack_down()

    async def stack_up(self):
        await self._pause(2.0)
        return True

    async def containers(self):
        await self._pause(0.4)
        st = await super().containers()
        if self.scenario == "rollback_failed" and self.restarts > 0:
            st["exit-node"] = "exited:unhealthy"
        return st

    async def public_ip(self):
        await self._pause(0.5)
        configured = envfile.read_country(self.env_file)
        country = configured
        if self.scenario in ("virtual", "slow") and configured == "India":
            country = "Germany"
        if self.scenario == "fail" and self.restarts == 1:
            country = "South Korea"
        return {"public_ip": fake_ip(configured), "country": country, "city": ""}


def seed_history(data: Path) -> None:
    now = time.time()
    entries = [
        ("Singapore", "New Zealand", "success", [], 3 * 86400, 24),
        ("New Zealand", "Singapore", "success", [], 3 * 86400 - 3600, 22),
        ("Singapore", "Japan", "rolled_back", ["verify: Exit IP: exit IP 192.0.2.4 reported in 'South Korea', expected Japan (3 readings in a row)"], 86400, 41),
        ("Singapore", "India", "success", ["Virtual location: this IP is registered to India, but location databases may place it in Germany. Most sites should see India; some may see Germany."], 7200, 27),
        ("India", "Singapore", "success", [], 3600, 21),
    ]
    data.mkdir(parents=True, exist_ok=True)
    with (data / "history.jsonl").open("w") as fh:
        for i, (a, b, res, msgs, ago, dur) in enumerate(entries):
            started = now - ago
            failures = msgs if res != "success" else []
            warnings = msgs if res == "success" else []
            fh.write(json.dumps({
                "id": f"seed{i}", "kind": "switch", "from_country": a, "to_country": b, "started": started,
                "finished": started + dur, "result": res, "backup": None, "failures": failures, "warnings": warnings,
                "exit_ip": fake_ip(b if res == "success" else a),
                "exit_country": "Germany" if b == "India" else (b if res == "success" else a),
                "virtual": b == "India", "verify_started": None, "verify_deadline": None, "phase": res,
            }) + "\n")


def main() -> None:
    tmp = Path(tempfile.mkdtemp(prefix="vpn-switcher-dev-"))
    (tmp / "env").mkdir()
    env = tmp / "env" / "gluetun.env"
    shutil.copyfile(ROOT / "tests/fixtures/gluetun.env", env)
    env.chmod(0o600)
    seed_history(tmp / "data")
    servers = Path(os.environ.get("DEV_SERVERS", ROOT / "tests/fixtures/servers.json"))

    from cryptography.hazmat.primitives import serialization
    from cryptography.hazmat.primitives.asymmetric import ec
    key = ec.generate_private_key(ec.SECP256R1())  # throwaway, in memory only

    origins = ["http://127.0.0.1:8765", "http://localhost:8765", "http://127.0.0.1:5173", "http://localhost:5173"]
    origins += [o.strip() for o in os.environ.get("DEV_ORIGINS", "").split(",") if o.strip()]
    s = Settings(
        env_file=env, servers_json=servers, data_dir=tmp / "data",
        coolify_token="dev", gluetun_api_key="dev", pihole_main_password="dev", pihole_vpn_password="dev",
        service_uuid="dev", gluetun_url="http://dev.invalid", pihole_main_url="http://dev.invalid",
        pihole_vpn_url="http://dev.invalid", qbittorrent_url="http://dev.invalid", exit_dns="192.0.2.53",
        home_country=HOME_COUNTRY, expected_containers=EXPECTED_CONTAINERS,
        password_hash=hash_password("devpassword"), session_secret="d" * 40, cookie_secure=False,
        allowed_origins=tuple(origins),
        stop_wait=20, stop_poll=0.5, verify_timeout=60, verify_poll=1.0, gravity_grace=3, final_settle=2,
        vapid_public_key=b64url(key.public_key().public_bytes(serialization.Encoding.X962,
                                                              serialization.PublicFormat.UncompressedPoint)),
        vapid_private_key=b64url(key.private_numbers().private_value.to_bytes(32, "big")),
        vapid_subject="mailto:dev@example.com",
    )
    ops = ScenarioOps(env)
    app = create_app(s, ops=ops, refresh_virtual=False)

    @app.get("/api/dev/scenario")
    async def get_scenario():
        return {"scenario": ops.scenario, "scenarios": list(SCENARIOS),
                "configured": envfile.read_country(env)}

    @app.post("/api/dev/scenario")
    async def set_scenario(request: Request):
        body = await request.json()
        name = body.get("name")
        if name not in SCENARIOS:
            return {"error": "unknown scenario"}
        ops.set(name)
        return {"scenario": name}

    # Dev routes must come before the static mount / 404 handler: move them to the front.
    app.router.routes.sort(key=lambda r: 0 if getattr(r, "path", "").startswith("/api/dev") else 1)

    print(f"dev data in {tmp}")
    uvicorn.run(app, host="127.0.0.1", port=int(os.environ.get("DEV_PORT", "8765")))


if __name__ == "__main__":
    main()
