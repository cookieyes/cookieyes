import {
  type Integration,
  type IntegrationHost,
  type RegionDecision,
  runIntegrations,
  type SetupCtx,
  type SilenceControl,
} from "@cookieyes/core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const REGION: RegionDecision = {
  region: undefined,
  regulation: "DEFAULT",
  source: "manual",
  confidence: "high",
};

function makeHost(initial: Record<string, boolean> = {}, region: RegionDecision = REGION) {
  const consent: Record<string, boolean> = { ...initial };
  const subs = new Set<() => void>();
  const host: IntegrationHost = {
    granted: (c) => consent[c] === true,
    subscribe: (fn) => {
      subs.add(fn);
      return () => subs.delete(fn);
    },
    region,
  };
  return {
    host,
    set(category: string, value: boolean) {
      consent[category] = value;
      for (const fn of [...subs]) fn();
    },
  };
}

type Rdt = ((...args: unknown[]) => void) & {
  callQueue?: unknown[][] | undefined;
  sendEvent?: ((...args: unknown[]) => void) | undefined;
};
const w = window as unknown as { rdt?: Rdt | undefined };

const PIXEL = "a2_test123";
const flush = () => new Promise((r) => setTimeout(r, 0));
const el = () => document.getElementById("cky-reddit-pixel") as HTMLScriptElement | null;
const fireError = () => el()?.dispatchEvent(new Event("error"));

// What Reddit's pixel.js does when it runs: it adds `sendEvent` to whatever
// `window.rdt` is, then sends the queued calls. Without a queue it throws there
// and starts nothing.
let sent: unknown[][];
function scriptRuns() {
  const rdt = w.rdt;
  if (rdt) {
    rdt.sendEvent = (...args) => {
      sent.push(args);
    };
    for (const call of rdt.callQueue?.splice(0) ?? []) sent.push(call);
  }
  el()?.dispatchEvent(new Event("load"));
}

const INIT_OPTIONS = { optOut: false, useDecimalCurrencyValues: true };
const INIT = ["init", PIXEL, INIT_OPTIONS];
const PAGE_VISIT = ["track", "PageVisit"];

// The module is per page, so each test gets a fresh one.
let mod: typeof import("../reddit-pixel.js");

beforeEach(async () => {
  vi.resetModules();
  mod = await import("../reddit-pixel.js");
  document.head.innerHTML = "";
  sent = [];
  w.rdt = undefined;
  for (const name of ["_rdt_uuid", "_rdt_cid", "_rdt_em", "_rdt_pn", "keep"]) {
    document.cookie = `${name}=; max-age=0; path=/`;
  }
  sessionStorage.clear();
});
afterEach(() => {
  vi.restoreAllMocks();
});

/** Granted and loaded. */
async function loaded(config: Partial<Parameters<typeof mod.redditPixel>[0]> = {}) {
  const ctl = makeHost({ advertisement: true });
  const runner = runIntegrations([mod.redditPixel({ pixelId: PIXEL, ...config })], ctl.host);
  await flush();
  scriptRuns();
  await flush();
  sent = [];
  return { ...ctl, runner };
}

/** What the pixel stores on this site, plus one unrelated cookie and key. */
function pixelStored() {
  for (const name of ["_rdt_uuid", "_rdt_cid", "_rdt_em", "_rdt_pn"]) {
    document.cookie = `${name}=x; path=/`;
  }
  document.cookie = "keep=1; path=/";
  sessionStorage.setItem("_rdt_cfg", "{}");
  sessionStorage.setItem("keep", "1");
}

