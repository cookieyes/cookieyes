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
    set(category: string, value: boolean) {
      consent[category] = value;
      for (const fn of [...subs]) fn();
    },
  };
}

const KEY = "a1b2c3d4e5f60718293a4b5c6d7e8f90";
const K10 = "a1b2c3d4e5";
const LIB = "https://cdn.amplitude.com/libs/analytics-browser-2.52.0-min.js.gz";
const AUTO_PLUGINS = [
  "@amplitude/plugin-file-download-tracking-browser",
  "@amplitude/plugin-form-interaction-tracking-browser",
  "@amplitude/plugin-page-url-enrichment-browser",
  "@amplitude/plugin-page-view-tracking-browser",
  "@amplitude/plugin-event-property-attribution-browser",
  "@amplitude/plugin-autocapture-browser",
  "@amplitude/plugin-frustration-browser",
  "@amplitude/plugin-network-capture-browser",
  "web-vitals-browser",
  "@amplitude/plugin-performance-browser",
  "@amplitude/plugin-engaged-time-tracking-browser",
];

type Call = { name: string; args: unknown[]; resolve?: (value: unknown) => void };
type Queue = Record<string, unknown> & { _q: Call[]; _iq: object; invoked: boolean };
const w = window as unknown as { amplitude?: Queue | undefined };

/** Every call Amplitude received, in order; `unsentAtInit` is what localStorage held at `init`. */
let calls: unknown[][];
let unsentAtInit: string | null | undefined;
/** Settles the next `flush()`; replaced by a test that needs to hold it. */
let flushed: Promise<void>;

/** Stands in for Amplitude's SDK: the CDN global once loaded, or the npm module. */
function fakeSdk() {
  const done = () => ({ promise: Promise.resolve() });
  return {
    init: (...args: unknown[]) => {
      unsentAtInit = localStorage.getItem(`AMP_unsent_${K10}`);
      calls.push(["init", ...args]);
      return done();
    },
    add: (plugin: { name?: string }) => {
      calls.push(["add", plugin.name]);
      return done();
    },
    remove: (name: string) => {
      calls.push(["remove", name]);
      return done();
    },
    setOptOut: (optOut: boolean) => calls.push(["setOptOut", optOut]),
    reset: () => calls.push(["reset"]),
    setUserId: (userId: string) => calls.push(["setUserId", userId]),
    track: (...args: unknown[]) => {
      calls.push(["track", ...args]);
      return done();
    },
    // Like Amplitude, accepts the snippet's queued stand-in as well as a real Identify.
    identify: (identify: {
      set: (p: string, v: unknown) => unknown;
      _q?: Call[];
      ops?: unknown[][];
    }) => {
      calls.push(["identify", identify._q ? identify._q.map((c) => c.args) : identify.ops]);
      return done();
    },
    flush: () => {
      calls.push(["flush"]);
      return { promise: flushed };
    },
    Identify: class {
      ops: unknown[][] = [];
      set(property: string, value: unknown) {
        this.ops.push([property, value]);
        return this;
      }
    },
  };
}

const flush = () => new Promise((r) => setTimeout(r, 0));
const el = () => document.getElementById("cky-amplitude") as HTMLScriptElement | null;
const fireError = () => el()?.dispatchEvent(new Event("error"));
const names = () => calls.map((c) => c[0]);

/**
 * What the CDN script does when it runs: copies the SDK onto the queue object and replays
 * the queue. Then the load event, after which the integration calls `init`.
 */
async function scriptRuns() {
  const global = w.amplitude as Queue;
  const queued = global._q;
  global._q = [];
  Object.assign(global, fakeSdk());
  for (const { name, args, resolve } of queued) {
    const result = (global[name] as (...a: unknown[]) => { promise?: unknown } | undefined)(
      ...args,
    );
    resolve?.(result?.promise);
  }
  el()?.dispatchEvent(new Event("load"));
  await flush();
}

