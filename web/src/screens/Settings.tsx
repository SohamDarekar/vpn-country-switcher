import { useEffect, useState } from "preact/hooks";
import { Icon } from "../icons";
import { countries, logout, status } from "../store";
import { disablePush, enablePush, isIOS, pushState, savePrefs, testPush, type PushState } from "../push";

const EVENTS: { key: string; label: string; sub: string }[] = [
  { key: "stopping", label: "Switch started", sub: "“Switching to Japan”" },
  { key: "restarting", label: "Restarting", sub: "“Restarting VPN stack”" },
  { key: "ready", label: "Ready", sub: "“Ready: Japan”, with the exit IP" },
  { key: "failed", label: "Switch failed", sub: "“Switch failed, rolled back to Singapore”" },
  { key: "rollback_failed", label: "Rollback failed", sub: "The VPN may be down. Keep this on." },
];

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <span class="switch">
      <input type="checkbox" role="switch" aria-label={label} checked={checked}
        onChange={(e) => onChange((e.target as HTMLInputElement).checked)} />
      <span />
    </span>
  );
}

function Notifications() {
  const [st, setSt] = useState<PushState>({ kind: "loading", prefs: {} });
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [working, setWorking] = useState(false);

  const refresh = () => pushState().then(setSt).catch((e) => setSt({ kind: "unsupported", prefs: {}, error: e.message }));
  useEffect(() => { refresh(); }, []);

  async function run(fn: () => Promise<unknown>) {
    setWorking(true);
    setErr(null);
    setMsg(null);
    try { await fn(); } catch (e) { setErr(e instanceof Error ? e.message : String(e)); }
    setWorking(false);
  }

  const statusLine: Record<PushState["kind"], string> = {
    loading: "Checking…",
    "server-off": "Notifications are turned off on the server (VAPID keys not set).",
    "needs-install": "On iPhone, notifications only work from the Home Screen app.",
    unsupported: "This browser can't receive push notifications.",
    blocked: "Notifications are blocked for this app. Allow them in iOS Settings > Notifications > VPN Switcher, then come back.",
    off: "Off on this device.",
    on: "On for this device.",
  };

  return (
    <>
      <h2 class="section-label">Notifications</h2>
      <div class="group">
        <div class="row">
          <Icon name={st.kind === "on" ? "bell" : "bell-off"} />
          <div class="row-main">
            <div class="row-title">This device</div>
            <div class="row-sub">{statusLine[st.kind]}</div>
          </div>
          {st.kind === "on" && <span class="pill ok"><Icon name="check" />On</span>}
        </div>
        {st.kind === "on" && EVENTS.map((e) => (
          <label class="row">
            <div class="row-main"><div class="row-title">{e.label}</div><div class="row-sub">{e.sub}</div></div>
            <Toggle label={e.label} checked={st.prefs[e.key] !== false} onChange={(v) => run(async () => {
              const prefs = await savePrefs({ ...st.prefs, [e.key]: v });
              setSt({ ...st, prefs });
            })} />
          </label>
        ))}
      </div>

      {st.kind === "needs-install" && (
        <ol class="card install">
          <li>Tap the <strong>Share</strong> button in Safari.</li>
          <li>Choose <strong>Add to Home Screen</strong>, then <strong>Add</strong>.</li>
          <li>Open <strong>VPN Switcher</strong> from the Home Screen and come back here.</li>
        </ol>
      )}

      <div class="button-row">
        {st.kind === "off" && <button class="btn btn-primary" disabled={working} onClick={() => run(async () => { const prefs = await enablePush(); setSt({ kind: "on", prefs }); setMsg("Notifications are on. Send a test to check."); })}><Icon name="bell" />Turn on notifications</button>}
        {st.kind === "on" && <button class="btn btn-secondary" disabled={working} onClick={() => run(async () => setMsg(await testPush()))}>Send a test</button>}
        {st.kind === "on" && <button class="btn btn-plain" disabled={working} onClick={() => run(async () => { await disablePush(); await refresh(); })}>Turn off on this device</button>}
      </div>
      {msg && <p class="banner info" role="status"><Icon name="info" />{msg}</p>}
      {err && <p class="banner err" role="alert"><Icon name="octagon-alert" />{err}</p>}
      <p class="small muted">
        {isIOS() ? "Needs iOS 16.4 or later. " : ""}If this device uses the exit node, notifications sent while the stack restarts (mainly “Restarting”) can arrive late, because its internet goes through the VPN that is restarting. On iPhone each stage may show as its own notification.
      </p>
    </>
  );
}

export function Settings() {
  const s = status.value;
  const vs = countries.value?.virtual_source;
  return (
    <section class="screen" aria-labelledby="set-title">
      <div class="screen-head"><h1 class="screen-title" id="set-title">Settings</h1></div>
      <Notifications />

      <h2 class="section-label">About</h2>
      <div class="group">
        <div class="row"><div class="row-main"><div class="row-title">Version</div></div><div class="row-end mono">{s?.version ?? "…"}</div></div>
        <div class="row"><div class="row-main"><div class="row-title">Locations</div><div class="row-sub">Surfshark WireGuard servers</div></div><div class="row-end">{countries.value?.countries.length ?? "…"}</div></div>
        <div class="row"><div class="row-main"><div class="row-title">Virtual-location list</div><div class="row-sub">{vs ? `${vs.source === "bundled" ? "Built-in copy" : "Updated from Surfshark"}${vs.fetched ? `, ${new Date(vs.fetched).toLocaleDateString()}` : ""}` : "…"}</div></div></div>
      </div>

      <h2 class="section-label">Account</h2>
      <div class="group">
        <button class="row" onClick={() => logout()}>
          <Icon name="log-out" />
          <div class="row-main"><div class="row-title">Sign out on this device</div></div>
        </button>
      </div>
    </section>
  );
}
