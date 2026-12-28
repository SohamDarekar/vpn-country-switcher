"""FastAPI app: API + static PWA. Listens on VS_HOST (default 127.0.0.1); published via a private HTTPS proxy such as tailscale serve."""

from __future__ import annotations

import asyncio
import ipaddress
import json
import logging
import os
import time
from contextlib import asynccontextmanager
from dataclasses import asdict
from pathlib import Path

import httpx
from fastapi import FastAPI, Request
from fastapi.responses import FileResponse, JSONResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles

from . import envfile
from .auth import COOKIE_NAME, RateLimiter, Sessions, verify_password
from .clients import is_blocked_answer, short_error
from .countries import canonical, iso_code
from .config import ConfigError, IPNetwork, Settings
from .ops import LiveOps
from .push import EVENTS, InvalidSubscription, PushNotifier, PushStore, clean_prefs, validate_subscription
from .servers import CatalogLoader, ServersError
from .switcher import BLOCK_CANDIDATES, Switcher, SwitchRejected
from .virtual import VirtualIndex

log = logging.getLogger("vpn-switcher")
STATIC = Path(__file__).parent / "static"

SECURITY_HEADERS = {
    "Content-Security-Policy": "default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; "
                               "connect-src 'self'; manifest-src 'self'; worker-src 'self'; frame-ancestors 'none'; "
                               "base-uri 'none'; form-action 'self'",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    "X-Frame-Options": "DENY",
}


def _parse_ip(value: str) -> ipaddress.IPv4Address | ipaddress.IPv6Address | None:
    try:
        ip = ipaddress.ip_address(value.strip())
    except ValueError:
        return None
    return getattr(ip, "ipv4_mapped", None) or ip


def peer_ip(request: Request) -> str:
    """Address of the direct TCP peer (uvicorn runs with --no-proxy-headers, so it is never rewritten)."""
    return request.client.host if request.client else "unknown"


def client_ip(request: Request, trusted: tuple[IPNetwork, ...]) -> str:
    """Client address for rate limiting and logs.

    X-Forwarded-For counts only if the direct peer is a trusted proxy. It is read from the right, skipping
    trusted proxies: entries further left were supplied by the client and can be forged.
    """
    def is_trusted(ip) -> bool:
        return ip is not None and any(ip in net for net in trusted)

    peer = peer_ip(request)
    if not is_trusted(_parse_ip(peer)):
        return peer
    client = peer
    for item in reversed(",".join(request.headers.getlist("x-forwarded-for")).split(",")):
        ip = _parse_ip(item)
        if ip is None:
            break
        client = str(ip)
        if not is_trusted(ip):
            break
    return client


def load_settings() -> Settings:
    """Settings from the environment. Exits with a clear message if anything required is missing."""
    try:
        settings = Settings.from_env()
        problems = settings.problems()
    except (ConfigError, ValueError) as exc:
        problems = [str(exc)]
    if problems:
        raise SystemExit("vpn-switcher: refusing to start, fix these environment variables (see .env.example):\n"
                         + "\n".join(f"  - {p}" for p in problems))
    return settings


