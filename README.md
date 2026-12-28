# VPN Switcher

[![CI](https://github.com/SohamDarekar/vpn-country-switcher/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/SohamDarekar/vpn-country-switcher/actions/workflows/ci.yml)

A small self-hosted web app (PWA) that changes the exit country of a [Gluetun](https://github.com/qdm12/gluetun)
VPN stack managed by [Coolify](https://coolify.io). It backs up the configuration, switches, verifies the
result, and rolls back by itself if anything is wrong.

| Home | Switching | Rolled back |
|---|---|---|
| ![Home screen](docs/screenshots/iphone-light-home.png) | ![Checks in progress](docs/screenshots/iphone-light-progress.png) | ![Rolled back](docs/screenshots/iphone-light-rolled-back.png) |

<details>
<summary>More screenshots</summary>

| Search | Virtual location | Dark theme |
|---|---|---|
| ![Search](docs/screenshots/iphone-light-search.png) | ![Confirming a virtual location](docs/screenshots/iphone-light-confirm-virtual.png) | ![Home screen, dark](docs/screenshots/iphone-dark-home.png) |

![Home screen on a laptop](docs/screenshots/laptop-light-home.png)

![Activity on a laptop](docs/screenshots/laptop-light-activity.png)

</details>

The screenshots use a simulated stack and fake addresses.

## What it does

- Lists the Surfshark WireGuard countries from Gluetun's own `servers.json`, with search and favourites.
- Shows live progress, a history of switches, and the health of the stack.
- Detects leaks: an exit in your home country, or on your home IP, always fails.
- Marks [virtual locations](#virtual-locations).
- Optionally sends Web Push notifications, and ntfy messages when a switch fails.

It is built for this kind of stack: Gluetun with Surfshark over WireGuard, a Pi-hole v6 inside the VPN, a second
"main" Pi-hole outside it, qBittorrent, and a Tailscale exit node.

## How a switch works

```mermaid
flowchart TD
    A[Choose a country] --> B{Preflight: home IP known,<br/>Coolify API works?}
    B -- no --> X[Stop, nothing changed]
    B -- yes --> C[Back up gluetun.env]
    C --> D[Switch: change SERVER_COUNTRIES,<br/>restart the stack through Coolify]
    D --> E{Verify}
    E -- all checks pass --> F[Done]
    E -- a check fails --> G[Roll back: restore the backup, restart]
    G --> H{Verify the old country}
    H -- pass --> I[Rolled back]
    H -- fail --> J[Rollback failed:<br/>manual recovery needed]
```

Only the `SERVER_COUNTRIES` line is changed, with an atomic replace. The newest 10 backups are kept.

A switch succeeds only if all of these pass within 4 minutes:

- every container in `VS_EXPECTED_CONTAINERS` is `running:healthy`
- Gluetun reports the VPN as running
- the exit IP is in the chosen country, not in your home country, and not your home IP
- DNS works through the exit node
- domains blocked by the main Pi-hole are also blocked by the one inside the VPN
- the qBittorrent web UI answers

A difference in the size of the two Pi-hole block lists is only a warning.

### Virtual locations

Some Surfshark countries are virtual: the IP is registered to that country, but the server is somewhere else, and
location databases disagree about it. The app reads Surfshark's public server list to recognise them (a snapshot
is bundled as a fallback). For these, a different reported country gives a warning instead of a failure.

## Setup

You need a Linux server with Docker, Coolify, and a working VPN stack as described above, deployed as a Coolify
service. Gluetun's service must be named `gluetun`, and its `gluetun.env` must already have exactly one
`SERVER_COUNTRIES=` line.

1. **Gluetun:** add a role to `auth/config.toml` that allows only the two routes the app reads:

   ```toml
   [[roles]]
   name = "vpn-switcher"
   routes = ["GET /v1/publicip/ip", "GET /v1/vpn/status"]
   auth = "apikey"
   apikey = "replace-me"
   ```

2. **Coolify:** create an API token with only the `read` and `deploy` abilities.
3. **Host folders:** create an empty data folder (mode 0700). It, `gluetun.env` and the folder containing
   `gluetun.env` must be writable by UID 1000. For another UID, change it in `Dockerfile` and `docker-compose.yml`.
4. **Secrets:** generate a password hash and a session secret:

   ```sh
   python -m venv .venv && .venv/bin/pip install -r requirements.txt
   .venv/bin/python -m app.hashpw
   openssl rand -hex 32
   ```

5. **Variables:** set everything marked "Required" in [`.env.example`](.env.example). The app does not start while
   one is missing, and its log names each one.
6. **Deploy:** add this repository in Coolify as an application with the Docker Compose build pack. Without
   Coolify's UI: `cp .env.example .env`, edit it, then `docker compose up -d --build`.
7. **HTTPS:** the login cookie needs HTTPS. The app listens on `127.0.0.1:3142`, so put a private HTTPS proxy in
   front, for example `tailscale serve --bg --https=3142 http://127.0.0.1:3142`. `VS_ALLOWED_ORIGINS` must be
   exactly the address you open.

### Behind a reverse proxy

`X-Forwarded-For` is used for login rate limits and logs. It is believed only when the direct peer is in
`VS_TRUSTED_PROXIES` (IPs or CIDR ranges, default loopback). If your proxy runs in a container, set this to the
proxy's address, and `VS_HOST` to an address the proxy can reach. Trust as little as possible: every trusted
peer can forge client addresses.

Every login logs both addresses: `login ok from 192.0.2.50 (peer 192.0.2.10)`. If the header is ignored, the log
says `ignoring X-Forwarded-For from untrusted peer ...`.

### Notifications (optional)

Run `.venv/bin/python -m app.vapidgen mailto:you@example.com` and set the three `VS_VAPID_*` values it prints.
Then turn notifications on in the app's settings, on each device. On iOS, first add the app to the Home Screen.
For ntfy, set `VS_NTFY_URL` and `VS_NTFY_TOPIC`.

## Security model

**Never expose this app to the internet.** It controls your VPN and holds credentials for Coolify, Gluetun and
Pi-hole. Keep it on a private network such as a tailnet. The login is a second layer, not a replacement for that.

- **Login:** one password, stored as an argon2 hash. The signed session cookie is HttpOnly, Secure and
  SameSite=Strict. After 5 failed logins per client, or 20 in total, within 15 minutes, further attempts are blocked.
- **Requests:** actions need JSON and an allowed `Origin`. The app sends a strict Content Security Policy.
- **Limited API permissions:** the Gluetun key can read two routes. The Coolify token needs only `read` and
  `deploy`. Coolify tokens cover a whole team, though, so a leaked one could still redeploy that team's other
  resources.
- **Container:** no Docker socket, non-root, read-only root filesystem, all capabilities dropped. It uses host
  networking to reach services on loopback.
- **Files:** the app can write to the folder that contains `gluetun.env`, which holds your WireGuard key. It
  never logs the key, but **backups are full copies of that file**, so protect the data folder too.

## Limitations

- Works only with Coolify, Surfshark over WireGuard, and the stack described above. The Pi-hole, exit node and
  qBittorrent checks cannot be turned off.
- Every switch restarts the whole stack, so its connections drop for a short time, usually under a minute.
- Chooses countries, not cities or single servers.
- One password, no user accounts.
- Exit countries come from IP location databases, which can be wrong.
- If the app stops during a switch, it does not continue by itself. It offers "Restore last backup" next time.

## Manual recovery

If a rollback fails or the app is broken:

1. Copy the newest `backups/gluetun.env.<timestamp>` from the data folder over `gluetun.env`, or correct its
   `SERVER_COUNTRIES="..."` line by hand.
2. Restart the VPN service in Coolify.
3. Check that Gluetun's log shows a public IP in the expected country.

## Development

```sh
.venv/bin/pip install -r requirements-dev.txt
.venv/bin/python -m pytest -q          # everything external is mocked
.venv/bin/python tools/dev_server.py   # UI with a simulated stack: http://127.0.0.1:8765, password: devpassword
cd web && npm ci && npm run build      # rebuild the UI into app/static
cd web && npm run shots                # retake docs/screenshots (needs a fresh dev server and Playwright's Chromium)
docker build --target test .           # tests on the production Python version
```

## Licence

[MIT](LICENSE). Bundled fonts, icons, flags and libraries keep their own licences, see
[THIRD_PARTY_NOTICES.txt](THIRD_PARTY_NOTICES.txt). This project is not affiliated with Surfshark, Gluetun,
Coolify, Pi-hole or Tailscale.