describe("redditPixel()", () => {
  it("loads nothing and sets no global before consent", async () => {
    const { host } = makeHost();
    runIntegrations([mod.redditPixel({ pixelId: PIXEL })], host);
    await flush();
    expect(el()).toBeNull();
    expect(w.rdt).toBeUndefined();
  });

  it("queues init and a page visit on grant and loads pixel.js once (loading, then active)", async () => {
    const { host, set } = makeHost();
    const runner = runIntegrations([mod.redditPixel({ pixelId: ` ${PIXEL} ` })], host);
    set("advertisement", true);
    await flush();
    expect(el()?.src).toBe("https://www.redditstatic.com/ads/pixel.js");
    expect(runner.status()["reddit-pixel"]).toBe("loading");

    scriptRuns();
    await flush();
    await flush();
    expect(sent).toEqual([INIT, PAGE_VISIT]);
    expect(document.querySelectorAll("script")).toHaveLength(1);
    expect(runner.status()["reddit-pixel"]).toBe("active");
  });

  it("sends no page visit with autoPageVisit: false", async () => {
    const { host } = makeHost({ advertisement: true });
    runIntegrations([mod.redditPixel({ pixelId: PIXEL, autoPageVisit: false })], host);
    await flush();
    scriptRuns();
    expect(sent).toEqual([INIT]);
  });

  it("on withdrawal turns the cookies off, drops every rdt call and deletes what the pixel stored", async () => {
    const { set, runner } = await loaded();
    pixelStored();
    set("advertisement", false);

    expect(sent).toEqual([["disableFirstPartyCookies"]]);
    expect(w.rdt?.sendEvent).toBeUndefined();
    w.rdt?.("track", "Purchase");
    expect(sent).toHaveLength(1);
    expect(document.cookie).toBe("keep=1");
    expect(sessionStorage.getItem("_rdt_cfg")).toBeNull();
    expect(sessionStorage.getItem("keep")).toBe("1");
    expect(runner.status()["reddit-pixel"]).toBe("silenced");
  });

  it("on re-grant puts the real rdt back and turns the cookies on, without a second copy or page visit", async () => {
    const { set, runner } = await loaded();
    set("advertisement", false);
    set("advertisement", true);

    w.rdt?.("track", "Lead");
    expect(sent).toEqual([
      ["disableFirstPartyCookies"],
      ["enableFirstPartyCookies"],
      ["track", "Lead"],
    ]);
    expect(document.querySelectorAll("script")).toHaveLength(1);
    expect(runner.status()["reddit-pixel"]).toBe("active");
  });

  it("keeps the cookies when the SDK restarts with consent still granted, and loads no second copy", async () => {
    const { runner, host } = await loaded();
    pixelStored();
    runner.stop();
    expect(document.cookie).toContain("_rdt_uuid=x");
    expect(sent).toEqual([]);

    const next = runIntegrations([mod.redditPixel({ pixelId: PIXEL })], host);
    await flush();
    await flush();
    expect(next.status()["reddit-pixel"]).toBe("active");
    expect(document.querySelectorAll("script")).toHaveLength(1);
    mod.redditTrack("Lead");
    expect(sent).toEqual([["track", "Lead", {}]]);
  });

  it("keeps tracking on when the SDK restarts while the script is still loading", async () => {
    const { host } = makeHost({ advertisement: true });
    const first = runIntegrations([mod.redditPixel({ pixelId: PIXEL })], host);
    await flush();
    first.stop();
    const next = runIntegrations([mod.redditPixel({ pixelId: PIXEL })], host);
    await flush();
    scriptRuns();
    await flush();
    await flush();

    expect(next.status()["reddit-pixel"]).toBe("active");
    expect(sent).toEqual([INIT, PAGE_VISIT]);
    mod.redditTrack("Lead");
    expect(sent).toHaveLength(3);
  });

  it("sends nothing when consent is withdrawn while the script is still loading", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const { host, set } = makeHost({ advertisement: true });
    const runner = runIntegrations([mod.redditPixel({ pixelId: PIXEL })], host);
    await flush();
    mod.redditTrack("Lead");
    set("advertisement", false);
    mod.redditTrack("Purchase");
    w.rdt?.("track", "SignUp");
    scriptRuns();
    await flush();
    await flush();

    expect(sent).toEqual([]);
    expect(runner.status()["reddit-pixel"]).toBe("silenced");
  });

  it("sends nothing when consent is withdrawn before setup even runs", async () => {
    const { host, set } = makeHost();
    const runner = runIntegrations([mod.redditPixel({ pixelId: PIXEL })], host);
    set("advertisement", true);
    set("advertisement", false);
    await flush();
    scriptRuns();
    await flush();
    await flush();
    expect(sent).toEqual([]);
    expect(runner.status()["reddit-pixel"]).toBe("silenced");
  });

  it("keeps the queued calls when consent comes back while the script is still loading", async () => {
    const { host, set } = makeHost({ advertisement: true });
    const runner = runIntegrations([mod.redditPixel({ pixelId: PIXEL })], host);
    await flush();
    set("advertisement", false);
    set("advertisement", true);
    scriptRuns();
    await flush();
    await flush();
    expect(sent).toEqual([INIT, PAGE_VISIT]);
    expect(runner.status()["reddit-pixel"]).toBe("active");
  });

  it("goes to error when the script fails, removes its queue, and queues init once on the retry", async () => {
    const { host, set } = makeHost({ advertisement: true });
    const runner = runIntegrations([mod.redditPixel({ pixelId: PIXEL })], host);
    await flush();
    fireError();
    await flush();
    expect(runner.status()["reddit-pixel"]).toBe("error");
    expect(el()).toBeNull();
    expect(w.rdt).toBeUndefined();

    set("advertisement", true);
    await flush();
    expect(runner.status()["reddit-pixel"]).toBe("loading");
    scriptRuns();
    expect(sent).toEqual([INIT, PAGE_VISIT]);
  });

  it("leaves an rdt the site already had when the script fails to load", async () => {
    const own: Rdt = () => {};
    w.rdt = own;
    const { host } = makeHost({ advertisement: true });
    runIntegrations([mod.redditPixel({ pixelId: PIXEL })], host);
    await flush();
    fireError();
    await flush();
    expect(w.rdt).toBe(own);
  });

  it("does not load with an empty pixel id", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const { host } = makeHost({ advertisement: true });
    runIntegrations([mod.redditPixel({ pixelId: " " })], host);
    await flush();
    expect(el()).toBeNull();
    expect(error).toHaveBeenCalledTimes(1);
  });

  it("resolves setup, silence and resume without touching the DOM when there is no window", async () => {
    vi.stubGlobal("window", undefined);
    try {
      const integration: Integration = mod.redditPixel({ pixelId: PIXEL });
      const ctx: SetupCtx = {
        granted: () => false,
        onConsentChange: () => () => {},
        region: REGION,
      };
      const control = (await integration.setup(ctx)) as SilenceControl;
      expect(() => control.silence()).not.toThrow();
      expect(() => control.resume()).not.toThrow();
    } finally {
      vi.unstubAllGlobals();
    }
    expect(el()).toBeNull();
  });
});