// The module is per page, so each test gets a fresh one.
let mod: typeof import("../amplitude.js");

/** A new page: a fresh module, no script and no global. */
async function newPage() {
  vi.resetModules();
  mod = await import("../amplitude.js");
  document.head.innerHTML = "";
  w.amplitude = undefined;
}

beforeEach(async () => {
  await newPage();
  calls = [];
  unsentAtInit = undefined;
  flushed = Promise.resolve();
  for (const c of document.cookie.split("; ")) {
    document.cookie = `${c.split("=")[0]}=; max-age=0; path=/`;
  }
  localStorage.clear();
  sessionStorage.clear();
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/** Granted, loaded and started. */
async function loaded(config: Partial<Parameters<typeof mod.amplitudeAnalytics>[0]> = {}) {
  const ctl = makeHost({ analytics: true });
  const runner = runIntegrations([mod.amplitudeAnalytics({ apiKey: KEY, ...config })], ctl.host);
  await flush();
  await scriptRuns();
  await flush();
  calls = [];
  return { ...ctl, runner };
}

/** What Amplitude stores on this site, plus one unrelated cookie and key of each kind. */
function amplitudeStored() {
  for (const name of [`AMP_${K10}`, `AMP_MKTG_${K10}`, `AMP_MKTG_ORIGINAL_${K10}`, "keep"]) {
    document.cookie = `${name}=x; path=/`;
  }
  for (const name of [
    `AMP_unsent_${K10}`,
    `AMP_remote_config_${K10}`,
    `AMP_SR_START_${K10}_1796955733435`,
    "keep",
  ]) {
    localStorage.setItem(name, "x");
  }
  for (const name of ["AMP_URL_INFO", "AMP_PAGE_VIEW", "keep"]) sessionStorage.setItem(name, "x");
}

/** Amplitude's identity cookie, encoded the way Amplitude writes it. */
function identityCookie(record: object | string) {
  const json = typeof record === "string" ? record : JSON.stringify(record);
  document.cookie = `AMP_${K10}=${btoa(encodeURIComponent(json))}; path=/`;
}

describe("amplitudeAnalytics()", () => {
  it("loads nothing, sets no global and stores nothing before consent", async () => {
    const { host } = makeHost();
    runIntegrations([mod.amplitudeAnalytics({ apiKey: KEY })], host);
    await flush();
    expect(el()).toBeNull();
    expect(w.amplitude).toBeUndefined();
    expect(document.cookie).toBe("");
  });

  it("on grant adds the queue and the pinned CDN file with its integrity hash, then inits once (loading, then active)", async () => {
    const { host, set } = makeHost();
    const runner = runIntegrations([mod.amplitudeAnalytics({ apiKey: ` ${KEY} ` })], host);
    set("analytics", true);
    await flush();
    expect(el()?.src).toBe(LIB);
    expect(el()?.integrity).toBe(
      "sha384-/7YRo5rXmhs+28OCzzI159LYVptUrPxdMl87rAm3U7U/VTxh997P0r1/8zJ/bRBt",
    );
    expect(el()?.crossOrigin).toBe("anonymous");
    expect(w.amplitude?.invoked).toBe(true);
    expect(runner.status().amplitude).toBe("loading");

    await scriptRuns();
    await flush();
    expect(calls).toEqual([["init", KEY, { optOut: false }]]);
    expect(document.querySelectorAll("script")).toHaveLength(1);
    expect(runner.status().amplitude).toBe("active");
  });

  it("maps region and serverUrl, lets initOptions override them, and always inits with optOut false", async () => {
    const { host } = makeHost({ analytics: true });
    runIntegrations(
      [
        mod.amplitudeAnalytics({
          apiKey: KEY,
          region: "eu",
          serverUrl: "https://proxy.example.com/a",
          initOptions: {
            serverUrl: "https://proxy.example.com/b",
            optOut: true,
            autocapture: false,
          },
        }),
      ],
      host,
    );
    await flush();
    await scriptRuns();
    await flush();
    expect(calls).toEqual([
      [
        "init",
        KEY,
        {
          serverZone: "EU",
          serverUrl: "https://proxy.example.com/b",
          autocapture: false,
          optOut: false,
        },
      ],
    ]);
  });

  it("sets serverZone US for region us", async () => {
    const { host } = makeHost({ analytics: true });
    runIntegrations([mod.amplitudeAnalytics({ apiKey: KEY, region: "us" })], host);
    await flush();
    await scriptRuns();
    expect(calls).toEqual([["init", KEY, { serverZone: "US", optOut: false }]]);
  });

  it("adds the plugins before init", async () => {
    const { host } = makeHost({ analytics: true });
    const replay = { name: "replay" };
    runIntegrations([mod.amplitudeAnalytics({ apiKey: KEY, plugins: [replay] })], host);
    await flush();
    await scriptRuns();
    expect(names()).toEqual(["add", "init"]);
  });

  it("on withdrawal opts out first, removes the automatic and your plugins, and deletes what Amplitude stored", async () => {
    const deleteDatabase = vi.fn();
    vi.stubGlobal("indexedDB", { deleteDatabase });
    // Amplitude names an unnamed plugin when it is added; without a name there is nothing to remove.
    const { set, runner } = await loaded({ plugins: [{ name: "replay" }, {}] });
    deleteDatabase.mockClear(); // the clean start of a new visitor also clears them
    amplitudeStored();
    set("analytics", false);

    expect(calls).toEqual([
      ["setOptOut", true],
      ...AUTO_PLUGINS.map((name) => ["remove", name]),
      ["remove", "replay"],
      ["flush"],
    ]);
    expect(document.cookie).toBe("keep=x");
    expect(Object.keys(localStorage)).toEqual(["keep"]);
    expect(Object.keys(sessionStorage)).toEqual(["keep"]);
    expect(deleteDatabase.mock.calls.map((c) => c[0])).toEqual([
      `AMP_diagnostics_${K10}`,
      `${K10}_amp_session_replay_events`,
      `${K10}_amp_session_replay_events_interaction`,
      `${K10}_amp_session_replay_targeting`,
    ]);
    expect(runner.status().amplitude).toBe("silenced");
  });

  it("deletes again once the events Amplitude had already accepted are sent", async () => {
    let send = () => {};
    flushed = new Promise((resolve) => {
      send = resolve;
    });
    const { set } = await loaded();
    set("analytics", false);
    // Processing an event accepted before the opt-out writes the cookie and the queue again.
    identityCookie({ deviceId: "d", optOut: true });
    localStorage.setItem(`AMP_unsent_${K10}`, "[]");
    send();
    await flush();
    expect(document.cookie).toBe("");
    expect(localStorage.getItem(`AMP_unsent_${K10}`)).toBeNull();
  });

  it("clears every place identityStorage allows", async () => {
    const { set } = await loaded({ initOptions: { identityStorage: "sessionStorage" } });
    localStorage.setItem(`AMP_${K10}`, "{}");
    sessionStorage.setItem(`AMP_${K10}`, "{}");
    sessionStorage.setItem(`AMP_MKTG_${K10}`, "{}");
    set("analytics", false);
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
  });

  it("survives storage that throws on withdrawal", async () => {
    const { set, runner } = await loaded();
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
      throw new Error("denied");
    });
    set("analytics", false);
    expect(runner.status().amplitude).toBe("silenced");
  });

  it("on re-grant starts a new identity, opts in and adds your plugins again, without a second copy or init", async () => {
    const { set, runner } = await loaded({ plugins: [{ name: "replay" }] });
    set("analytics", false);
    calls = [];
    set("analytics", true);

    expect(calls).toEqual([["reset"], ["setOptOut", false], ["add", "replay"]]);
    expect(document.querySelectorAll("script")).toHaveLength(1);
    expect(runner.status().amplitude).toBe("active");
  });

  it("does not opt out or remove the plugins twice when a restarted SDK is withdrawn again", async () => {
    const { set, runner } = await loaded();
    set("analytics", false);
    runner.stop();
    calls = [];
    // Granted, then withdrawn before the new setup runs.
    const next = makeHost();
    const nextRunner = runIntegrations([mod.amplitudeAnalytics({ apiKey: KEY })], next.host);
    next.set("analytics", true);
    next.set("analytics", false);
    await flush();
    await flush();
    expect(calls).toEqual([["flush"]]);
    expect(nextRunner.status().amplitude).toBe("silenced");
  });

  it("changes nothing when resumed without a withdrawal", async () => {
    const ctx: SetupCtx = { granted: () => true, onConsentChange: () => () => {}, region: REGION };
    const setup = mod.amplitudeAnalytics({ apiKey: KEY }).setup(ctx) as Promise<SilenceControl>;
    await flush();
    await scriptRuns();
    const control = await setup;
    calls = [];
    control.resume();
    expect(calls).toEqual([]);
  });

  it("keeps Amplitude running when the SDK restarts with consent still granted, without a second copy or init", async () => {
    const { runner, host } = await loaded();
    amplitudeStored();
    runner.stop();
    expect(calls).toEqual([]);
    expect(document.cookie).toContain(`AMP_${K10}=x`);

    const next = runIntegrations([mod.amplitudeAnalytics({ apiKey: KEY })], host);
    await flush();
    await flush();
    expect(next.status().amplitude).toBe("active");
    expect(document.querySelectorAll("script")).toHaveLength(1);
    mod.amplitudeTrack("Signed Up");
    expect(calls).toEqual([["track", "Signed Up", undefined]]);
  });

  it("drops helper calls between a restart's teardown and the next setup", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const { runner } = await loaded();
    runner.stop();
    mod.amplitudeTrack("Signed Up");
    expect(calls).toEqual([]);
  });

  it("shares one load and one init when the SDK restarts while the script is still loading", async () => {
    const { host } = makeHost({ analytics: true });
    const first = runIntegrations([mod.amplitudeAnalytics({ apiKey: KEY })], host);
    await flush();
    first.stop();
    const next = runIntegrations([mod.amplitudeAnalytics({ apiKey: KEY })], host);
    await flush();
    await scriptRuns();
    await flush();
    await flush();

    expect(next.status().amplitude).toBe("active");
    expect(names()).toEqual(["init"]);
    expect(document.querySelectorAll("script")).toHaveLength(1);
  });

  it("re-grants instead of starting again when the SDK restarts after a withdrawal", async () => {
    const { set, runner } = await loaded();
    set("analytics", false);
    runner.stop();
    calls = [];
    const { host } = makeHost({ analytics: true });
    const next = runIntegrations([mod.amplitudeAnalytics({ apiKey: KEY })], host);
    await flush();
    await flush();
    expect(calls).toEqual([["reset"], ["setOptOut", false]]);
    expect(next.status().amplitude).toBe("active");
  });

  it("does not init when consent is withdrawn while the script loads, and starts on the re-grant", async () => {
    const { host, set } = makeHost({ analytics: true });
    const runner = runIntegrations([mod.amplitudeAnalytics({ apiKey: KEY })], host);
    await flush();
    set("analytics", false);
    await scriptRuns();
    await flush();
    await flush();
    expect(calls).toEqual([]);
    expect(runner.status().amplitude).toBe("silenced");

    set("analytics", true);
    expect(names()).toEqual(["init"]);
    expect(runner.status().amplitude).toBe("active");
  });

  it("does not init when consent is withdrawn before setup even runs", async () => {
    const { host, set } = makeHost();
    const runner = runIntegrations([mod.amplitudeAnalytics({ apiKey: KEY })], host);
    set("analytics", true);
    set("analytics", false);
    await flush();
    await scriptRuns();
    await flush();
    await flush();
    expect(calls).toEqual([]);
    expect(runner.status().amplitude).toBe("silenced");
  });

  it("goes to error when the script fails, removes its tag and queue, and loads once on the retry", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { host, set } = makeHost({ analytics: true });
    const runner = runIntegrations([mod.amplitudeAnalytics({ apiKey: KEY })], host);
    await flush();
    fireError();
    await flush();
    expect(runner.status().amplitude).toBe("error");
    expect(el()).toBeNull();
    expect(w.amplitude).toBeUndefined();

    set("analytics", true);
    await flush();
    expect(runner.status().amplitude).toBe("loading");
    await scriptRuns();
    await flush();
    expect(names()).toEqual(["init"]);
    expect(document.querySelectorAll("script")).toHaveLength(1);
  });

  it("leaves a global the site already replaced when the script fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { host } = makeHost({ analytics: true });
    runIntegrations([mod.amplitudeAnalytics({ apiKey: KEY })], host);
    await flush();
    const own = { _q: [], _iq: {}, invoked: true };
    w.amplitude = own;
    fireError();
    await flush();
    expect(w.amplitude).toBe(own);
  });

  it("does not load with an empty key, and its withdrawal does nothing", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const { host, set } = makeHost({ analytics: true });
    runIntegrations([mod.amplitudeAnalytics({ apiKey: " " })], host);
    await flush();
    set("analytics", false);
    set("analytics", true);
    expect(el()).toBeNull();
    expect(w.amplitude).toBeUndefined();
    expect(error).toHaveBeenCalledTimes(1);
  });

  it("resolves setup, silence and resume without touching the DOM when there is no window", async () => {
    vi.stubGlobal("window", undefined);
    const integration: Integration = mod.amplitudeAnalytics({ apiKey: KEY });
    const ctx: SetupCtx = { granted: () => false, onConsentChange: () => () => {}, region: REGION };
    const control = (await integration.setup(ctx)) as SilenceControl;
    expect(() => control.silence()).not.toThrow();
    expect(() => control.resume()).not.toThrow();
    vi.unstubAllGlobals();
    expect(el()).toBeNull();
  });
});

