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

type Twq = ((...args: unknown[]) => void) & {
  queue?: unknown[][] | undefined;
  exe?: ((...args: unknown[]) => void) | undefined;
};
const w = window as unknown as { twq?: Twq | undefined };

const PIXEL = "o1abc";
const flush = () => new Promise((r) => setTimeout(r, 0));
const el = () => document.getElementById("cky-x-pixel") as HTMLScriptElement | null;
const fireError = () => el()?.dispatchEvent(new Event("error"));

// What X's uwt.js does when it runs: it adds `exe` to whatever `window.twq` is,
// then sends the queued calls. Without a queue it throws there and starts nothing.
let sent: unknown[][];
function scriptRuns() {
  const twq = w.twq;
  if (twq?.queue) {
    twq.exe = (...args) => {
      sent.push(args);
    };
    for (const call of twq.queue.splice(0)) sent.push(call);
  }
  el()?.dispatchEvent(new Event("load"));
}

const CONFIG = ["config", PIXEL];
const COOKIES = ["_twclid", "_twpid", "_twsid"];

/** What the pixel stores on this site, plus one unrelated cookie. */
function pixelStored() {
  for (const name of COOKIES) document.cookie = `${name}=x; path=/`;
  document.cookie = "keep=1; path=/";
}

// The module is per page, so each test gets a fresh one. Its page listeners are
// removed after each test, so an earlier test's module cannot act on a later one.
let mod: typeof import("../x-pixel.js");
let listeners: [string, EventListenerOrEventListenerObject][];

beforeEach(async () => {
  vi.resetModules();
  mod = await import("../x-pixel.js");
  document.head.innerHTML = "";
  sent = [];
  w.twq = undefined;
  for (const name of [...COOKIES, "keep"]) document.cookie = `${name}=; max-age=0; path=/`;
  listeners = [];
  const add = window.addEventListener.bind(window);
  vi.spyOn(window, "addEventListener").mockImplementation((type, fn, options) => {
    listeners.push([type, fn]);
    add(type, fn, options);
  });
});
afterEach(() => {
  for (const [type, fn] of listeners) window.removeEventListener(type, fn);
  vi.restoreAllMocks();
});

/** Granted and loaded. */
async function loaded(config: Partial<Parameters<typeof mod.xPixel>[0]> = {}) {
  const ctl = makeHost({ advertisement: true });
  const runner = runIntegrations([mod.xPixel({ pixelId: PIXEL, ...config })], ctl.host);
  await flush();
  scriptRuns();
  await flush();
  sent = [];
  return { ...ctl, runner };
}

