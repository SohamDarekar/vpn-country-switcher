import { useEffect, useRef } from "preact/hooks";
import { useSignal } from "@preact/signals";
import { Icon } from "../icons";
import { Flag } from "../components/Flag";
import { confirmTarget } from "../components/ConfirmSheet";
import { busy, countries, dismissInterrupted, job, loadStatus, refreshing, restoreLast, status, statusError } from "../store";
import { number } from "../format";

function usePullToRefresh(onRefresh: () => void) {
  const pull = useSignal(0);
  const start = useRef<number | null>(null);
  useEffect(() => {
    const down = (e: TouchEvent) => { start.current = window.scrollY <= 0 ? e.touches[0].clientY : null; };
    const move = (e: TouchEvent) => {
      if (start.current == null) return;
      pull.value = Math.max(0, Math.min(90, (e.touches[0].clientY - start.current) * 0.5));
    };
    const up = () => {
      if (pull.value >= 64) onRefresh();
      pull.value = 0;
      start.current = null;
    };
    window.addEventListener("touchstart", down, { passive: true });
    window.addEventListener("touchmove", move, { passive: true });
    window.addEventListener("touchend", up);
    return () => {
      window.removeEventListener("touchstart", down);
      window.removeEventListener("touchmove", move);
      window.removeEventListener("touchend", up);
    };
  }, []);
  return pull;
}