describe("amplitudeAnalytics() before the first init", () => {
  async function initWith(stored: () => void, initOptions?: Record<string, unknown>) {
    await newPage();
    document.cookie = `AMP_${K10}=; max-age=0; path=/`;
    localStorage.clear();
    sessionStorage.clear();
    localStorage.setItem(`AMP_unsent_${K10}`, '[{"event_type":"old"}]');
    stored();
    const { host } = makeHost({ analytics: true });
    runIntegrations([mod.amplitudeAnalytics({ apiKey: KEY, initOptions })], host);
    await flush();
    await scriptRuns();
    return unsentAtInit;
  }

  it("keeps the unsent events of a visitor whose identity record is not opted out", async () => {
    expect(await initWith(() => identityCookie({ deviceId: "d", optOut: false }))).toBe(
      '[{"event_type":"old"}]',
    );
  });

  it("drops them when there is no identity record, an opted-out one or an unreadable one", async () => {
    expect(await initWith(() => {})).toBeNull();
    expect(await initWith(() => identityCookie({ deviceId: "d", optOut: true }))).toBeNull();
    expect(await initWith(() => identityCookie("not json"))).toBeNull();
  });

  it("deletes an opted-out identity record, so the visitor gets a new device id", async () => {
    await initWith(() => identityCookie({ deviceId: "d", optOut: true }));
    expect(document.cookie).not.toContain(`AMP_${K10}=`);
  });

  it("reads the identity record where identityStorage keeps it", async () => {
    const record = JSON.stringify({ deviceId: "d", optOut: false });
    expect(
      await initWith(() => localStorage.setItem(`AMP_${K10}`, record), {
        identityStorage: "localStorage",
      }),
    ).not.toBeNull();
    expect(
      await initWith(() => sessionStorage.setItem(`AMP_${K10}`, record), {
        identityStorage: "sessionStorage",
      }),
    ).not.toBeNull();
    expect(
      await initWith(() => identityCookie({ deviceId: "d", optOut: false }), {
        identityStorage: "none",
      }),
    ).toBeNull();
    expect(await initWith(() => {}, { identityStorage: "sessionStorage" })).toBeNull();
  });
});

