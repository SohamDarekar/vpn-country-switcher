// Prototype-only scenario switcher. Shown only when the dev server answers /api/dev/scenario
// (the production app has no such route, so this stays hidden there).
import { useEffect, useState } from "preact/hooks";
import { api } from "../api";
import { loadHistory, loadStatus } from "../store";

const LABELS: Record<string, string> = {
  idle: "Idle (normal speed, all checks pass)",
  slow: "Slow switch (watch the stages)",
  success: "Success",
  virtual: "Virtual success (pick India)",
  fail: "Failure, then rollback",
  rollback_failed: "Rollback failed",
};

export function DevPanel() {
  const [info, setInfo] = useState<{ scenario: string; scenarios: string[] } | null>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    api<{ scenario: string; scenarios: string[] }>("/api/dev/scenario").then(setInfo).catch(() => setInfo(null));
  }, []);
  if (!info) return null;

  async function pick(name: string) {
    await api("/api/dev/scenario", { name });
    setInfo({ ...info!, scenario: name });
    setOpen(false);
    loadStatus();
    loadHistory();
  }

  return (
    <>
      <button class="dev-fab" onClick={() => setOpen(true)}>Scenario: {info.scenario}</button>
      {open && (
        <>
          <div class="scrim" onClick={() => setOpen(false)} />
          <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="dev-title">
            <div class="sheet-grip" />
            <h2 id="dev-title">Prototype scenario</h2>
            <p class="muted">Fake stack only. Sets how the next switch behaves.</p>
            <div class="dev-grid">
              {info.scenarios.map((s) => (
                <button class={`btn ${s === info.scenario ? "btn-primary" : "btn-secondary"} btn-block`} onClick={() => pick(s)}>
                  {LABELS[s] ?? s}
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </>
  );
}
