import {
  GatedFrame,
  GatedScript,
  ReloadNotice,
  registerStopHandler,
  useConsentActions,
} from "@cookieyes/tanstackstart";
import { createFileRoute } from "@tanstack/react-router";

// A host the browser tests intercept: nothing is fetched from it until the visitor consents.
const THIRD_PARTY = "https://third-party.example";

type FixtureWindow = Window & { fixtureAnalytics?: { running: boolean } };

// The analytics tool can be stopped and resumed in place; the advertising tool cannot, so
// withdrawing its category asks the visitor to reload.
if (typeof window !== "undefined") {
  const tool = () => (window as FixtureWindow).fixtureAnalytics;
  registerStopHandler({
    id: "fixture-analytics",
    category: "analytics",
    stop: () => {
      const running = tool();
      if (running) running.running = false;
    },
    resume: () => {
      const running = tool();
      if (running) running.running = true;
    },
  });
  registerStopHandler({ id: "fixture-ads", category: "advertisement", needsReload: true });
}

function Gating() {
  const { acceptSelected } = useConsentActions();
  return (
    <main>
      <h1>Gating</h1>
      <GatedScript
        id="fixture-analytics"
        category="analytics"
        src={`${THIRD_PARTY}/analytics.js`}
      />
      <GatedFrame
        category="functional"
        src={`${THIRD_PARTY}/frame.html`}
        title="Third-party frame"
        placeholder={<p id="frame-placeholder">Accept functional cookies to see this.</p>}
      />
      <button type="button" onClick={() => acceptSelected(["functional", "advertisement"])}>
        Withdraw analytics
      </button>
      <button type="button" onClick={() => acceptSelected(["functional"])}>
        Withdraw advertising
      </button>
      <ReloadNotice />
    </main>
  );
}

export const Route = createFileRoute("/gating")({ component: Gating });
