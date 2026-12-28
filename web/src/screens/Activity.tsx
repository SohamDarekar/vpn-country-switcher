import { useEffect } from "preact/hooks";
import { Icon, type IconName } from "../icons";
import { Flag } from "../components/Flag";
import { countries, history, loadHistory } from "../store";
import type { Job } from "../api";
import { clock, dayLabel, duration } from "../format";

const RESULT: Record<string, { label: string; cls: string; icon: IconName }> = {
  success: { label: "Done", cls: "ok", icon: "circle-check" },
  rolled_back: { label: "Rolled back", cls: "warn", icon: "undo-2" },
  rollback_failed: { label: "Rollback failed", cls: "err", icon: "octagon-alert" },
  aborted: { label: "Not changed", cls: "warn", icon: "ban" },
  interrupted: { label: "Interrupted", cls: "err", icon: "triangle-alert" },
  running: { label: "Running", cls: "prog", icon: "loader-circle" },
};

export function Activity() {
  useEffect(() => { loadHistory(); }, []);
  const list = countries.value?.countries ?? [];
  const code = (n: string | null) => list.find((c) => c.name === n)?.code ?? null;

  const days: [string, Job[]][] = [];
  for (const h of history.value) {
    const label = dayLabel(h.started);
    const last = days.at(-1);
    if (last && last[0] === label) last[1].push(h);
    else days.push([label, [h]]);
  }

  return (
    <section class="screen" aria-labelledby="act-title">
      <div class="screen-head"><h1 class="screen-title" id="act-title">Activity</h1></div>
      {!history.value.length && <p class="muted">No switches yet.</p>}
      {days.map(([label, items]) => (
        <div class="day">
          <h2 class="section-label">{label}</h2>
          <div class="group">
            {items.map((h) => {
              const r = RESULT[h.result] ?? RESULT.aborted;
              const note = h.result === "success" ? (h.warnings.length ? "Virtual location: some sites may see another country." : null) : h.reason;
              return (
                <a class="entry row" href={`/switch?id=${encodeURIComponent(h.id)}`}>
                  <div class="entry-flags" aria-hidden="true">
                    <Flag code={code(h.from_country)} size="s" />
                    <Icon name="arrow-right" />
                    <Flag code={code(h.to_country)} size="s" />
                  </div>
                  <div class="row-main">
                    <div class="entry-top">
                      <span class="entry-route">{h.kind === "restore" ? `Restore ${h.to_country}` : `${h.from_country ?? "?"} to ${h.to_country}`}</span>
                      <span class={`pill ${r.cls}`}><Icon name={r.icon} />{r.label}</span>
                    </div>
                    <div class="entry-meta">{clock(h.started)}{h.finished ? ` · took ${duration(h.finished - h.started)}` : ""}</div>
                    {note && <div class="entry-note">{note}</div>}
                  </div>
                </a>
              );
            })}
          </div>
        </div>
      ))}
    </section>
  );
}
