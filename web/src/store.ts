// App state as Preact signals. Live switch progress via SSE with a polling fallback.
import { signal, computed } from "@preact/signals";
import { api, ApiError, type Countries, type Job, type Status, type SwitchEvent } from "./api";

export const authed = signal<boolean | null>(null);
export const status = signal<Status | null>(null);
export const statusError = signal<string | null>(null);
export const countries = signal<Countries | null>(null);
export const countriesError = signal<string | null>(null);
export const history = signal<Job[]>([]);
export const job = signal<Job | null>(null);
export const events = signal<SwitchEvent[]>([]);
export const refreshing = signal(false);
/** Set when the user (or a notification tap) opened a specific finished switch. */
export const viewingJob = signal<string | null>(null);

export const busy = computed(() => !!status.value?.busy || (!!job.value && job.value.result === "running"));

function handleAuth(e: unknown) {
  if (e instanceof ApiError && e.status === 401) authed.value = false;
}

export async function checkSession() {
  try {
    const r = await api<{ authenticated: boolean }>("/api/session");
    authed.value = r.authenticated;
  } catch {
    authed.value = false;
  }
}

export async function login(password: string) {
  await api("/api/login", { password });
  authed.value = true;
}

export async function logout() {
  await api("/api/logout", {}).catch(() => undefined);
  authed.value = false;
  status.value = null;
}

export async function loadStatus() {
  refreshing.value = true;
  try {
    const s = await api<Status>("/api/status");
    status.value = s;
    statusError.value = null;
    if (s.job && (!job.value || job.value.id !== s.job.id || s.job.result !== "running")) {
      if (!job.value || job.value.id !== s.job.id) events.value = [];
      job.value = s.job;
    }
    if (s.busy) follow();
  } catch (e) {
    handleAuth(e);
    statusError.value = e instanceof Error ? e.message : "Status unavailable";
  } finally {
    refreshing.value = false;
  }
}

export async function loadCountries() {
  try {
    countries.value = await api<Countries>("/api/countries");
    countriesError.value = null;
  } catch (e) {
    handleAuth(e);
    countriesError.value = e instanceof Error ? e.message : "Locations unavailable";
  }
}

export async function loadHistory() {
  try {
    history.value = (await api<{ history: Job[] }>("/api/history")).history;
  } catch (e) {
    handleAuth(e);
  }
}

export async function startSwitch(country: string) {
  const r = await api<{ job: Job }>("/api/switch", { country });
  job.value = r.job;
  events.value = [];
  viewingJob.value = null;
  follow();
}

export async function restoreLast() {
  const r = await api<{ job: Job }>("/api/restore-last", {});
  job.value = r.job;
  events.value = [];
  follow();
}

export async function dismissInterrupted() {
  await api("/api/interrupted/dismiss", {});
  await loadStatus();
}

// ---------- live progress ----------
let source: EventSource | null = null;
let pollTimer: number | null = null;

function onDone(summary: Job) {
  job.value = summary;
  stopFollow();
  loadStatus();
  loadHistory();
}

export function follow() {
  if (source || pollTimer) return;
  if ("EventSource" in window) {
    const es = new EventSource("/api/events");
    source = es;
    const seen = new Set<string>();
    es.addEventListener("step", (m) => {
      const ev = JSON.parse((m as MessageEvent).data) as SwitchEvent;
      const key = `${ev.ts}|${ev.message}`;
      if (seen.has(key)) return;
      seen.add(key);
      events.value = [...events.value, ev];
      if (job.value && ev.phase) job.value = { ...job.value, phase: ev.phase as Job["phase"] };
      if (ev.deadline && job.value) job.value = { ...job.value, verify_deadline: ev.deadline };
    });
    es.addEventListener("done", (m) => onDone(JSON.parse((m as MessageEvent).data) as Job));
    es.onerror = () => {
      es.close();
      source = null;
      poll();
    };
  } else {
    poll();
  }
}

function poll() {
  let since = events.value.length;
  const tick = async () => {
    try {
      const r = await api<{ job: Job | null; events: SwitchEvent[]; next: number }>(`/api/job?since=${since}`);
      if (r.job) {
        if (r.events.length) events.value = [...events.value, ...r.events];
        since = r.next;
        job.value = r.job;
        if (r.job.result !== "running") {
          onDone(r.job);
          return;
        }
      }
    } catch (e) {
      handleAuth(e);
    }
    pollTimer = window.setTimeout(tick, 1500);
  };
  pollTimer = window.setTimeout(tick, 0);
}

function stopFollow() {
  source?.close();
  source = null;
  if (pollTimer) window.clearTimeout(pollTimer);
  pollTimer = null;
}

// Refresh when the app comes back to the foreground (iOS suspends PWAs in the background).
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && authed.value) {
    loadStatus();
    if (busy.value) {
      stopFollow();
      follow();
    }
  }
});