describe("redditPixel() limitedDataUse", () => {
  async function initOptions(
    config: Partial<Parameters<typeof mod.redditPixel>[0]>,
    region: Partial<RegionDecision>,
  ) {
    const { host } = makeHost({ advertisement: true }, { ...REGION, ...region });
    runIntegrations([mod.redditPixel({ pixelId: PIXEL, ...config })], host);
    await flush();
    scriptRuns();
    return sent[0]?.[2];
  }

  it("is on for a CCPA visitor, with the country and state when the region is known", async () => {
    expect(await initOptions({}, { regulation: "CCPA", region: "us-ca" })).toEqual({
      ...INIT_OPTIONS,
      dpm: "LDU",
      dpcc: "US",
      dprc: "US-CA",
    });
  });

  it("sends only the country when the region has no state, and neither when it is unknown", async () => {
    expect(await initOptions({}, { regulation: "CCPA", region: "US" })).toEqual({
      ...INIT_OPTIONS,
      dpm: "LDU",
      dpcc: "US",
    });
    sent = [];
    document.head.innerHTML = "";
    w.rdt = undefined;
    expect(await initOptions({}, { regulation: "CCPA" })).toEqual({ ...INIT_OPTIONS, dpm: "LDU" });
  });

  it("is off elsewhere, and the option forces it either way", async () => {
    expect(await initOptions({}, { regulation: "GDPR", region: "DE" })).toEqual(INIT_OPTIONS);
    sent = [];
    document.head.innerHTML = "";
    w.rdt = undefined;
    expect(await initOptions({ limitedDataUse: false }, { regulation: "CCPA" })).toEqual(
      INIT_OPTIONS,
    );
    sent = [];
    document.head.innerHTML = "";
    w.rdt = undefined;
    expect(await initOptions({ limitedDataUse: true }, { regulation: "GDPR" })).toEqual({
      ...INIT_OPTIONS,
      dpm: "LDU",
    });
  });
});

