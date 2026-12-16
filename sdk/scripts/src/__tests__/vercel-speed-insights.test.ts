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
const REPORT = { type: "vital" as const, url: "https://example.com/" };

// The module is per page, so each test gets a fresh one: a fresh page load.
let mod: typeof import("../vercel-speed-insights.js");

beforeEach(async () => {
  vi.resetModules();
  mod = await import("../vercel-speed-insights.js");
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("speedInsightsBeforeSend", () => {
  it("drops every report before the category is granted", async () => {
    runIntegrations([mod.vercelSpeedInsights()], makeHost().host);
    await flush();
    expect(mod.speedInsightsBeforeSend(REPORT)).toBeNull();
  });

  it("returns the same report once the performance category is granted", async () => {
    runIntegrations([mod.vercelSpeedInsights()], makeHost({ performance: true }).host);
    await flush();
    expect(mod.speedInsightsBeforeSend(REPORT)).toBe(REPORT);
  });

  it("does not open for the analytics category", async () => {
    runIntegrations([mod.vercelSpeedInsights()], makeHost({ analytics: true }).host);
    await flush();
    expect(mod.speedInsightsBeforeSend(REPORT)).toBeNull();
  });

  it("sends after a grant made later in the visit", async () => {
    const ctl = makeHost();
    runIntegrations([mod.vercelSpeedInsights()], ctl.host);
    await flush();
    ctl.set("performance", true);
    await flush();
    expect(mod.speedInsightsBeforeSend(REPORT)).toBe(REPORT);
  });

  it("drops at once after a withdrawal and stays closed when the visitor accepts again", async () => {
    const ctl = makeHost({ performance: true });
    runIntegrations([mod.vercelSpeedInsights()], ctl.host);
    await flush();
    ctl.set("performance", false);
    expect(mod.speedInsightsBeforeSend(REPORT)).toBeNull();
    ctl.set("performance", true);
    await flush();
    expect(mod.speedInsightsBeforeSend(REPORT)).toBeNull();
  });

  it("stays closed after a withdrawal even when the SDK is started again on the page", async () => {
    const ctl = makeHost({ performance: true });
    const runner = runIntegrations([mod.vercelSpeedInsights()], ctl.host);
    await flush();
    ctl.set("performance", false);
    runner.stop();
    runIntegrations([mod.vercelSpeedInsights()], makeHost({ performance: true }).host);
    await flush();
    expect(mod.speedInsightsBeforeSend(REPORT)).toBeNull();
  });

  it("opens again on the next page load after a withdrawal", async () => {
    const ctl = makeHost({ performance: true });
    runIntegrations([mod.vercelSpeedInsights()], ctl.host);
    await flush();
    ctl.set("performance", false);
    vi.resetModules();
    mod = await import("../vercel-speed-insights.js");
    runIntegrations([mod.vercelSpeedInsights()], makeHost({ performance: true }).host);
    await flush();
    expect(mod.speedInsightsBeforeSend(REPORT)).toBe(REPORT);
  });

  it("reads consent when the report is sent, not when the integration last heard of a change", async () => {
    const ctl = makeHost({ performance: true });
    runIntegrations([mod.vercelSpeedInsights()], ctl.host);
    await flush();
    // Committed consent can change before the engine tells the integration,
    // as when it is withdrawn while setup is still pending.
    ctl.consent.performance = false;
    expect(mod.speedInsightsBeforeSend(REPORT)).toBeNull();
  });

  it("drops once the runner is stopped", async () => {
    const runner = runIntegrations(
      [mod.vercelSpeedInsights()],
      makeHost({ performance: true }).host,
    );
    await flush();
    runner.stop();
    expect(mod.speedInsightsBeforeSend(REPORT)).toBeNull();
  });

  it("keeps sending when the SDK is restarted with consent still granted", async () => {
    const runner = runIntegrations(
      [mod.vercelSpeedInsights()],
      makeHost({ performance: true }).host,
    );
    await flush();
    runner.stop();
    runIntegrations([mod.vercelSpeedInsights()], makeHost({ performance: true }).host);
    await flush();
    expect(mod.speedInsightsBeforeSend(REPORT)).toBe(REPORT);
  });

  it("keeps sending when a runner stopped while loading is torn down after its replacement", async () => {
    const old = runIntegrations([mod.vercelSpeedInsights()], makeHost({ performance: true }).host);
    old.stop();
    runIntegrations([mod.vercelSpeedInsights()], makeHost({ performance: true }).host);
    await flush();
    expect(mod.speedInsightsBeforeSend(REPORT)).toBe(REPORT);
  });

  it("follows a custom category", async () => {
    const ctl = makeHost({ performance: true });
    runIntegrations([mod.vercelSpeedInsights({ category: "analytics" })], ctl.host);
    await flush();
    expect(mod.speedInsightsBeforeSend(REPORT)).toBeNull();
    ctl.set("analytics", true);
    await flush();
    expect(mod.speedInsightsBeforeSend(REPORT)).toBe(REPORT);
  });

  it("lets the site's own beforeSend change a report only with consent", async () => {
    const ctl = makeHost({ performance: true });
    runIntegrations([mod.vercelSpeedInsights()], ctl.host);
    await flush();
    const redact = (data: typeof REPORT) => ({ ...data, url: "https://example.com/redacted" });
    const beforeSend = (data: typeof REPORT) => mod.speedInsightsBeforeSend(data) && redact(data);
    expect(beforeSend(REPORT)?.url).toBe("https://example.com/redacted");
    ctl.set("performance", false);
    expect(beforeSend(REPORT)).toBeNull();
  });

  it("warns once in development when vercelSpeedInsights() was never added", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(mod.speedInsightsBeforeSend(REPORT)).toBeNull();
    expect(mod.speedInsightsBeforeSend(REPORT)).toBeNull();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain("vercelSpeedInsights()");
  });

  it("does not warn when the visitor simply has not granted the category", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    runIntegrations([mod.vercelSpeedInsights()], makeHost().host);
    await flush();
    mod.speedInsightsBeforeSend(REPORT);
    expect(warn).not.toHaveBeenCalled();
  });
});
