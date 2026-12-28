import { useEffect, useState } from "preact/hooks";
import { useLocation } from "preact-iso";
import { Icon, type IconName } from "../icons";
import { Flag } from "../components/Flag";
import { countries, events, history, job, loadHistory, status } from "../store";
import type { Job, SwitchEvent } from "../api";
import { clock, duration, durationWords } from "../format";

type StageState = "pending" | "active" | "done" | "failed" | "warned";

interface StageView {
  key: string;
  title: string;
  sub?: string;
  state: StageState;
}

const ORDER = ["stopping", "restarting", "verifying", "ready"] as const;

function lastMessage(evs: SwitchEvent[], phase: string): string | undefined {
  for (let i = evs.length - 1; i >= 0; i--) if (evs[i].phase === phase) return evs[i].message;
  return undefined;
}

function stagesFor(j: Job, evs: SwitchEvent[], now: number): StageView[] {
  const p = j.phase;
  const rollback = p === "rolling_back" || p === "rolled_back" || p === "rollback_failed";
  // Which normal stage was reached; on a rollback the failure happened while verifying.
  const reached = rollback ? 2 : p === "aborted" ? Math.max(0, ORDER.indexOf((evs.at(-2)?.phase || "stopping") as any)) : ORDER.indexOf(p as any);
  const idx = p === "preparing" ? 0 : reached;
  const left = j.verify_deadline ? Math.max(0, j.verify_deadline - now) : null;

  const base: StageView[] = [
    { key: "stopping", title: `Stopping ${j.from_country ?? "the VPN"}`, state: "pending",
      sub: p === "preparing" ? "Checking and backing up the settings" : "Coolify is stopping the VPN stack" },
    { key: "restarting", title: "Restarting VPN stack", state: "pending", sub: `Starting with ${j.to_country}` },
    { key: "verifying", title: "Checking everything", state: "pending",
      sub: p === "verifying" ? `${lastMessage(evs, "verifying") ?? "Running checks"}${left != null ? ` · up to ${durationWords(left)} left` : ""}` : "Tunnel, exit IP, DNS, ad blocking, containers" },
    { key: "ready", title: `Ready in ${j.to_country}`, state: "pending" },
  ];

  base.forEach((s, i) => {
    if (p === "ready") s.state = "done";
    else if (i < idx) s.state = "done";
    else if (i === idx) s.state = rollback || p === "aborted" ? "failed" : "active";
  });
  if (p === "ready" && j.warnings.length) base[3].state = "warned";
  if (rollback || p === "aborted") base[idx].sub = j.reason ?? base[idx].sub;
  if (p === "aborted") base[idx].title = idx === 0 ? "Stopped before any change" : base[idx].title;

  if (rollback) {
    base.pop();
    base.push({
      key: "rollback",
      title: p === "rollback_failed" ? `Could not go back to ${j.from_country}` : `Back on ${j.from_country}`,
      sub: p === "rolling_back" ? `Restoring the previous settings and restarting` : p === "rolled_back" ? "Previous settings restored and checked" : "Action needed, see below",
      state: p === "rolling_back" ? "active" : p === "rolled_back" ? "warned" : "failed",
    });
  }
  return base;
}

const STAGE_ICON: Record<StageState, IconName> = {
  pending: "circle", active: "loader-circle", done: "check", failed: "x", warned: "triangle-alert",
};

function Result({ j }: { j: Job }) {
  const took = j.finished ? j.finished - j.started : 0;
  if (j.result === "success") {
    const warn = j.warnings.length > 0;
    return (
      <article class="card result" aria-live="polite">
        <div class="result-head">
          <span class={`result-icon ${warn ? "warn" : "ok"}`}><Icon name={warn ? "map-pin" : "circle-check"} /></span>
          <div>
            <h2 class="result-title">{j.kind === "restore" ? `Restored ${j.to_country}` : `Ready: ${j.to_country}`}</h2>
            <p class="muted">All checks passed in {durationWords(took)}</p>
          </div>
        </div>
        {j.warnings.map((w) => <p class="banner warn mt-4"><Icon name="triangle-alert" />{w}</p>)}
        <dl class="kv">
          <dt>Exit IP</dt><dd class="mono">{j.exit_ip ?? "unknown"}</dd>
          <dt>Located in</dt><dd>{j.exit_country ?? "unknown"}</dd>
          <dt>Finished</dt><dd>{j.finished ? clock(j.finished) : "…"}</dd>
        </dl>
      </article>
    );
  }
  if (j.result === "rolled_back") {
    return (
      <article class="card result" role="alert">
        <div class="result-head">
          <span class="result-icon warn"><Icon name="undo-2" /></span>
          <div>
            <h2 class="result-title">Switch failed, back on {j.from_country}</h2>
            <p class="muted">{j.reason}</p>
          </div>
        </div>
        <p class="mt-4">Nothing is broken: the VPN is running on {j.from_country} again and was checked. You can try another location.</p>
      </article>
    );
  }
  if (j.result === "rollback_failed") {
    return (
      <article class="card result" role="alert">
        <div class="result-head">
          <span class="result-icon err"><Icon name="octagon-alert" /></span>
          <div>
            <h2 class="result-title">Rollback failed, action needed</h2>
            <p class="muted">{j.reason}</p>
          </div>
        </div>
        <p class="mt-4">
          The VPN may be down. The previous settings were restored to the file, but the stack did not pass its checks.
          Open Coolify and check your VPN service, or follow “Manual recovery” in the README.
        </p>
        {j.backup && <p class="small muted mt-2">Backup: <span class="mono">{j.backup}</span></p>}
      </article>
    );
  }
  return (
    <article class="card result" role="alert">
      <div class="result-head">
        <span class="result-icon warn"><Icon name="ban" /></span>
        <div>
          <h2 class="result-title">Nothing was changed</h2>
          <p class="muted">{j.reason}</p>
        </div>
      </div>
    </article>
  );
}

