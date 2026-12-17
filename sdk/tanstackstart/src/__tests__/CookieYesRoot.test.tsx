import { readServerConsent, resetConsentRuntime } from "@cookieyes/core";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { _resetWarning, CookieYesRoot } from "../CookieYesRoot.js";
import type { CookieYesConfig, CookieYesRequestState } from "../index.js";

const config: CookieYesConfig = { mode: "cookie-only", regulation: "GDPR" };
const regional: CookieYesConfig = {
  mode: "cookie-only",
  region: { map: { "US-CA": "CCPA" }, strictest: "GDPR" },
};
const DECIDED =
  "consentid:abc,consent:yes,action:yes,tax:2fbx48,necessary:yes,functional:no," +
  "analytics:yes,performance:no,advertisement:no,lastRenewedDate:1794396793816";

function state(over: Partial<CookieYesRequestState> = {}): CookieYesRequestState {
  return { read: true, initialConsent: null, region: undefined, forcedRegion: undefined, ...over };
}

afterEach(() => {
  resetConsentRuntime();
  _resetWarning();
  vi.restoreAllMocks();
});

describe("CookieYesRoot", () => {
  it("renders the banner and the page for a visitor without a decision", () => {
    const html = renderToString(
      <CookieYesRoot config={config} state={state()}>
        <p>page</p>
      </CookieYesRoot>,
    );
    expect(html).toContain("data-cky-banner");
    expect(html).toContain("<p>page</p>");
  });

  it("renders no banner for a visitor with a saved decision", () => {
    const initialConsent = readServerConsent(`cookieyes-consent=${DECIDED}`, {
      regulation: "GDPR",
    });
    const html = renderToString(
      <CookieYesRoot config={config} state={state({ initialConsent })} />,
    );
    expect(html).not.toContain("data-cky-banner");
    expect(html).toContain('data-cy-part="recall"');
  });

  it("renders the CCPA opt-out notice for a visitor the server placed in California", () => {
    const html = renderToString(
      <CookieYesRoot config={regional} state={state({ region: "US-CA" })} />,
    );
    expect(html).toContain("Do Not Sell");
  });

  it("renders the strictest regulation when the request had no region", () => {
    const html = renderToString(<CookieYesRoot config={regional} state={state()} />);
    expect(html).toContain('data-cy-part="accept-all"');
    expect(html).not.toContain("Do Not Sell");
  });

  it("renders a visitor-neutral page with the strictest regulation whatever the region", () => {
    const html = renderToString(
      <CookieYesRoot
        config={regional}
        state={{ read: false, initialConsent: null, region: "US-CA", forcedRegion: undefined }}
      />,
    );
    expect(html).not.toContain("Do Not Sell");
  });

  it("renders the banner under a forced region in development", () => {
    const html = renderToString(
      <CookieYesRoot config={regional} state={state({ region: "DE", forcedRegion: "US-CA" })} />,
    );
    expect(html).toContain("Do Not Sell");
  });

  it("uses the deprecated overrides.regulation as the regulation", () => {
    const html = renderToString(
      <CookieYesRoot
        config={{ mode: "cookie-only", overrides: { regulation: "CCPA" } } as CookieYesConfig}
        state={state()}
      />,
    );
    expect(html).toContain("Do Not Sell");
  });

  it("renders replacement UI instead of the stock banner", () => {
    const html = renderToString(
      <CookieYesRoot config={config} state={state()} ui={<aside>mine</aside>} />,
    );
    expect(html).toContain("<aside>mine</aside>");
    expect(html).not.toContain("data-cky-banner");
  });

  it("logs one message naming the fix for a missing config, and renders the page", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const missing = undefined as unknown as CookieYesConfig;
    const html = renderToString(
      <>
        <CookieYesRoot config={missing}>
          <p>page</p>
        </CookieYesRoot>
        <CookieYesRoot config={missing} />
      </>,
    );
    expect(html).toContain("<p>page</p>");
    expect(error).toHaveBeenCalledTimes(1);
    expect(error.mock.calls[0]?.[0]).toMatch(/needs a `config` prop/);
  });

  it("logs one message naming the fix for a missing state, and renders for a new visitor", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const html = renderToString(<CookieYesRoot config={config} />);
    expect(html).toContain("data-cky-banner");
    expect(error).toHaveBeenCalledTimes(1);
    expect(error.mock.calls[0]?.[0]).toMatch(/loadConsent\(config\)/);
  });
});
