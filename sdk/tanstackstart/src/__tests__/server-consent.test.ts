import { afterEach, describe, expect, it, vi } from "vitest";
import { _readRequestConsent } from "../server-consent.js";

afterEach(() => vi.unstubAllEnvs());

const DECIDED =
  "consentid:abc,consent:yes,action:yes,tax:2fbx48,necessary:yes,functional:no," +
  "analytics:yes,performance:no,advertisement:no,lastRenewedDate:1794396793816";

describe("_readRequestConsent", () => {
  it("reads a saved decision and the geo region from the request", () => {
    const state = _readRequestConsent(
      new Headers({ cookie: `cookieyes-consent=${DECIDED}`, "x-vercel-ip-country": "DE" }),
      { mode: "cookie-only", region: {} },
    );
    expect(state.read).toBe(true);
    expect(state.region).toBe("DE");
    expect(state.initialConsent?.categories.analytics).toBe(true);
  });

  it("drops a malformed geo header value instead of carrying it into the request state", () => {
    const headers = new Headers({
      "x-vercel-ip-country": "US",
      "x-vercel-ip-country-region": "<script>",
      "cf-ipcountry": "not-a-country",
    });
    expect(_readRequestConsent(headers, { mode: "cookie-only" }).region).toBe("US");
    const spoofed = new Headers({ "cf-ipcountry": "x".repeat(200) });
    expect(_readRequestConsent(spoofed, { mode: "cookie-only" }).region).toBeUndefined();
  });

  it("returns no decision for a first-time visitor", () => {
    const state = _readRequestConsent(new Headers(), { mode: "cookie-only", regulation: "GDPR" });
    expect(state).toEqual({
      read: true,
      initialConsent: null,
      region: undefined,
      forcedRegion: undefined,
    });
  });

  it("honours the DevTools region cookie outside production", () => {
    const state = _readRequestConsent(new Headers({ cookie: "__cyd_region=US-CA" }), {
      mode: "cookie-only",
    });
    expect(state.forcedRegion).toBe("US-CA");
  });

  it("ignores the DevTools region cookie in a production build", () => {
    vi.stubEnv("DEV", false);
    const state = _readRequestConsent(new Headers({ cookie: "__cyd_region=US-CA" }), {
      mode: "cookie-only",
    });
    expect(state.forcedRegion).toBeUndefined();
  });

  it("ignores a DevTools region cookie that is not a region code", () => {
    const state = _readRequestConsent(new Headers({ cookie: "__cyd_region=%3Cscript%3E" }), {
      mode: "cookie-only",
    });
    expect(state.forcedRegion).toBeUndefined();
  });

  it("reads the decision under the regulation the region maps to", () => {
    const ccpa =
      "consentid:abc,consent:yes,action:yes,tax:2fbx48,necessary:yes,functional:no," +
      "analytics:yes,performance:no,advertisement:no,lastRenewedDate:1794396793816";
    const state = _readRequestConsent(
      new Headers({
        cookie: `cookieyes-consent=${ccpa}`,
        "x-vercel-ip-country": "US",
        "x-vercel-ip-country-region": "CA",
      }),
      { mode: "cookie-only", region: { map: { "US-CA": "CCPA" } } },
    );
    expect(state.region).toBe("US-CA");
  });

  it("ignores a malformed DevTools region cookie", () => {
    const state = _readRequestConsent(new Headers({ cookie: "__cyd_region=%E0%A4%A" }), {
      mode: "cookie-only",
    });
    expect(state.forcedRegion).toBeUndefined();
  });
});