describe("redditPixel() reloadOnRevoke", () => {
  let reload: ReturnType<typeof vi.fn>;
  let originalLocation: Location;

  beforeEach(() => {
    reload = vi.fn();
    originalLocation = window.location;
    // jsdom's location.reload is non-configurable, so replace the whole object.
    delete (window as unknown as { location?: Location }).location;
    (window as unknown as { location: unknown }).location = { ...originalLocation, reload };
  });
  afterEach(() => {
    (window as unknown as { location: Location }).location = originalLocation;
  });

  it("reloads on withdrawal when enabled, after cleaning up", async () => {
    const { set } = await loaded({ reloadOnRevoke: true });
    pixelStored();
    set("advertisement", false);
    expect(reload).toHaveBeenCalledTimes(1);
    expect(sessionStorage.getItem("_rdt_cfg")).toBeNull();
  });

  it("does not reload by default", async () => {
    const { set } = await loaded();
    set("advertisement", false);
    expect(reload).not.toHaveBeenCalled();
  });

  it("does not reload when the SDK is torn down with consent still granted", async () => {
    const { runner } = await loaded({ reloadOnRevoke: true });
    runner.stop();
    expect(reload).not.toHaveBeenCalled();
  });
});

describe("redditTrack()", () => {
  it("does nothing before consent, with one warning in development", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { host } = makeHost();
    runIntegrations([mod.redditPixel({ pixelId: PIXEL })], host);
    await flush();
    mod.redditTrack("Purchase");
    mod.redditTrack("Purchase");
    expect(w.rdt).toBeUndefined();
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("waits in Reddit's queue while the script loads, then is sent", async () => {
    const { host } = makeHost({ advertisement: true });
    runIntegrations([mod.redditPixel({ pixelId: PIXEL })], host);
    await flush();
    mod.redditTrack("Purchase", { value: 19.99, currency: "USD", conversionId: "order-1" });
    expect(sent).toEqual([]);
    scriptRuns();
    expect(sent).toEqual([
      INIT,
      PAGE_VISIT,
      ["track", "Purchase", { value: 19.99, currency: "USD", conversionId: "order-1" }],
    ]);
  });

  it("sends Reddit's exact call once loaded, custom events included", async () => {
    await loaded();
    mod.redditTrack("PageVisit");
    mod.redditTrack("Custom", { customEventName: "Newsletter" });
    expect(sent).toEqual([
      ["track", "PageVisit", {}],
      ["track", "Custom", { customEventName: "Newsletter" }],
    ]);
  });

  it("is dropped while consent is withdrawn and works again after a re-grant", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { set } = await loaded();
    set("advertisement", false);
    mod.redditTrack("Lead");
    expect(sent).toEqual([["disableFirstPartyCookies"]]);
    expect(warn).toHaveBeenCalledTimes(1);

    set("advertisement", true);
    mod.redditTrack("Lead");
    expect(sent).toEqual([
      ["disableFirstPartyCookies"],
      ["enableFirstPartyCookies"],
      ["track", "Lead", {}],
    ]);
  });

  it("does not throw when there is no window", () => {
    vi.stubGlobal("window", undefined);
    try {
      expect(() => mod.redditTrack("Lead")).not.toThrow();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
