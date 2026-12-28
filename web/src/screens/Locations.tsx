import { useMemo, useState } from "preact/hooks";
import { Icon } from "../icons";
import { Flag } from "../components/Flag";
import { confirmTarget } from "../components/ConfirmSheet";
import { busy, countries, countriesError, status } from "../store";
import type { Country } from "../api";

function fold(s: string) {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

function Row({ c, current, disabled }: { c: Country; current: boolean; disabled: boolean }) {
  const sub = [
    c.virtual ? "Virtual location" : null,
    c.cities.length > 1 ? `${c.cities.length} cities` : c.cities[0] && c.cities[0] !== c.name ? c.cities[0] : null,
  ].filter(Boolean).join(" · ");
  return (
    <button class="row" disabled={current || disabled} aria-disabled={current || disabled}
      onClick={() => (confirmTarget.value = c.name)}>
      <Flag code={c.code} size="s" />
      <div class="row-main">
        <div class="row-title">{c.name}</div>
        {sub && <div class={`row-sub${c.virtual ? " virtual-line" : ""}`}>{sub}</div>}
      </div>
      <div class="row-end">
        {current ? <><Icon name="check" />Current</> : <Icon name="chevron-right" />}
      </div>
    </button>
  );
}

export function Locations() {
  const [q, setQ] = useState("");
  const data = countries.value;
  const cur = status.value?.configured_country ?? null;
  const recent = status.value?.recent ?? [];
  const isBusy = busy.value;

  const byName = useMemo(() => new Map((data?.countries ?? []).map((c) => [c.name, c])), [data]);
  const filtered = useMemo(() => {
    const all = data?.countries ?? [];
    if (!q.trim()) return all;
    const needle = fold(q.trim());
    return all.filter((c) => fold(c.name).includes(needle) || c.cities.some((x) => fold(x).includes(needle)));
  }, [data, q]);

  const groups = useMemo(() => {
    const m = new Map<string, Country[]>();
    for (const c of filtered) {
      const k = c.name[0].toUpperCase();
      m.set(k, [...(m.get(k) ?? []), c]);
    }
    return [...m.entries()];
  }, [filtered]);

  const section = (title: string, names: string[]) => {
    const items = names.map((n) => byName.get(n)).filter((c): c is Country => !!c);
    if (!items.length) return null;
    return (
      <>
        <h2 class="section-label">{title}</h2>
        <div class="group">{items.map((c) => <Row c={c} current={c.name === cur} disabled={isBusy} />)}</div>
      </>
    );
  };

  return (
    <section class="screen" aria-labelledby="loc-title">
      <div class="screen-head"><h1 class="screen-title" id="loc-title">Locations</h1></div>
      <div class="search" role="search">
        <label class="visually-hidden" for="country-search">Search countries or cities</label>
        <div class="search-box">
          <Icon name="search" />
          <input id="country-search" class="input" type="search" placeholder="Search countries or cities"
            autocomplete="off" autocapitalize="off" spellcheck={false} enterkeyhint="search"
            value={q} onInput={(e) => setQ((e.target as HTMLInputElement).value)} />
        </div>
      </div>

      {isBusy && <div class="banner info"><Icon name="loader-circle" class="spin" /><div>A switch is running. You can pick a new location when it is done.</div></div>}
      {countriesError.value && <div class="banner err" role="alert"><Icon name="octagon-alert" /><div>{countriesError.value}</div></div>}
      {!data && !countriesError.value && <p class="muted">Loading locations…</p>}

      {data && !q.trim() && section("Favourites", data.favourites)}
      {data && !q.trim() && section("Recent", recent.filter((r) => !data.favourites.includes(r)))}

      {data && (
        <>
          <h2 class="section-label">{q.trim() ? `${filtered.length} result${filtered.length === 1 ? "" : "s"}` : `All locations (${data.countries.length})`}</h2>
          {groups.map(([letter, items]) => (
            <div class="group letter-group" aria-label={letter}>
              {items.map((c) => <Row c={c} current={c.name === cur} disabled={isBusy} />)}
            </div>
          ))}
          {!filtered.length && <p class="muted">No location matches “{q}”.</p>}
          <p class="small muted legal">
            <Icon name="map-pin" class="inline-icon" /> Virtual locations use a server in another country with an IP registered to the chosen one.
            Some sites may show the server's real country.
          </p>
        </>
      )}
    </section>
  );
}
