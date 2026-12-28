import { useState } from "preact/hooks";
import { iconUrl } from "../api";
import { login } from "../store";
import { Icon } from "../icons";

export function Login() {
  const [pw, setPw] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  async function submit(e: Event) {
    e.preventDefault();
    setSending(true);
    setErr(null);
    try {
      await login(pw);
    } catch (x) {
      setErr(x instanceof Error ? x.message : "Sign-in failed");
      setSending(false);
    }
  }

  return (
    <main class="main login">
      <img src={iconUrl("icon-192.png")} alt="" width={64} height={64} />
      <h1 class="screen-title">VPN Switcher</h1>
      <p class="muted">Change where your VPN exits.</p>
      <form onSubmit={submit}>
        <div class="field">
          <label for="password">Password</label>
          <input id="password" class="input no-icon" type="password" autocomplete="current-password"
            value={pw} onInput={(e) => setPw((e.target as HTMLInputElement).value)} required />
        </div>
        <button class="btn btn-primary btn-block" type="submit" disabled={sending || !pw}>
          {sending && <Icon name="loader-circle" class="spin" />}Sign in
        </button>
        <p class="error-text" role="alert">{err}</p>
      </form>
    </main>
  );
}