export function Progress() {
  const { query, route } = useLocation();
  const [now, setNow] = useState(Date.now() / 1000);
  const wanted = query.id;

  useEffect(() => {
    if (wanted && !history.value.some((h) => h.id === wanted)) loadHistory();
  }, [wanted]);

  const fromHistory = wanted ? history.value.find((h) => h.id === wanted) ?? null : null;
  const live = job.value && (!wanted || job.value.id === wanted) ? job.value : null;
  const j = live ?? fromHistory ?? status.value?.last ?? null;
  const running = j?.result === "running";

  useEffect(() => {
    if (!running) return;
    const t = window.setInterval(() => setNow(Date.now() / 1000), 1000);
    return () => window.clearInterval(t);
  }, [running]);

  if (!j) {
    return (
      <section class="screen">
        <div class="screen-head"><h1 class="screen-title">Switch</h1></div>
        <p class="muted">No switch yet.</p>
        <a class="btn btn-primary mt-4" href="/locations">Choose a location</a>
      </section>
    );
  }

  const list = countries.value?.countries ?? [];
  const code = (n: string | null) => list.find((c) => c.name === n)?.code ?? null;
  const evs = live ? events.value : [];
  const stages = stagesFor(j, evs, now);
  const elapsed = (j.finished ?? now) - j.started;

  return (
    <section class="screen" aria-labelledby="prog-title">
      <div class="progress-head">
        <Flag code={code(j.from_country)} size="m" />
        <span class="trip-arrow"><Icon name="arrow-right" /></span>
        <Flag code={code(j.to_country)} size="m" />
        <div>
          <h1 class="result-title" id="prog-title">
            {running ? `Switching to ${j.to_country}` : `${j.from_country ?? "?"} to ${j.to_country}`}
          </h1>
          <p class="timer">
            {running ? <>Elapsed <span class="mono">{duration(elapsed)}</span></> : <>{clock(j.started)} · took <span class="mono">{duration(elapsed)}</span></>}
          </p>
        </div>
      </div>

      <ol class="stages" aria-label="Progress">
        {stages.map((s) => (
          <li class={`stage ${s.state}`} aria-current={s.state === "active" ? "step" : undefined}>
            <span class="stage-icon">{s.state !== "pending" && <Icon name={STAGE_ICON[s.state]} class={s.state === "active" ? "spin" : undefined} />}</span>
            <div>
              <div class="stage-title">{s.title}<span class="visually-hidden">, {s.state}</span></div>
              {s.sub && s.state !== "pending" && <p class="stage-sub">{s.sub}</p>}
            </div>
          </li>
        ))}
      </ol>

      {running && (
        <p class="banner info"><Icon name="info" />
          You can leave this screen. If this device uses the exit node, it loses internet for a moment while the stack restarts.
        </p>
      )}

      {!running && <Result j={j} />}

      {evs.length > 0 && (
        <details class="log">
          <summary><Icon name="chevron-right" />Details ({evs.length} steps)</summary>
          <ol class="log-lines">
            {evs.map((e) => (
              <li>
                <span class="t">{clock(e.ts)}</span>
                <span class={`s-${e.status}`}>{e.status === "ok" ? "OK" : e.status === "fail" ? "FAIL" : e.status === "warn" ? "WARN" : "…"}</span>
                <span>{e.message}</span>
              </li>
            ))}
          </ol>
        </details>
      )}
      {!running && j.failures.length > 0 && evs.length === 0 && (
        <details class="log">
          <summary><Icon name="chevron-right" />Technical details</summary>
          <ol class="log-lines">{j.failures.map((f) => <li><span class="s-fail">FAIL</span><span /><span>{f}</span></li>)}</ol>
        </details>
      )}

      {!running && (
        <div class="sheet-actions mt-5">
          <button class="btn btn-secondary" onClick={() => route("/activity")}>All activity</button>
          <button class="btn btn-primary" onClick={() => route("/")}>Done</button>
        </div>
      )}
    </section>
  );
}