export function Home() {
  const pull = usePullToRefresh(() => loadStatus());
  const s = status.value;
  const list = countries.value?.countries ?? [];
  const code = (name: string) => list.find((c) => c.name === name)?.code ?? null;

  const containers = s?.containers ? Object.entries(s.containers) : [];
  const healthy = containers.filter(([, v]) => v.startsWith("running") && !v.includes("unhealthy")).length;
  const vpnUp = s?.vpn_status === "running";
  const ad = s?.adblock;
  const allHealthy = containers.length > 0 && healthy === containers.length;
  const protectedNow = !!s && vpnUp && allHealthy && !!s.exit?.ip && !busy.value;
  const exitMismatch = !!s && s.exit_matches === false;

  return (
    <section class="screen" aria-labelledby="home-title">
      <div class="ptr" style={{ height: `${pull.value}px` }} aria-hidden="true">
        {pull.value >= 64 ? "Release to refresh" : "Pull to refresh"}
      </div>
      <div class="screen-head">
        <h1 class="screen-title" id="home-title">VPN exit</h1>
        <button class="icon-btn" onClick={() => loadStatus()} aria-label="Refresh status">
          <Icon name="refresh-cw" class={refreshing.value ? "spin" : undefined} />
        </button>
      </div>

      {statusError.value && (
        <div class="banner err" role="alert"><Icon name="octagon-alert" /><div>{statusError.value}</div></div>
      )}
      {s?.interrupted && !busy.value && (
        <div class="banner warn" role="alert">
          <Icon name="triangle-alert" />
          <div>
            <strong>A switch was interrupted</strong> (the app restarted mid-switch
            {s.interrupted.to_country ? ` while going to ${s.interrupted.to_country}` : ""}). The settings may be half-applied.
            <div class="actions">
              <button class="btn btn-primary" onClick={() => restoreLast()}>Restore last backup</button>
              <button class="btn btn-secondary" onClick={() => dismissInterrupted()}>It's fine, dismiss</button>
            </div>
          </div>
        </div>
      )}
      {s?.force_fail && (
        <div class="banner warn"><Icon name="triangle-alert" /><div><strong>Test mode is on.</strong> Every switch will be forced to fail and roll back.</div></div>
      )}
      {s?.config_problems?.length ? (
        <div class="banner err"><Icon name="octagon-alert" /><div><strong>Setup problem:</strong> {s.config_problems.join("; ")}</div></div>
      ) : null}

      {busy.value && job.value && (
        <a class="banner info" href="/switch">
          <Icon name="loader-circle" class="spin" />
          <div><strong>Switching to {job.value.to_country}</strong><div>Tap to see progress</div></div>
        </a>
      )}

      <article class="card hero" aria-live="polite">
        <div class="hero-top">
          <Flag code={s?.configured_code} size="l" label={s?.configured_country ?? undefined} />
          <div>
            <div class="hero-country">{s?.configured_country ?? (s ? "Unknown" : "Loading…")}</div>
            <div class="hero-state">
              {!s ? null : busy.value ? (
                <span class="pill prog"><Icon name="loader-circle" class="spin" />Switching</span>
              ) : protectedNow ? (
                <span class="pill ok"><Icon name="shield-check" />Connected</span>
              ) : (
                <span class="pill err"><Icon name="shield-alert" />Needs attention</span>
              )}
              {s?.configured_virtual && (
                <a class="tag" href="#virtual-note"><Icon name="map-pin" />Virtual</a>
              )}
            </div>
          </div>
        </div>

        <div class="route" aria-label={`Route: Home to ${s?.configured_country ?? "exit"}`}>
          <div class="route-line">
            <span>Home</span>
            <span class={`route-track${busy.value ? " busy" : ""}${s && !protectedNow && !busy.value ? " bad" : ""}`} />
            <span>{s?.configured_country ?? "Exit"}</span>
          </div>
        </div>
        <p class="exit-ip">
          <span class="muted">Exit IP </span>
          <span class="mono">{s?.exit?.ip ?? "unknown"}</span>
        </p>

        <div class="facts">
          <div class={`fact ${vpnUp ? "ok" : "err"}`}>
            <Icon name={vpnUp ? "circle-check" : "octagon-alert"} />
            <div>VPN tunnel {vpnUp ? "connected" : s?.vpn_status ? s.vpn_status : "status unknown"}</div>
          </div>
          {exitMismatch && (
            <div class="fact warn" id="virtual-note">
              <Icon name="map-pin" />
              <div>Location databases place this IP in {s!.exit!.country}.{s?.configured_virtual ? " Expected for a virtual location; most sites see " + s.configured_country + "." : ""}</div>
            </div>
          )}
          <div class={`fact ${ad?.parity ? "ok" : ad?.parity === false ? "err" : "warn"}`}>
            <Icon name={ad?.parity ? "ban" : "triangle-alert"} />
            <div>
              {ad == null ? "Ad blocking: checking…" : ad.parity
                ? `Ads blocked on the VPN too (${ad.blocked_on_both} of ${ad.tested} test domains)`
                : ad.parity === false
                  ? `Ad blocking differs: ${ad.blocked_on_both} of ${ad.tested} test domains blocked on the VPN`
                  : "Ad blocking could not be checked"}
              {ad?.gravity?.vpn != null && <div class="small muted">{number(ad.gravity.vpn)} domains on the block list</div>}
            </div>
          </div>
          <details class="fact-details">
            <summary class={`fact ${allHealthy ? "ok" : "err"}`}>
              <Icon name={allHealthy ? "server" : "octagon-alert"} />
              <div>{containers.length ? `${healthy} of ${containers.length} containers healthy` : "Containers: unknown"}</div>
              <span class="dots" aria-hidden="true">
                {containers.map(([, v]) => <span class={`dot${v.startsWith("running") && !v.includes("unhealthy") ? "" : " bad"}`} />)}
              </span>
            </summary>
            <div class="group container-list">
              {containers.map(([n, v]) => (
                <div class="row">
                  <div class="row-main"><div class="row-title mono">{n}</div></div>
                  <div class="row-end">{v.replace(":", " · ")}</div>
                </div>
              ))}
            </div>
          </details>
        </div>

        <a class={`btn btn-primary btn-block hero-action${busy.value ? " disabled" : ""}`} href={busy.value ? "/switch" : "/locations"}>
          <Icon name={busy.value ? "loader-circle" : "globe"} class={busy.value ? "spin" : undefined} />
          {busy.value ? "View progress" : "Change location"}
        </a>
      </article>

      {s?.recent?.length ? (
        <>
          <h2 class="section-label">Recent</h2>
          <div class="group">
            {s.recent.map((name) => {
              const isCurrent = name === s.configured_country;
              return (
                <button class="row" disabled={isCurrent || busy.value} aria-disabled={isCurrent || busy.value}
                  onClick={() => (confirmTarget.value = name)}>
                  <Flag code={code(name)} size="s" />
                  <div class="row-main"><div class="row-title">{name}</div></div>
                  <div class="row-end">{isCurrent ? <><Icon name="check" />Current</> : <Icon name="chevron-right" />}</div>
                </button>
              );
            })}
          </div>
        </>
      ) : null}
    </section>
  );
}
