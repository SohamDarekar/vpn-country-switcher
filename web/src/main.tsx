import { render } from "preact";
import { useEffect } from "preact/hooks";
import { LocationProvider, Router, Route } from "preact-iso";
import "@fontsource-variable/instrument-sans/wght.css";
import "@fontsource/jetbrains-mono/latin-400.css";
import "./styles/tokens.css";
import "./styles/app.css";
import { Shell } from "./components/Shell";
import { ConfirmSheet } from "./components/ConfirmSheet";
import { DevPanel } from "./components/DevPanel";
import { Home } from "./screens/Home";
import { Locations } from "./screens/Locations";
import { Progress } from "./screens/Progress";
import { Activity } from "./screens/Activity";
import { Settings } from "./screens/Settings";
import { Login } from "./screens/Login";
import { authed, checkSession, loadCountries, loadHistory, loadStatus } from "./store";

function App() {
  useEffect(() => { checkSession(); }, []);
  useEffect(() => {
    if (authed.value) {
      loadStatus();
      loadCountries();
      loadHistory();
    }
  }, [authed.value]);

  if (authed.value === null) return null;
  if (!authed.value) return <Login />;
  return (
    <LocationProvider>
      <Shell>
        <Router>
          <Route path="/" component={Home} />
          <Route path="/locations" component={Locations} />
          <Route path="/switch" component={Progress} />
          <Route path="/activity" component={Activity} />
          <Route path="/settings" component={Settings} />
          <Route default component={Home} />
        </Router>
      </Shell>
      <ConfirmSheet />
      <DevPanel />
    </LocationProvider>
  );
}

render(<App />, document.getElementById("app")!);

if ("serviceWorker" in navigator && import.meta.env.PROD) {
  navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => undefined);
}