describe("xPixel()", () => {
  it("loads nothing and sets no global before consent", async () => {
    const { host } = makeHost();
    runIntegrations([mod.xPixel({ pixelId: PIXEL })], host);
    await flush();
    expect(el()).toBeNull();
    expect(w.twq).toBeUndefined();
  });

  it("queues config on grant and loads uwt.js once (loading, then active)", async () => {
    const { host, set } = makeHost();
    const runner = runIntegrations([mod.xPixel({ pixelId: ` ${PIXEL} ` })], host);
    set("advertisement", true);
    await flush();
    expect(el()?.src).toBe("https://static.ads-twitter.com/uwt.js");
    expect(runner.status()["x-pixel"]).toBe("loading");

    scriptRuns();
    await flush();
    await flush();
    expect(sent).toEqual([CONFIG]);
    expect(document.querySelectorAll("script")).toHaveLength(1);
    expect(runner.status()["x-pixel"]).toBe("active");
  });

  it("configures every pixel id in the list", async () => {
    const { host } = makeHost({ advertisement: true });
    runIntegrations([mod.xPixel({ pixelId: [PIXEL, " o2def "] })], host);
    await flush();
    scriptRuns();
    expect(sent).toEqual([CONFIG, ["config", "o2def"]]);
  });

  it("hides the page address before config, and loads from scriptUrl when given", async () => {
    const { host } = makeHost({ advertisement: true });
    runIntegrations(
      [
        mod.xPixel({
          pixelId: PIXEL,
          hidePageLocation: true,
          scriptUrl: "https://proxy.example.com/uwt.js",
        }),
      ],
      host,
    );
    await flush();
    expect(el()?.src).toBe("https://proxy.example.com/uwt.js");
    scriptRuns();
    expect(sent).toEqual([["set", { hide_page_location: true }], CONFIG]);
  });

  it("on withdrawal drops every twq call and deletes the pixel's cookies", async () => {
    const { set, runner } = await loaded();
    pixelStored();
    set("advertisement", false);

    expect(w.twq?.exe).toBeUndefined();
    w.twq?.("event", "tw-o1abc-ev1", {});
    expect(sent).toEqual([]);
    expect(document.cookie).toBe("keep=1");
    expect(runner.status()["x-pixel"]).toBe("silenced");
  });

  it("after a withdrawal deletes the cookies the script writes again when the page is hidden or left", async () => {
    const { set } = await loaded();
    set("advertisement", false);

    pixelStored();
    document.dispatchEvent(new Event("visibilitychange", { bubbles: true }));
    expect(document.cookie).toBe("keep=1");

    pixelStored();
    window.dispatchEvent(new Event("pagehide"));
    expect(document.cookie).toBe("keep=1");

    // After a re-grant the cookies are the pixel's to keep again.
    set("advertisement", true);
    pixelStored();
    window.dispatchEvent(new Event("pagehide"));
    expect(document.cookie).toContain("_twpid=x");
  });

  it("on re-grant puts the real twq back, without a second copy or a second config", async () => {
    const { set, runner } = await loaded();
    set("advertisement", false);
    set("advertisement", true);

    w.twq?.("event", "tw-o1abc-ev1", {});
    expect(sent).toEqual([["event", "tw-o1abc-ev1", {}]]);
    expect(document.querySelectorAll("script")).toHaveLength(1);
    expect(runner.status()["x-pixel"]).toBe("active");
  });

  it("keeps the cookies when the SDK restarts with consent still granted, and loads no second copy", async () => {
    const { runner, host } = await loaded();
    pixelStored();
    runner.stop();
    expect(document.cookie).toContain("_twpid=x");
    expect(sent).toEqual([]);

    const next = runIntegrations([mod.xPixel({ pixelId: PIXEL })], host);
    await flush();
    await flush();
    expect(next.status()["x-pixel"]).toBe("active");
    expect(document.querySelectorAll("script")).toHaveLength(1);
    mod.xTrack("tw-o1abc-ev1");
    expect(sent).toEqual([["event", "tw-o1abc-ev1", {}]]);
  });

  it("keeps tracking on when the SDK restarts while the script is still loading", async () => {
    const { host } = makeHost({ advertisement: true });
    const first = runIntegrations([mod.xPixel({ pixelId: PIXEL })], host);
    await flush();
    first.stop();
    const next = runIntegrations([mod.xPixel({ pixelId: PIXEL })], host);
    await flush();
    scriptRuns();
    await flush();
    await flush();

    expect(next.status()["x-pixel"]).toBe("active");
    expect(sent).toEqual([CONFIG]);
    mod.xTrack("tw-o1abc-ev1");
    expect(sent).toHaveLength(2);
  });

  it("sends nothing when consent is withdrawn while the script is still loading", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const { host, set } = makeHost({ advertisement: true });
    const runner = runIntegrations([mod.xPixel({ pixelId: PIXEL })], host);
    await flush();
    mod.xTrack("tw-o1abc-ev1");
    set("advertisement", false);
    mod.xTrack("tw-o1abc-ev2");
    w.twq?.("event", "tw-o1abc-ev3", {});
    scriptRuns();
    await flush();
    await flush();

    expect(sent).toEqual([]);
    expect(runner.status()["x-pixel"]).toBe("silenced");
  });

  it("sends nothing when consent is withdrawn before setup even runs", async () => {
    const { host, set } = makeHost();
    const runner = runIntegrations([mod.xPixel({ pixelId: PIXEL })], host);
    set("advertisement", true);
    set("advertisement", false);
    await flush();
    scriptRuns();
    await flush();
    await flush();
    expect(sent).toEqual([]);
    expect(runner.status()["x-pixel"]).toBe("silenced");
  });

  it("keeps the queued calls when consent comes back while the script is still loading", async () => {
    const { host, set } = makeHost({ advertisement: true });
    const runner = runIntegrations([mod.xPixel({ pixelId: PIXEL })], host);
    await flush();
    set("advertisement", false);
    set("advertisement", true);
    scriptRuns();
    await flush();
    await flush();
    expect(sent).toEqual([CONFIG]);
    expect(runner.status()["x-pixel"]).toBe("active");
  });

  it("goes to error when the script fails, removes its queue, and queues config once on the retry", async () => {
    const { host, set } = makeHost({ advertisement: true });
    const runner = runIntegrations([mod.xPixel({ pixelId: PIXEL })], host);
    await flush();
    fireError();
    await flush();
    expect(runner.status()["x-pixel"]).toBe("error");
    expect(el()).toBeNull();
    expect(w.twq).toBeUndefined();

    set("advertisement", true);
    await flush();
    expect(runner.status()["x-pixel"]).toBe("loading");
    scriptRuns();
    expect(sent).toEqual([CONFIG]);
  });

  it("leaves a twq the site already had when the script fails to load, with one warning", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const own: Twq = () => {};
    w.twq = own;
    const { host } = makeHost({ advertisement: true });
    runIntegrations([mod.xPixel({ pixelId: PIXEL })], host);
    await flush();
    fireError();
    await flush();
    expect(w.twq).toBe(own);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).toContain("already on the page");
  });

  it("warns once when one of X's own tags is already on the page", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const tag = document.createElement("script");
    tag.src = "https://static.ads-twitter.com/oct.js";
    document.head.appendChild(tag);
    const { host } = makeHost({ advertisement: true });
    runIntegrations([mod.xPixel({ pixelId: PIXEL })], host);
    await flush();
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("does not warn about a duplicate on a clean page", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    await loaded();
    expect(warn).not.toHaveBeenCalled();
  });

  it("does not load with an empty pixel id, alone or in a list", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const { host } = makeHost({ advertisement: true });
    runIntegrations([mod.xPixel({ pixelId: " " })], host);
    await flush();
    expect(el()).toBeNull();
    expect(error).toHaveBeenCalledTimes(1);

    runIntegrations([mod.xPixel({ pixelId: [PIXEL, ""] })], host);
    await flush();
    expect(el()).toBeNull();
    expect(w.twq).toBeUndefined();
    expect(error).toHaveBeenCalledTimes(2);
  });

  it("resolves setup, silence and resume without touching the DOM when there is no window", async () => {
    vi.stubGlobal("window", undefined);
    try {
      const integration: Integration = mod.xPixel({ pixelId: PIXEL });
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

describe("xPixel() limitedDataUse", () => {
  const RESTRICTED = ["config", PIXEL, { restricted_data_use: "restrict_optimization" }];

  async function configCall(
    config: Partial<Parameters<typeof mod.xPixel>[0]>,
    region: Partial<RegionDecision>,
  ) {
    const { host } = makeHost({ advertisement: true }, { ...REGION, ...region });
    runIntegrations([mod.xPixel({ pixelId: PIXEL, ...config })], host);
    await flush();
    scriptRuns();
    const call = sent[0];
    sent = [];
    document.head.innerHTML = "";
    w.twq = undefined;
    return call;
  }

  it("turns Restricted Data Use on for a CCPA visitor", async () => {
    expect(await configCall({}, { regulation: "CCPA", region: "US-CA" })).toEqual(RESTRICTED);
  });

  it("is off elsewhere, and the option forces it either way", async () => {
    expect(await configCall({}, { regulation: "GDPR", region: "DE" })).toEqual(CONFIG);
    expect(await configCall({ limitedDataUse: false }, { regulation: "CCPA" })).toEqual(CONFIG);
    expect(await configCall({ limitedDataUse: true }, { regulation: "GDPR" })).toEqual(RESTRICTED);
  });
});

describe("xPixel() reloadOnRevoke", () => {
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
    expect(document.cookie).toBe("keep=1");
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

describe("xTrack()", () => {
  it("does nothing before consent, with one warning in development", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { host } = makeHost();
    runIntegrations([mod.xPixel({ pixelId: PIXEL })], host);
    await flush();
    mod.xTrack("tw-o1abc-ev1");
    mod.xTrack("tw-o1abc-ev1");
    expect(w.twq).toBeUndefined();
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("waits in X's queue while the script loads, then is sent", async () => {
    const { host } = makeHost({ advertisement: true });
    runIntegrations([mod.xPixel({ pixelId: PIXEL })], host);
    await flush();
    mod.xTrack("tw-o1abc-ev1", { value: 49, currency: "USD", conversion_id: "order-1" });
    expect(sent).toEqual([]);
    scriptRuns();
    expect(sent).toEqual([
      CONFIG,
      ["event", "tw-o1abc-ev1", { value: 49, currency: "USD", conversion_id: "order-1" }],
    ]);
  });

  it("trims and lowercases the email so X hashes the same value every time", async () => {
    await loaded();
    mod.xTrack("tw-o1abc-ev1", {
      email_address: " Ada@Example.com ",
      phone_number: "+15551234567",
    });
    expect(sent).toEqual([
      ["event", "tw-o1abc-ev1", { email_address: "ada@example.com", phone_number: "+15551234567" }],
    ]);
  });

  it("warns once in development about a phone number without a country code, without logging it", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    await loaded();
    mod.xTrack("tw-o1abc-ev1", { phone_number: "2025550143" });
    mod.xTrack("tw-o1abc-ev1", { phone_number: "2025550143" });
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).not.toContain("2025550143");
    expect(sent).toHaveLength(2);
  });

  it("is dropped while consent is withdrawn and works again after a re-grant", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { set } = await loaded();
    set("advertisement", false);
    mod.xTrack("tw-o1abc-ev1");
    expect(sent).toEqual([]);
    expect(warn).toHaveBeenCalledTimes(1);

    set("advertisement", true);
    mod.xTrack("tw-o1abc-ev1");
    expect(sent).toEqual([["event", "tw-o1abc-ev1", {}]]);
  });

  it("does not throw when there is no window", () => {
    vi.stubGlobal("window", undefined);
    try {
      expect(() => mod.xTrack("tw-o1abc-ev1")).not.toThrow();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