describe("amplitudeAnalytics() with npm", () => {
  it("calls your loader only after consent and inits the module, with no script or global", async () => {
    const npm = vi.fn(async () => fakeSdk());
    const { host, set } = makeHost();
    const runner = runIntegrations([mod.amplitudeAnalytics({ apiKey: KEY, npm })], host);
    await flush();
    expect(npm).not.toHaveBeenCalled();

    set("analytics", true);
    await flush();
    await flush();
    expect(npm).toHaveBeenCalledTimes(1);
    expect(calls).toEqual([["init", KEY, { optOut: false }]]);
    expect(el()).toBeNull();
    expect(w.amplitude).toBeUndefined();
    expect(runner.status().amplitude).toBe("active");
  });

  it("passes helper calls made while the module loads to it before init", async () => {
    let finish: (sdk: ReturnType<typeof fakeSdk>) => void = () => {};
    const npm = () =>
      new Promise<ReturnType<typeof fakeSdk>>((resolve) => {
        finish = resolve;
      });
    const { host } = makeHost({ analytics: true });
    runIntegrations([mod.amplitudeAnalytics({ apiKey: KEY, npm })], host);
    await flush();
    mod.amplitudeTrack("Signed Up", { plan: "pro" });
    mod.amplitudeIdentify({ plan: "pro" });
    finish(fakeSdk());
    await flush();
    expect(calls).toEqual([
      ["track", "Signed Up", { plan: "pro" }],
      ["identify", [["plan", "pro"]]],
      ["init", KEY, { optOut: false }],
    ]);
  });

  it("goes to error when your loader fails, and calls it again on the retry", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const npm = vi
      .fn<() => Promise<ReturnType<typeof fakeSdk>>>()
      .mockRejectedValueOnce(new Error("offline"))
      .mockImplementation(async () => fakeSdk());
    const { host, set } = makeHost({ analytics: true });
    const runner = runIntegrations([mod.amplitudeAnalytics({ apiKey: KEY, npm })], host);
    await flush();
    expect(runner.status().amplitude).toBe("error");
    mod.amplitudeTrack("Dropped");

    set("analytics", true);
    await flush();
    await flush();
    expect(npm).toHaveBeenCalledTimes(2);
    expect(calls).toEqual([["init", KEY, { optOut: false }]]);
  });
});

