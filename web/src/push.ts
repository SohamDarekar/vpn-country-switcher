// Web Push client: subscribe this device, per-event prefs, test.
import { api } from "./api";

export type PushPrefs = Record<string, boolean>;
export interface PushState {
  kind: "loading" | "server-off" | "needs-install" | "unsupported" | "blocked" | "off" | "on";
  prefs: PushPrefs;
  error?: string;
}

let publicKey: string | null = null;

export const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
export const isStandalone = () =>
  window.matchMedia("(display-mode: standalone)").matches || (navigator as any).standalone === true;

function b64urlToBytes(s: string) {
  const pad = "=".repeat((4 - (s.length % 4)) % 4);
  const raw = atob((s + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

async function currentSub(): Promise<PushSubscription | null> {
  const reg = await navigator.serviceWorker.ready;
  return reg.pushManager.getSubscription();
}

export async function pushState(): Promise<PushState> {
  const defaults = { stopping: true, restarting: true, ready: true, failed: true, rollback_failed: true };
  const cfg = await api<{ enabled: boolean; public_key: string | null }>("/api/push/config");
  if (!cfg.enabled) return { kind: "server-off", prefs: defaults };
  publicKey = cfg.public_key;
  const supported = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  if (!supported) return { kind: isIOS() && !isStandalone() ? "needs-install" : "unsupported", prefs: defaults };
  if (Notification.permission === "denied") return { kind: "blocked", prefs: defaults };
  const sub = await currentSub();
  if (!sub) return { kind: "off", prefs: defaults };
  const st = await api<{ subscribed: boolean; prefs: PushPrefs }>("/api/push/status", { endpoint: sub.endpoint });
  if (st.subscribed) return { kind: "on", prefs: st.prefs };
  // The browser has a subscription the server forgot (expired or removed): register it again.
  const again = await api<{ prefs: PushPrefs }>("/api/push/subscribe", { subscription: sub.toJSON(), prefs: st.prefs });
  return { kind: "on", prefs: again.prefs };
}

export async function enablePush(): Promise<PushPrefs> {
  const perm = await Notification.requestPermission(); // must run inside the tap on iOS
  if (perm !== "granted") throw new Error("Permission was not granted.");
  const reg = await navigator.serviceWorker.ready;
  const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64urlToBytes(publicKey!) });
  const prefs = { stopping: true, restarting: true, ready: true, failed: true, rollback_failed: true };
  return (await api<{ prefs: PushPrefs }>("/api/push/subscribe", { subscription: sub.toJSON(), prefs })).prefs;
}

export async function savePrefs(prefs: PushPrefs) {
  const sub = await currentSub();
  if (!sub) throw new Error("This device is not subscribed.");
  return (await api<{ prefs: PushPrefs }>("/api/push/prefs", { endpoint: sub.endpoint, prefs })).prefs;
}

export async function testPush(): Promise<string> {
  const sub = await currentSub();
  if (!sub) throw new Error("This device is not subscribed.");
  await api("/api/push/test", { endpoint: sub.endpoint });
  return "Test sent. It should arrive in a few seconds.";
}

export async function disablePush() {
  const sub = await currentSub();
  if (!sub) return;
  await api("/api/push/unsubscribe", { endpoint: sub.endpoint }).catch(() => undefined);
  await sub.unsubscribe().catch(() => undefined);
}
