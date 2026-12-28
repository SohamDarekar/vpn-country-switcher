import type { ComponentChildren } from "preact";
import { useLocation } from "preact-iso";
import { Icon, type IconName } from "../icons";
import { iconUrl } from "../api";
import { busy, status } from "../store";

const TABS: { href: string; label: string; icon: IconName }[] = [
  { href: "/", label: "Home", icon: "house" },
  { href: "/locations", label: "Locations", icon: "globe" },
  { href: "/activity", label: "Activity", icon: "history" },
  { href: "/settings", label: "Settings", icon: "settings" },
];

function current(path: string, href: string) {
  if (href === "/") return path === "/" || path === "/switch";
  return path.startsWith(href);
}

export function Shell({ children }: { children: ComponentChildren }) {
  const { path } = useLocation();
  return (
    <div class="shell">
      <nav class="sidebar" aria-label="Main">
        <div class="brand">
          <img src={iconUrl("icon-192.png")} alt="" width={32} height={32} />
          VPN Switcher
        </div>
        {TABS.map((t) => (
          <a class="side-link" href={t.href} aria-current={current(path, t.href) ? "page" : undefined}>
            <Icon name={t.icon} />
            {t.label}
            {t.href === "/" && busy.value && <Icon name="loader-circle" class="spin" label="Switching" />}
          </a>
        ))}
        <p class="side-foot">Version {status.value?.version ?? "…"}</p>
      </nav>
      <main class="main" id="main">{children}</main>
      <nav class="tabbar" aria-label="Main">
        {TABS.map((t) => (
          <a class="tab" href={t.href} aria-current={current(path, t.href) ? "page" : undefined}>
            <Icon name={t.href === "/" && busy.value ? "loader-circle" : t.icon} class={t.href === "/" && busy.value ? "spin" : undefined} />
            {t.label}
          </a>
        ))}
      </nav>
    </div>
  );
}
