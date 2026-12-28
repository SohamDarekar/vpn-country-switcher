import { signal } from "@preact/signals";
import { useEffect, useRef, useState } from "preact/hooks";
import { useLocation } from "preact-iso";
import { Icon } from "../icons";
import { Flag } from "./Flag";
import { countries, startSwitch, status } from "../store";

/** Name of the country the user is about to switch to; null when the sheet is closed. */
export const confirmTarget = signal<string | null>(null);

export function ConfirmSheet() {
  const target = confirmTarget.value;
  const { route } = useLocation();
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!target) return;
    setError(null);
    setSending(false);
    cancelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && (confirmTarget.value = null);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [target]);

  if (!target) return null;
  const list = countries.value?.countries ?? [];
  const to = list.find((c) => c.name === target);
  const fromName = status.value?.configured_country ?? null;
  const fromCode = status.value?.configured_code ?? null;

  async function go() {
    setSending(true);
    setError(null);
    try {
      await startSwitch(target!);
      confirmTarget.value = null;
      route("/switch");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not start the switch.");
      setSending(false);
    }
  }

  return (
    <>
      <div class="scrim" onClick={() => (confirmTarget.value = null)} />
      <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
        <div class="sheet-grip" />
        <h2 id="confirm-title">Switch to {target}?</h2>
        <div class="trip" aria-label={`From ${fromName ?? "unknown"} to ${target}`}>
          <Flag code={fromCode} size="m" />
          <span class="trip-arrow"><Icon name="arrow-right" /></span>
          <Flag code={to?.code} size="m" />
          <div>
            <div class="row-sub">From {fromName ?? "unknown"}</div>
            <div class="row-title">To {target}</div>
          </div>
        </div>
        <div class="notes">
          <p class="note"><Icon name="power" />The VPN stack restarts. Internet through the exit node drops for about 30 seconds.</p>
          <p class="note"><Icon name="shield-check" />Everything is checked afterwards. If a check fails, it goes back to {fromName ?? "the previous location"} automatically.</p>
          {to?.virtual && (
            <p class="note warn"><Icon name="map-pin" />{target} is a virtual location. The server is in another country; some sites may show that country.</p>
          )}
        </div>
        {error && <p class="banner err" role="alert"><Icon name="octagon-alert" />{error}</p>}
        <div class="sheet-actions">
          <button ref={cancelRef} class="btn btn-secondary" onClick={() => (confirmTarget.value = null)}>Cancel</button>
          <button class="btn btn-primary" onClick={go} disabled={sending}>
            {sending ? <Icon name="loader-circle" class="spin" /> : null}
            Switch to {target}
          </button>
        </div>
      </div>
    </>
  );
}