describe("amplitudeAnalytics() reloadOnRevoke", () => {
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

  it("reloads on withdrawal once the flush has settled and storage is clear", async () => {
    let send = () => {};
    flushed = new Promise((resolve) => {
      send = resolve;
    });
    const { set } = await loaded({ reloadOnRevoke: true });
    set("analytics", false);
    expect(reload).not.toHaveBeenCalled();
    identityCookie({ deviceId: "d", optOut: true });
    send();
    await flush();
    expect(reload).toHaveBeenCalledTimes(1);
    expect(document.cookie).toBe("");
  });

  it("reloads even when the flush fails", async () => {
    let fail = () => {};
    flushed = new Promise((_, reject) => {
      fail = () => reject(new Error("offline"));
    });
    const { set } = await loaded({ reloadOnRevoke: true });
    set("analytics", false);
    fail();
    await flush();
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it("does not reload by default", async () => {
    const { set } = await loaded();
    set("analytics", false);
    await flush();
    expect(reload).not.toHaveBeenCalled();
  });

  it("does not reload when the SDK is torn down with consent still granted", async () => {
    const { runner } = await loaded({ reloadOnRevoke: true });
    runner.stop();
    await flush();
    expect(reload).not.toHaveBeenCalled();
  });
});

describe("amplitudeTrack()", () => {
  it("does nothing before consent, with one warning in development", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { host } = makeHost();
    runIntegrations([mod.amplitudeAnalytics({ apiKey: KEY })], host);
    await flush();
    mod.amplitudeTrack("Signed Up");
    mod.amplitudeTrack("Signed Up");
    expect(w.amplitude).toBeUndefined();
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("waits in the queue while the script loads, then reaches Amplitude before init", async () => {
    const { host } = makeHost({ analytics: true });
    runIntegrations([mod.amplitudeAnalytics({ apiKey: KEY })], host);
    await flush();
    mod.amplitudeTrack("Signed Up", { plan: "pro" });
    expect(calls).toEqual([]);
    await scriptRuns();
    expect(calls).toEqual([
      ["track", "Signed Up", { plan: "pro" }],
      ["init", KEY, { optOut: false }],
    ]);
  });

  it("sends Amplitude's call once loaded", async () => {
    await loaded();
    mod.amplitudeTrack("Signed Up", { plan: "pro" });
    expect(calls).toEqual([["track", "Signed Up", { plan: "pro" }]]);
  });

  it("is dropped while consent is withdrawn and works again after a re-grant", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { set } = await loaded();
    set("analytics", false);
    calls = [];
    mod.amplitudeTrack("Signed Up");
    expect(calls).toEqual([]);
    expect(warn).toHaveBeenCalledTimes(1);

    set("analytics", true);
    calls = [];
    mod.amplitudeTrack("Signed Up");
    expect(calls).toEqual([["track", "Signed Up", undefined]]);
  });

  it("does not throw when there is no window", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.stubGlobal("window", undefined);
    expect(() => mod.amplitudeTrack("Signed Up")).not.toThrow();
  });
});

describe("amplitudeIdentify()", () => {
  it("builds Amplitude's Identify with set for each property", async () => {
    await loaded();
    mod.amplitudeIdentify({ plan: "pro", seats: 3 });
    expect(calls).toEqual([
      [
        "identify",
        [
          ["plan", "pro"],
          ["seats", 3],
        ],
      ],
    ]);
  });

  it("queues the snippet's stand-in while the script loads", async () => {
    const { host } = makeHost({ analytics: true });
    runIntegrations([mod.amplitudeAnalytics({ apiKey: KEY })], host);
    await flush();
    mod.amplitudeIdentify({ plan: "pro" });
    await scriptRuns();
    expect(calls[0]).toEqual(["identify", [["plan", "pro"]]]);
  });

  it("does nothing without consent", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const { set } = await loaded();
    set("analytics", false);
    calls = [];
    mod.amplitudeIdentify({ plan: "pro" });
    expect(calls).toEqual([]);
  });
});

describe("amplitudeSetUserId() and amplitudeReset()", () => {
  it("pass through with consent and do nothing without it", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const { set } = await loaded();
    mod.amplitudeSetUserId("user-42");
    mod.amplitudeReset();
    expect(calls).toEqual([["setUserId", "user-42"], ["reset"]]);

    set("analytics", false);
    calls = [];
    mod.amplitudeSetUserId("user-42");
    mod.amplitudeReset();
    expect(calls).toEqual([]);
  });

  it("wait in the queue while the script loads", async () => {
    const { host } = makeHost({ analytics: true });
    runIntegrations([mod.amplitudeAnalytics({ apiKey: KEY })], host);
    await flush();
    mod.amplitudeSetUserId("user-42");
    mod.amplitudeReset();
    await scriptRuns();
    expect(names()).toEqual(["setUserId", "reset", "init"]);
  });
});
