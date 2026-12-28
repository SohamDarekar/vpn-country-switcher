import { flagUrl } from "../api";

export function Flag({ code, size = "m", label }: { code: string | null | undefined; size?: "s" | "m" | "l"; label?: string }) {
  return (
    <span class={`flag flag-${size}`}>
      <img src={flagUrl(code)} alt={label ? `Flag of ${label}` : ""} width={72} height={72} loading="lazy" decoding="async" />
    </span>
  );
}
