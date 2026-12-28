// Thin typed client for the FastAPI backend. Same-origin, JSON, cookie session.

export type Phase =
  | "preparing" | "stopping" | "restarting" | "verifying" | "ready"
  | "rolling_back" | "rolled_back" | "rollback_failed" | "aborted";

export type Result = "running" | "success" | "rolled_back" | "rollback_failed" | "aborted";

export interface SwitchEvent {
  ts: number;
  stage: string;
  status: "running" | "ok" | "fail" | "warn" | "info";
  message: string;
  deadline: number | null;
  phase: Phase | "";
}

export interface Job {
  id: string;
  kind: "switch" | "restore";
  from_country: string | null;
  to_country: string;
  started: number;
  finished: number | null;
  result: Result;
  phase: Phase;
  backup: string | null;
  failures: string[];
  warnings: string[];
  exit_ip: string | null;
  exit_country: string | null;
  virtual: boolean;
  verify_started: number | null;
  verify_deadline: number | null;
  reason: string | null;
}

export interface Country {
  name: string;
  code: string | null;
  cities: string[];
  servers: number;
  virtual: boolean;
}

export interface Countries {
  favourites: string[];
  countries: Country[];
  virtual_source: { source: string; fetched: string | null };
}

export interface Adblock {
  tested: number;
  blocked_on_both: number;
  parity: boolean | null;
  error?: string;
  gravity: { main: number | null; vpn: number | null } | null;
}

export interface Status {
  configured_country: string | null;
  configured_code: string | null;
  configured_virtual: boolean | null;
  vpn_status: string | null;
  exit: { ip: string | null; country: string | null; city: string | null } | null;
  exit_matches: boolean | null;
  containers: Record<string, string> | null;
  errors: Record<string, string>;
  adblock?: Adblock;
  recent: string[];
  version: string;
  busy: boolean;
  job: Job | null;
  last: Job | null;
  interrupted: { to_country?: string; from_country?: string; started?: number } | null;
  config_problems: string[];
  force_fail: boolean;
}

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function api<T>(path: string, body?: unknown): Promise<T> {
  const init: RequestInit = { credentials: "same-origin", cache: "no-store" };
  if (body !== undefined) {
    init.method = "POST";
    init.headers = { "Content-Type": "application/json" };
    init.body = JSON.stringify(body);
  }
  let res: Response;
  try {
    res = await fetch(path, init);
  } catch {
    throw new ApiError(0, "Can't reach the app. Check that this device is on the tailnet.");
  }
  let data: any = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  if (!res.ok) throw new ApiError(res.status, (data && data.error) || `Request failed (${res.status})`);
  return data as T;
}

export const flagUrl = (code: string | null | undefined) =>
  `${import.meta.env.BASE_URL}flags/${code || "xx"}.svg`;

export const iconUrl = (file: string) => `${import.meta.env.BASE_URL}icons/${file}`;
