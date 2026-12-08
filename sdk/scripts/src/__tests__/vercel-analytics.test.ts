import { type IntegrationHost, type RegionDecision, runIntegrations } from "@cookieyes/core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const REGION: RegionDecision = {
  region: undefined,
  regulation: "DEFAULT",
  source: "manual",
  confidence: "high",
};

function makeHost(initial: Record<string, boolean> = {}) {
  const consent: Record<string, boolean> = { ...initial };
  const subs = new Set<() => void>();
  const host: IntegrationHost = {
    granted: (c) => consent[c] === true,
    subscribe: (fn) => {
      subs.add(fn);
      return () => subs.delete(fn);
    },
    region: REGION,
  };
  return {
    host,
    consent,
    set(category: string, value: boolean) {
      consent[category] = value;
      for (const fn of [...subs]) fn();
    },
  };
}

const flush = () => new Promise((r) => setTimeout(r, 0));
const PAGEVIEW = { type: "pageview" as const, url: "https://example.com/" };

// The module is per page, so each test gets a fresh one.
let mod: typeof import("../vercel-analytics.js");

beforeEach(async () => {
  vi.resetModules();
  mod = await import("../vercel-analytics.js");
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("vercelBeforeSend", () => {
  it("drops every event before the category is granted", async () => {
    runIntegrations([mod.vercelAnalytics()], makeHost().host);
    await flush();
    expect(mod.vercelBeforeSend(PAGEVIEW)).toBeNull();
  });

  it("returns the same event once the category is granted", async () => {
    runIntegrations([mod.vercelAnalytics()], makeHost({ analytics: true }).host);
    await flush();
    expect(mod.vercelBeforeSend(PAGEVIEW)).toBe(PAGEVIEW);
  });

  it("sends after a grant made later in the visit", async () => {
    const ctl = makeHost();
    runIntegrations([mod.vercelAnalytics()], ctl.host);
    await flush();
    ctl.set("analytics", true);
    await flush();
    expect(mod.vercelBeforeSend(PAGEVIEW)).toBe(PAGEVIEW);
  });

  it("drops at once after a withdrawal and sends again after a new grant", async () => {
    const ctl = makeHost({ analytics: true });
    runIntegrations([mod.vercelAnalytics()], ctl.host);
    await flush();
    ctl.set("analytics", false);
    expect(mod.vercelBeforeSend(PAGEVIEW)).toBeNull();
    ctl.set("analytics", true);
    expect(mod.vercelBeforeSend(PAGEVIEW)).toBe(PAGEVIEW);
  });

  it("reads consent when the event is sent, not when the integration last heard of a change", async () => {
    const ctl = makeHost({ analytics: true });
    runIntegrations([mod.vercelAnalytics()], ctl.host);
    await flush();
    // Committed consent can change before the engine tells the integration,
    // as when it is withdrawn while setup is still pending.
    ctl.consent.analytics = false;
    expect(mod.vercelBeforeSend(PAGEVIEW)).toBeNull();
  });

  it("drops once the runner is stopped", async () => {
    const runner = runIntegrations([mod.vercelAnalytics()], makeHost({ analytics: true }).host);
    await flush();
    runner.stop();
    expect(mod.vercelBeforeSend(PAGEVIEW)).toBeNull();
  });

  it("keeps sending when a runner stopped while loading is torn down after its replacement", async () => {
    const old = runIntegrations([mod.vercelAnalytics()], makeHost({ analytics: true }).host);
    old.stop();
    runIntegrations([mod.vercelAnalytics()], makeHost({ analytics: true }).host);
    await flush();
    expect(mod.vercelBeforeSend(PAGEVIEW)).toBe(PAGEVIEW);
  });

  it("follows a custom category", async () => {
    const ctl = makeHost({ analytics: true });
    runIntegrations([mod.vercelAnalytics({ category: "statistics" })], ctl.host);
    await flush();
    expect(mod.vercelBeforeSend(PAGEVIEW)).toBeNull();
    ctl.set("statistics", true);
    await flush();
    expect(mod.vercelBeforeSend(PAGEVIEW)).toBe(PAGEVIEW);
  });

  it("lets the site's own beforeSend change an event only with consent", async () => {
    const ctl = makeHost({ analytics: true });
    runIntegrations([mod.vercelAnalytics()], ctl.host);
    await flush();
    const redact = (event: typeof PAGEVIEW) => ({ ...event, url: "https://example.com/redacted" });
    const beforeSend = (event: typeof PAGEVIEW) => mod.vercelBeforeSend(event) && redact(event);
    expect(beforeSend(PAGEVIEW)?.url).toBe("https://example.com/redacted");
    ctl.set("analytics", false);
    expect(beforeSend(PAGEVIEW)).toBeNull();
  });

  it("warns once in development when vercelAnalytics() was never added", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(mod.vercelBeforeSend(PAGEVIEW)).toBeNull();
    expect(mod.vercelBeforeSend(PAGEVIEW)).toBeNull();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain("vercelAnalytics()");
  });

  it("does not warn when the visitor simply has not granted the category", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    runIntegrations([mod.vercelAnalytics()], makeHost().host);
    await flush();
    mod.vercelBeforeSend(PAGEVIEW);
    expect(warn).not.toHaveBeenCalled();
  });
});