def create_app(settings: Settings | None = None, ops=None, http: httpx.AsyncClient | None = None,
               push_sender=None, refresh_virtual: bool | None = None) -> FastAPI:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
    logging.getLogger("httpx").setLevel(logging.WARNING)
    logging.getLogger("httpcore").setLevel(logging.WARNING)
    settings = settings or load_settings()
    state: dict = {}
    push_kwargs = {"sender": push_sender} if push_sender else {}
    if refresh_virtual is None:
        refresh_virtual = ops is None  # real deployments refresh; tests don't touch the network
    push = PushNotifier(PushStore(settings.push_file), settings.vapid_public_key, settings.vapid_private_key,
                        settings.vapid_subject, **push_kwargs)
    state["push"] = push

    ignored_peers: set[str] = set()

    def client_of(request: Request) -> str:
        ip, peer = client_ip(request, settings.trusted_proxies), peer_ip(request)
        if ip == peer and "x-forwarded-for" in request.headers and peer not in ignored_peers and len(ignored_peers) < 100:
            parsed = _parse_ip(peer)
            if parsed is None or not any(parsed in net for net in settings.trusted_proxies):
                ignored_peers.add(peer)
                log.warning("ignoring X-Forwarded-For from untrusted peer %s (see VS_TRUSTED_PROXIES)", peer)
        return ip

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        client = http or httpx.AsyncClient(follow_redirects=False)
        state["http"] = client
        state["ops"] = ops or LiveOps(settings, client)
        virtual = VirtualIndex(settings.data_dir / "surfshark-virtual.json")
        state["virtual"] = virtual
        state["switcher"] = Switcher(settings, state["ops"], CatalogLoader(settings.servers_json, settings.home_country), push=push,
                                     virtual=virtual)

        async def refresh_virtual_forever():
            while True:
                await virtual.refresh(client)
                await asyncio.sleep(3 * 3600)

        refresher = asyncio.create_task(refresh_virtual_forever()) if refresh_virtual else None
        for p in settings.problems() + push.problems:
            log.warning("config: %s", p)
        log.info("web push %s", "enabled" if push.enabled else "disabled")
        log.info("virtual-location list: %s copy from %s, %d virtual servers",
                 virtual.source, virtual.fetched or "unknown date", len(virtual.hosts))
        yield
        if refresher:
            refresher.cancel()
        await push.drain()
        if http is None:
            await client.aclose()

    app = FastAPI(lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url=None)
    sessions = Sessions(settings.session_secret or "unset", settings.password_hash, settings.session_days)
    limiter = RateLimiter()
    status_cache: dict = {"ts": 0.0, "data": None}
    adblock_cache: dict = {"ts": 0.0, "gravity_ts": 0.0, "data": None, "gravity": None}
    version = (os.environ.get("SOURCE_COMMIT") or "dev")[:7]

    def sw() -> Switcher:
        return state["switcher"]

    @app.middleware("http")
    async def guard(request: Request, call_next):
        path = request.url.path
        if path.startswith("/api/"):
            if request.method not in ("GET", "HEAD"):
                origin = request.headers.get("origin")
                if not origin or origin.rstrip("/") not in settings.allowed_origins:
                    return JSONResponse({"error": "bad origin"}, status_code=403)
                if not request.headers.get("content-type", "").startswith("application/json"):
                    return JSONResponse({"error": "JSON required"}, status_code=415)
            if path not in ("/api/login", "/api/session") and not sessions.valid(request.cookies.get(COOKIE_NAME)):
                return JSONResponse({"error": "login required"}, status_code=401)
        response = await call_next(request)
        for k, v in SECURITY_HEADERS.items():
            response.headers.setdefault(k, v)
        if path.startswith("/api/") or path in ("/", "/sw.js", "/index.html"):
            response.headers["Cache-Control"] = "no-store"
        return response

    # ---------- auth ----------

    @app.get("/api/session")
    async def session(request: Request):
        return {"authenticated": sessions.valid(request.cookies.get(COOKIE_NAME))}

    @app.post("/api/login")
    async def login(request: Request):
        ip = client_of(request)
        if limiter.blocked(ip):
            return JSONResponse({"error": "too many attempts, try later"}, status_code=429,
                                headers={"Retry-After": str(limiter.retry_after(ip))})
        try:
            body = await request.json()
            password = body.get("password") if isinstance(body, dict) else None
        except ValueError:
            password = None
        if not isinstance(password, str) or not settings.session_secret or not verify_password(settings.password_hash, password):
            limiter.fail(ip)
            log.warning("login failed from %s (peer %s)", ip, peer_ip(request))
            await asyncio.sleep(0.5)
            return JSONResponse({"error": "wrong password"}, status_code=401)
        limiter.success(ip)
        log.info("login ok from %s (peer %s)", ip, peer_ip(request))
        resp = JSONResponse({"ok": True})
        resp.set_cookie(COOKIE_NAME, sessions.issue(), max_age=settings.session_days * 86400,
                        httponly=True, secure=settings.cookie_secure, samesite="strict", path="/")
        return resp

    @app.post("/api/logout")
    async def logout():
        resp = JSONResponse({"ok": True})
        resp.delete_cookie(COOKIE_NAME, path="/")
        return resp

    # ---------- data ----------

    @app.get("/api/countries")
    async def countries():
        try:
            cat = sw().catalog()
        except ServersError as exc:
            return JSONResponse({"error": f"server list unavailable, switching disabled: {exc}"}, status_code=503)
        names = cat.selectable()
        favs = [f for f in settings.favourites if f in names]
        v = state["virtual"]
        return {
            "favourites": favs,
            "countries": [{"name": n, "code": iso_code(n), "cities": sorted(cat.countries[n].cities),
                           "servers": cat.countries[n].servers,
                           "virtual": v.is_virtual(cat.countries[n].hostnames)} for n in names],
            "virtual_source": {"source": v.source, "fetched": v.fetched},
        }

    async def _status() -> dict:
        ops = state["ops"]
        out: dict = {"errors": {}}
        try:
            out["configured_country"] = envfile.read_country(settings.env_file)
        except (OSError, envfile.EnvFileError) as exc:
            out["configured_country"] = None
            out["errors"]["env"] = str(exc) if isinstance(exc, envfile.EnvFileError) else "gluetun.env not readable"

        async def guarded(key, coro):
            try:
                return await asyncio.wait_for(coro, 6)
            except Exception as exc:
                out["errors"][key] = short_error(exc) if not isinstance(exc, asyncio.TimeoutError) else "timeout"
                return None

        vpn, pip, cont = await asyncio.gather(
            guarded("vpn", ops.vpn_status()), guarded("exit", ops.public_ip()), guarded("containers", ops.containers()))
        out["vpn_status"] = vpn
        out["exit"] = {"ip": (pip or {}).get("public_ip"), "country": (pip or {}).get("country"),
                       "city": (pip or {}).get("city")} if pip else None
        out["containers"] = {n: (cont or {}).get(n, "missing") for n in settings.expected_containers} if cont is not None else None
        return out

    async def _adblock() -> dict:
        """Cheap ad-blocking summary for the home screen: DNS parity every 2 min, gravity every 10 min."""
        now = time.monotonic()
        ops = state["ops"]
        if adblock_cache["data"] is None or now - adblock_cache["ts"] > 120:
            try:
                sample = []
                for d in BLOCK_CANDIDATES[:6]:
                    if is_blocked_answer(await asyncio.wait_for(ops.resolve(settings.main_dns, d), 4)):
                        sample.append(d)
                    if len(sample) >= 3:
                        break
                vpn_ok = [is_blocked_answer(await asyncio.wait_for(ops.resolve(settings.exit_dns, d), 4)) for d in sample]
                adblock_cache["data"] = {"tested": len(sample), "blocked_on_both": sum(vpn_ok),
                                         "parity": bool(sample) and all(vpn_ok)}
            except Exception as exc:
                adblock_cache["data"] = {"tested": 0, "blocked_on_both": 0, "parity": None, "error": short_error(exc)}
            adblock_cache["ts"] = now
        if adblock_cache["gravity"] is None or now - adblock_cache["gravity_ts"] > 600:
            try:
                main_g, vpn_g = await asyncio.wait_for(ops.gravity(), 15)
                adblock_cache["gravity"] = {"main": main_g, "vpn": vpn_g}
            except Exception:
                adblock_cache["gravity"] = adblock_cache["gravity"] or None
            adblock_cache["gravity_ts"] = now
        return {**adblock_cache["data"], "gravity": adblock_cache["gravity"]}

    def _recent(s: Switcher, current: str | None) -> list[str]:
        out: list[str] = []
        for h in s.history(50):
            c = h.get("to_country")
            if h.get("result") == "success" and h.get("kind") == "switch" and c and c != current and c not in out:
                out.append(c)
            if len(out) >= 3:
                break
        return out

    @app.get("/api/status")
    async def status():
        now = time.monotonic()
        s = sw()
        if not s.busy and status_cache["data"] and now - status_cache["ts"] < 4:
            data = dict(status_cache["data"])
        else:
            data = await _status()
            status_cache.update(ts=now, data=data)
        hist = s.history(1)
        try:
            data["configured_virtual"] = s.is_virtual(s.catalog(), data.get("configured_country") or "")
        except ServersError:
            data["configured_virtual"] = None
        if not s.busy:
            data["adblock"] = await _adblock()
        data["configured_code"] = iso_code(data.get("configured_country"))
        exit_c = (data.get("exit") or {}).get("country")
        conf = data.get("configured_country")
        data["exit_matches"] = (canonical(exit_c) == canonical(conf)) if exit_c and conf else None
        data.update(
            recent=_recent(s, data.get("configured_country")),
            version=version,
            virtual_list={"source": state["virtual"].source, "fetched": state["virtual"].fetched},
            busy=s.busy,
            job=s.job.summary() if s.job else None,
            last=hist[0] if hist else None,
            interrupted=s.interrupted,
            config_problems=settings.problems(),
            force_fail=settings.force_fail,
        )
        return data

    @app.get("/api/history")
    async def history():
        return {"history": sw().history(20)}

    # ---------- actions ----------

    @app.post("/api/switch")
    async def switch(request: Request):
        try:
            body = await request.json()
        except ValueError:
            return JSONResponse({"error": "bad JSON"}, status_code=400)
        country = body.get("country") if isinstance(body, dict) else None
        try:
            job = await sw().start_switch(country)
        except SwitchRejected as exc:
            return JSONResponse({"error": str(exc)}, status_code=exc.status)
        log.info("switch %s: %s -> %s from %s", job.id, job.from_country, job.to_country, client_of(request))
        return JSONResponse({"job": job.summary()}, status_code=202)

    @app.post("/api/restore-last")
    async def restore_last(request: Request):
        try:
            job = await sw().start_restore_last()
        except SwitchRejected as exc:
            return JSONResponse({"error": str(exc)}, status_code=exc.status)
        log.info("restore %s -> %s from %s", job.id, job.to_country, client_of(request))
        return JSONResponse({"job": job.summary()}, status_code=202)

    @app.post("/api/interrupted/dismiss")
    async def dismiss():
        sw().dismiss_interrupted()
        return {"ok": True}

    @app.get("/api/job")
    async def job(since: int = 0):
        j = sw().job
        if not j:
            return {"job": None, "events": []}
        return {"job": j.summary(), "events": [asdict(e) for e in j.events[since:]], "next": len(j.events)}

    @app.get("/api/events")
    async def events(request: Request):
        s = sw()

        async def stream():
            q = s.subscribe()
            try:
                j = s.job
                if j:
                    for e in list(j.events):
                        yield f"event: step\ndata: {json.dumps(asdict(e))}\n\n"
                    if not s.busy:
                        yield f"event: done\ndata: {json.dumps(j.summary())}\n\n"
                        return
                while True:
                    if await request.is_disconnected():
                        return
                    try:
                        kind, payload = await asyncio.wait_for(q.get(), 15)
                    except asyncio.TimeoutError:
                        yield ": keepalive\n\n"
                        continue
                    if kind == "event":
                        yield f"event: step\ndata: {json.dumps(asdict(payload))}\n\n"
                    else:
                        yield f"event: done\ndata: {json.dumps(payload)}\n\n"
                        return
            finally:
                s.unsubscribe(q)

        return StreamingResponse(stream(), media_type="text/event-stream",
                                 headers={"Cache-Control": "no-store", "X-Accel-Buffering": "no"})

    # ---------- web push ----------

    @app.get("/api/push/config")
    async def push_config():
        return {"enabled": push.enabled, "public_key": push.public_key if push.enabled else None,
                "events": list(EVENTS), "problems": push.problems}

    async def _body(request: Request) -> dict:
        try:
            body = await request.json()
        except ValueError:
            return {}
        return body if isinstance(body, dict) else {}

    @app.post("/api/push/subscribe")
    async def push_subscribe(request: Request):
        if not push.enabled:
            return JSONResponse({"error": "notifications are disabled on the server"}, status_code=409)
        body = await _body(request)
        try:
            sub = validate_subscription(body.get("subscription"))
        except InvalidSubscription as exc:
            return JSONResponse({"error": str(exc)}, status_code=400)
        label = request.headers.get("user-agent", "")
        entry = push.store.upsert(sub, body.get("prefs") or {}, label)
        log.info("push subscription added from %s", client_of(request))
        return {"ok": True, "prefs": entry["prefs"]}

    @app.post("/api/push/status")
    async def push_status(request: Request):
        endpoint = (await _body(request)).get("endpoint")
        sub = push.store.get(endpoint) if isinstance(endpoint, str) else None
        return {"subscribed": bool(sub), "prefs": sub["prefs"] if sub else clean_prefs(None)}

    @app.post("/api/push/prefs")
    async def push_prefs(request: Request):
        body = await _body(request)
        endpoint = body.get("endpoint")
        entry = push.store.set_prefs(endpoint, body.get("prefs") or {}) if isinstance(endpoint, str) else None
        if not entry:
            return JSONResponse({"error": "this device is not subscribed"}, status_code=404)
        return {"ok": True, "prefs": entry["prefs"]}

    @app.post("/api/push/unsubscribe")
    async def push_unsubscribe(request: Request):
        endpoint = (await _body(request)).get("endpoint")
        removed = push.store.remove(endpoint) if isinstance(endpoint, str) else False
        return {"ok": True, "removed": removed}

    @app.post("/api/push/test")
    async def push_test(request: Request):
        if not push.enabled:
            return JSONResponse({"error": "notifications are disabled on the server"}, status_code=409)
        endpoint = (await _body(request)).get("endpoint")
        if not isinstance(endpoint, str):
            return JSONResponse({"error": "endpoint required"}, status_code=400)
        ok, detail = await push.send_test(endpoint)
        return JSONResponse({"ok": ok, "detail": detail}, status_code=200 if ok else 502)

    @app.get("/healthz")
    async def healthz():
        return {"ok": True}

    # ---------- static ----------

    @app.get("/")
    async def index():
        return FileResponse(STATIC / "index.html")

    # Client-side routes of the single-page app.
    @app.get("/locations")
    @app.get("/activity")
    @app.get("/settings")
    @app.get("/switch")
    async def spa_route():
        return FileResponse(STATIC / "index.html", headers={"Cache-Control": "no-store"})

    @app.get("/sw.js")
    async def service_worker():
        return FileResponse(STATIC / "sw.js", media_type="application/javascript",
                            headers={"Service-Worker-Allowed": "/"})

    @app.get("/manifest.webmanifest")
    async def manifest():
        return FileResponse(STATIC / "manifest.webmanifest", media_type="application/manifest+json")

    app.mount("/static", StaticFiles(directory=STATIC), name="static")

    @app.exception_handler(404)
    async def not_found(request: Request, exc):
        return JSONResponse({"error": "not found"}, status_code=404)

    return app

