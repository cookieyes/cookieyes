import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * `getServerConsent` and `getServerRegion` read the request Start is handling. Start's request
 * module needs a live request, so it is mocked here; the real app's loaders, server functions,
 * server routes and middleware call them in `ssr.browser.test.ts`.
 */

const request = { headers: new Headers() };

vi.mock("@tanstack/react-start/server-only", () => ({}));
vi.mock("@tanstack/react-start/server", () => ({ getRequest: () => request }));

const { getServerConsent, getServerRegion } = await import("../server-helpers.js");

const CONSENT = encodeURIComponent(
  [
    "consentid:abc",
    "consent:yes",
    "action:yes",
    "necessary:yes",
    "functional:yes",
    "analytics:yes",
    "performance:no",
    "advertisement:no",
    "lastRenewedDate:1700000000000",
  ].join(","),
);

beforeEach(() => {
  request.headers = new Headers();
});

describe("getServerConsent", () => {
  it("returns null for a visitor who has not chosen", async () => {
    await expect(getServerConsent()).resolves.toBeNull();
    request.headers.set("cookie", "session=abc");
    await expect(getServerConsent({ regulation: "GDPR" })).resolves.toBeNull();
  });

  it("returns the saved decision among other cookies", async () => {
    request.headers.set("cookie", `session=abc; cookieyes-consent=${CONSENT}; _ga=GA1.1.1`);
    const snapshot = await getServerConsent({ regulation: "GDPR" });
    expect(snapshot?.hasActed).toBe(true);
    expect(snapshot?.categories.analytics).toBe(true);
    expect(snapshot?.categories.advertisement).toBe(false);
  });

  it("passes the taxonomy through, so a decision made against another one reads as none", async () => {
    request.headers.set("cookie", `cookieyes-consent=${CONSENT}`);
    const snapshot = await getServerConsent({
      categories: [{ id: "essential", required: true }, { id: "marketing" }],
    });
    expect(snapshot).toBeNull();
  });
});

describe("getServerRegion", () => {
  it("reads the region and the header that gave it from the Vercel headers", async () => {
    request.headers.set("x-vercel-ip-country", "US");
    request.headers.set("x-vercel-ip-country-region", "CA");
    request.headers.set("sec-gpc", "1");
    await expect(getServerRegion()).resolves.toEqual({
      region: "US-CA",
      drivingSignal: { header: "x-vercel-ip-country-region", value: "CA" },
      gpc: true,
      forcedRegion: undefined,
    });
  });

  it("falls back to the Cloudflare country header", async () => {
    request.headers.set("cf-ipcountry", "DE");
    const info = await getServerRegion();
    expect(info.region).toBe("DE");
    expect(info.drivingSignal).toEqual({ header: "cf-ipcountry", value: "DE" });
    expect(info.gpc).toBe(false);
  });

  it("ignores a region header value that is not a short region code", async () => {
    request.headers.set("x-vercel-ip-country", "US");
    request.headers.set("x-vercel-ip-country-region", "<script>");
    const info = await getServerRegion();
    expect(info.drivingSignal).toEqual({ header: "x-vercel-ip-country", value: "US" });
  });

  it("ignores a country header value that is not a short region code", async () => {
    request.headers.set("cf-ipcountry", "not-a-country");
    const info = await getServerRegion();
    expect(info.drivingSignal).toBeUndefined();
  });

  it("reports a region and a driving signal that agree when one geo header is malformed", async () => {
    request.headers.set("x-vercel-ip-country", "US");
    request.headers.set("x-vercel-ip-country-region", "<script>");
    const info = await getServerRegion();
    expect(info.region).toBe("US");
    expect(info.drivingSignal).toEqual({ header: "x-vercel-ip-country", value: "US" });
  });

  it("reports no region when no known geo header is present", async () => {
    const info = await getServerRegion();
    expect(info.region).toBeUndefined();
    expect(info.drivingSignal).toBeUndefined();
  });

  it("reports the DevTools region cookie on the dev server only", async () => {
    request.headers.set("cookie", "__cyd_region=US-CA");
    expect((await getServerRegion()).forcedRegion).toBe("US-CA");
    vi.stubEnv("DEV", false);
    expect((await getServerRegion()).forcedRegion).toBeUndefined();
    vi.unstubAllEnvs();
  });
});
