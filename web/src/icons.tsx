// Lucide icons (ISC), bundled as SVG strings. Rendered as inline <svg>, no external requests.
import type { JSX } from "preact";

import ShieldCheck from "lucide-static/icons/shield-check.svg?raw";
import ShieldAlert from "lucide-static/icons/shield-alert.svg?raw";
import LoaderCircle from "lucide-static/icons/loader-circle.svg?raw";
import ArrowRight from "lucide-static/icons/arrow-right.svg?raw";
import Globe from "lucide-static/icons/globe.svg?raw";
import MapPin from "lucide-static/icons/map-pin.svg?raw";
import History from "lucide-static/icons/history.svg?raw";
import Settings from "lucide-static/icons/settings.svg?raw";
import House from "lucide-static/icons/house.svg?raw";
import Check from "lucide-static/icons/check.svg?raw";
import X from "lucide-static/icons/x.svg?raw";
import TriangleAlert from "lucide-static/icons/triangle-alert.svg?raw";
import Info from "lucide-static/icons/info.svg?raw";
import ChevronRight from "lucide-static/icons/chevron-right.svg?raw";
import Search from "lucide-static/icons/search.svg?raw";
import Star from "lucide-static/icons/star.svg?raw";
import Clock from "lucide-static/icons/clock.svg?raw";
import Bell from "lucide-static/icons/bell.svg?raw";
import BellOff from "lucide-static/icons/bell-off.svg?raw";
import LogOut from "lucide-static/icons/log-out.svg?raw";
import RefreshCw from "lucide-static/icons/refresh-cw.svg?raw";
import RotateCcw from "lucide-static/icons/rotate-ccw.svg?raw";
import Server from "lucide-static/icons/server.svg?raw";
import Circle from "lucide-static/icons/circle.svg?raw";
import Ban from "lucide-static/icons/ban.svg?raw";
import Lock from "lucide-static/icons/lock.svg?raw";
import Undo2 from "lucide-static/icons/undo-2.svg?raw";
import Power from "lucide-static/icons/power.svg?raw";
import OctagonAlert from "lucide-static/icons/octagon-alert.svg?raw";
import CircleCheck from "lucide-static/icons/circle-check.svg?raw";

const RAW = {
  "shield-check": ShieldCheck,
  "shield-alert": ShieldAlert,
  "loader-circle": LoaderCircle,
  "arrow-right": ArrowRight,
  "globe": Globe,
  "map-pin": MapPin,
  "history": History,
  "settings": Settings,
  "house": House,
  "check": Check,
  "x": X,
  "triangle-alert": TriangleAlert,
  "info": Info,
  "chevron-right": ChevronRight,
  "search": Search,
  "star": Star,
  "clock": Clock,
  "bell": Bell,
  "bell-off": BellOff,
  "log-out": LogOut,
  "refresh-cw": RefreshCw,
  "rotate-ccw": RotateCcw,
  "server": Server,
  "circle": Circle,
  "ban": Ban,
  "lock": Lock,
  "undo-2": Undo2,
  "power": Power,
  "octagon-alert": OctagonAlert,
  "circle-check": CircleCheck,
} as const;

export type IconName = keyof typeof RAW;

const inner: Partial<Record<IconName, string>> = {};
function body(name: IconName): string {
  if (!inner[name]) {
    const raw = RAW[name];
    inner[name] = raw.slice(raw.indexOf(">", raw.indexOf("<svg")) + 1, raw.lastIndexOf("</svg>"));
  }
  return inner[name]!;
}

export function Icon({ name, class: cls, label }: { name: IconName; class?: string; label?: string }): JSX.Element {
  return (
    <svg
      class={cls}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden={label ? undefined : "true"}
      role={label ? "img" : undefined}
      aria-label={label}
      dangerouslySetInnerHTML={{ __html: body(name) }}
    />
  );
}
