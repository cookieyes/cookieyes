import {
  type IntegrationHost,
  type RegionDecision,
  runIntegrations,
  type SilenceControl,
} from "@cookieyes/core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PlausibleRequestPayload as Payload, PlausibleEventOptions } from "../plausible.js";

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

type InitOptions = {
  transformRequest?: ((payload: Payload) => Payload | null) | undefined;
  autoCapturePageviews?: boolean | undefined;
};

/**
 * A stand-in for Plausible. `init` keeps its options and counts the first page;
 * `track` runs `transformRequest` and records what would be sent. A dropped event
 * calls `callback`, as Plausible does.
 */
function fakePlausible() {
  const sent: Payload[] = [];
  let options: InitOptions | undefined;
  const track = vi.fn((name: string, opts: PlausibleEventOptions = {}) => {
    const payload = { n: name, u: location.href, d: "example.com" };
    const out = options?.transformRequest ? options.transformRequest(payload) : payload;
    if (out) sent.push(out);
    else opts.callback?.();
  });
  const init = vi.fn((o: InitOptions) => {
    if (options) throw new Error("plausible.init() can only be called once");
    options = o;
    if (o.autoCapturePageviews !== false) track("pageview");
  });
  return { sent, track, init, names: () => sent.map((p) => p.n) };
}

const SCRIPT_ID = "pa-abc123def456";
const flush = () => new Promise((r) => setTimeout(r, 0));
const el = () => document.getElementById("cky-plausible") as HTMLScriptElement | null;
const win = () => window as unknown as { plausible?: unknown };

// The module is per page, so each test gets a fresh one: a fresh page load.
let mod: typeof import("../plausible.js");
let fake: ReturnType<typeof fakePlausible>;

/** What the per-site script does when it runs: wait for init, which puts track on window. */
function runScript() {
  win().plausible = {
    init: (options: InitOptions) => {
      fake.init(options);
      win().plausible = Object.assign(fake.track, { l: true });
    },
  };
  el()?.dispatchEvent(new Event("load"));
}

/** A runner on the per-site script, loaded with consent granted. */
async function loadedScript(initial: Record<string, boolean> = { analytics: true }) {
  const ctl = makeHost(initial);
  const runner = runIntegrations([mod.plausibleAnalytics({ scriptId: SCRIPT_ID })], ctl.host);
  await flush();
  runScript();
  await flush();
  return { ...ctl, runner };
}

beforeEach(async () => {
  vi.resetModules();
  mod = await import("../plausible.js");
  fake = fakePlausible();
  document.head.innerHTML = "";
  delete win().plausible;
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("plausibleAnalytics()", () => {
  it("waits for analytics consent and stops by silencing", () => {
    const integration = mod.plausibleAnalytics({ scriptId: SCRIPT_ID });
    expect(integration).toMatchObject({
      id: "plausible",
      category: "analytics",
      load: "afterConsent",
      onRevoke: "silence",
    });
  });

  it("loads nothing and creates no window.plausible before consent", async () => {
    runIntegrations([mod.plausibleAnalytics({ scriptId: SCRIPT_ID })], makeHost().host);
    await flush();
    expect(el()).toBeNull();
    expect(win().plausible).toBeUndefined();
  });

  it("adds the per-site script on grant and starts Plausible once it has loaded", async () => {
    const { host, set } = makeHost();
    const runner = runIntegrations([mod.plausibleAnalytics({ scriptId: SCRIPT_ID })], host);
    set("analytics", true);
    await flush();
    expect(el()?.src).toBe(`https://plausible.io/js/${SCRIPT_ID}.js`);
    expect(runner.status().plausible).toBe("loading");

    runScript();
    await flush();
    expect(fake.init).toHaveBeenCalledTimes(1);
    expect(fake.names()).toEqual(["pageview"]);
    expect(runner.status().plausible).toBe("active");
  });

  it("does not add a second script on a second grant", async () => {
    const { host, set } = makeHost();
    runIntegrations([mod.plausibleAnalytics({ scriptId: SCRIPT_ID })], host);
    set("analytics", true);
    set("analytics", true);
    await flush();
    expect(document.querySelectorAll("#cky-plausible")).toHaveLength(1);
  });

  it("passes Plausible's own options to init, and none of the integration's", async () => {
    const customProperties = { author: "Jane" };
    runIntegrations(
      [
        mod.plausibleAnalytics({
          scriptId: SCRIPT_ID,
          scriptUrl: "https://example.com/js/script.js",
          category: "analytics",
          endpoint: "/api/event",
          hashBasedRouting: true,
          outboundLinks: true,
          fileDownloads: { fileExtensions: ["pdf"] },
          formSubmissions: true,
          customProperties,
          captureOnLocalhost: true,
          autoCapturePageviews: false,
          logging: false,
        }),
      ],
      makeHost({ analytics: true }).host,
    );
    await flush();
    expect(el()?.src).toBe("https://example.com/js/script.js");
    runScript();
    await flush();
    expect(fake.init.mock.calls[0]?.[0]).toStrictEqual({
      endpoint: "/api/event",
      hashBasedRouting: true,
      outboundLinks: true,
      fileDownloads: { fileExtensions: ["pdf"] },
      formSubmissions: true,
      customProperties,
      captureOnLocalhost: true,
      autoCapturePageviews: false,
      logging: false,
      transformRequest: expect.any(Function),
    });
  });

  it("drops every event after a withdrawal and sends one dropped page view to end the page's engagement", async () => {
    const { set, runner } = await loadedScript();
    fake.track.mockClear();

    set("analytics", false);
    expect(runner.status().plausible).toBe("silenced");
    expect(fake.track).toHaveBeenCalledTimes(1);
    expect(fake.track).toHaveBeenCalledWith("pageview", {});

    // Plausible's own route-change page view and a tagged event.
    fake.track("pageview");
    fake.track("Signup");
    expect(fake.names()).toEqual(["pageview"]);
  });

  it("sends nothing at once on re-grant, then counts the next page view once", async () => {
    const { set, runner } = await loadedScript();
    set("analytics", false);
    fake.track.mockClear();

    set("analytics", true);
    expect(runner.status().plausible).toBe("active");
    expect(fake.track).not.toHaveBeenCalled();

    fake.track("pageview");
    expect(fake.names()).toEqual(["pageview", "pageview"]);
  });

  it("reads consent when an event is sent, not when the integration last heard of a change", async () => {
    const { consent } = await loadedScript();
    // Committed consent can change before the engine tells the integration.
    consent.analytics = false;
    fake.track("Signup");
    expect(fake.names()).toEqual(["pageview"]);
  });

  it("runs the site's own transformRequest after the gate, only for events it lets through", async () => {
    const own = vi.fn((payload: Payload) =>
      payload.n === "Drop" ? null : { ...payload, u: "https://example.com/clean" },
    );
    const { host, set } = makeHost({ analytics: true });
    runIntegrations([mod.plausibleAnalytics({ scriptId: SCRIPT_ID, transformRequest: own })], host);
    await flush();
    runScript();
    await flush();
    fake.track("Drop");
    expect(fake.sent).toEqual([
      { n: "pageview", u: "https://example.com/clean", d: "example.com" },
    ]);

    set("analytics", false);
    own.mockClear();
    fake.track("Signup");
    expect(own).not.toHaveBeenCalled();
  });

  it("drops the first page view when consent is withdrawn while the script loads", async () => {
    const { host, set } = makeHost({ analytics: true });
    const runner = runIntegrations([mod.plausibleAnalytics({ scriptId: SCRIPT_ID })], host);
    await flush();
    set("analytics", false);
    runScript();
    await flush();
    expect(fake.sent).toEqual([]);
    expect(runner.status().plausible).toBe("silenced");
  });

  it("does not end the page's engagement when the SDK is stopped with consent still granted", async () => {
    const { runner } = await loadedScript();
    fake.track.mockClear();
    runner.stop();
    expect(fake.track).not.toHaveBeenCalled();
  });

  it("reuses Plausible after a restart, with no second script and no second init", async () => {
    const { runner } = await loadedScript();
    runner.stop();

    const next = runIntegrations(
      [mod.plausibleAnalytics({ scriptId: SCRIPT_ID })],
      makeHost({ analytics: true }).host,
    );
    await flush();
    expect(next.status().plausible).toBe("active");
    expect(document.querySelectorAll("#cky-plausible")).toHaveLength(1);
    expect(fake.init).toHaveBeenCalledTimes(1);
    fake.track("Signup");
    expect(fake.names()).toEqual(["pageview", "Signup"]);
  });

  it("sends again after a withdrawal and a restart once the new runner is granted", async () => {
    const { set, runner } = await loadedScript();
    set("analytics", false);
    runner.stop();

    const ctl = makeHost();
    runIntegrations([mod.plausibleAnalytics({ scriptId: SCRIPT_ID })], ctl.host);
    await flush();
    fake.track("Signup");
    ctl.set("analytics", true);
    await flush();
    fake.track("Signup");
    expect(fake.names()).toEqual(["pageview", "Signup"]);
    expect(fake.init).toHaveBeenCalledTimes(1);
  });

  it("starts Plausible once when a runner stopped while loading is replaced", async () => {
    const old = runIntegrations(
      [mod.plausibleAnalytics({ scriptId: SCRIPT_ID })],
      makeHost({ analytics: true }).host,
    );
    await flush();
    old.stop();
    const next = runIntegrations(
      [mod.plausibleAnalytics({ scriptId: SCRIPT_ID })],
      makeHost({ analytics: true }).host,
    );
    await flush();
    runScript();
    await flush();
    expect(document.querySelectorAll("#cky-plausible")).toHaveLength(1);
    expect(fake.init).toHaveBeenCalledTimes(1);
    expect(next.status().plausible).toBe("active");
    fake.track("Signup");
    expect(fake.names()).toEqual(["pageview", "Signup"]);
  });

  it("never sends its withdrawal page view through a replacement runner's open gate", async () => {
    const first = makeHost({ analytics: true });
    const old = runIntegrations([mod.plausibleAnalytics({ scriptId: SCRIPT_ID })], first.host);
    await flush();
    first.set("analytics", false);
    old.stop();
    runIntegrations(
      [mod.plausibleAnalytics({ scriptId: SCRIPT_ID })],
      makeHost({ analytics: true }).host,
    );
    await flush();
    runScript();
    await flush();
    // Only the first page view from init: the old runner's teardown sent nothing.
    expect(fake.track).toHaveBeenCalledTimes(1);
    expect(fake.names()).toEqual(["pageview"]);
  });

  it("marks error and removes the script when it fails to load, then retries on the next grant", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { host, set } = makeHost();
    const runner = runIntegrations([mod.plausibleAnalytics({ scriptId: SCRIPT_ID })], host);
    set("analytics", true);
    await flush();
    el()?.dispatchEvent(new Event("error"));
    await flush();
    expect(runner.status().plausible).toBe("error");
    expect(el()).toBeNull();

    set("analytics", false);
    set("analytics", true);
    await flush();
    runScript();
    await flush();
    expect(runner.status().plausible).toBe("active");
    expect(fake.init).toHaveBeenCalledTimes(1);
  });

  it("marks error when the file loaded is not Plausible's per-site script", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const { host, set } = makeHost();
    const runner = runIntegrations([mod.plausibleAnalytics({ scriptId: SCRIPT_ID })], host);
    set("analytics", true);
    await flush();
    el()?.dispatchEvent(new Event("load"));
    await flush();
    expect(runner.status().plausible).toBe("error");
    expect(String(error.mock.calls[0]?.[1])).toContain("not Plausible's per-site script");
  });

  it("refuses to start while Plausible's own snippet is on the page", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    // Plausible's inline snippet, which queues calls for its script to replay.
    const stub = Object.assign(() => {}, { init: () => {} });
    win().plausible = stub;
    const { host, set } = makeHost();
    const runner = runIntegrations([mod.plausibleAnalytics({ scriptId: SCRIPT_ID })], host);
    set("analytics", true);
    await flush();
    expect(runner.status().plausible).toBe("error");
    expect(el()).toBeNull();
    expect(String(error.mock.calls[0]?.[1])).toContain("own snippet");
  });

  it("follows a custom category", async () => {
    const { host, set } = makeHost();
    runIntegrations(
      [mod.plausibleAnalytics({ scriptId: SCRIPT_ID, category: "performance" })],
      host,
    );
    set("analytics", true);
    await flush();
    expect(el()).toBeNull();
    set("performance", true);
    await flush();
    expect(el()).not.toBeNull();
  });
});

describe("plausibleAnalytics() with the npm package", () => {
  const npm = () => vi.fn(async () => ({ init: fake.init, track: fake.track }));

  it("imports the package only after consent and calls init once with the domain", async () => {
    const load = npm();
    const { host, set } = makeHost();
    const runner = runIntegrations(
      [mod.plausibleAnalytics({ npm: load, domain: "example.com", outboundLinks: true })],
      host,
    );
    await flush();
    expect(load).not.toHaveBeenCalled();

    set("analytics", true);
    await flush();
    expect(load).toHaveBeenCalledTimes(1);
    expect(fake.init).toHaveBeenCalledWith({
      outboundLinks: true,
      domain: "example.com",
      transformRequest: expect.any(Function),
    });
    expect(fake.names()).toEqual(["pageview"]);
    expect(runner.status().plausible).toBe("active");
    expect(el()).toBeNull();
  });

  it("ends the page's engagement on withdrawal with the package's track", async () => {
    const { host, set } = makeHost({ analytics: true });
    runIntegrations([mod.plausibleAnalytics({ npm: npm(), domain: "example.com" })], host);
    await flush();
    fake.track.mockClear();
    set("analytics", false);
    expect(fake.track).toHaveBeenCalledWith("pageview", {});
    expect(fake.names()).toEqual(["pageview"]);
  });

  it("does not import or init again after a restart", async () => {
    const load = npm();
    const runner = runIntegrations(
      [mod.plausibleAnalytics({ npm: load, domain: "example.com" })],
      makeHost({ analytics: true }).host,
    );
    await flush();
    runner.stop();
    const next = runIntegrations(
      [mod.plausibleAnalytics({ npm: load, domain: "example.com" })],
      makeHost({ analytics: true }).host,
    );
    await flush();
    expect(next.status().plausible).toBe("active");
    expect(load).toHaveBeenCalledTimes(1);
    expect(fake.init).toHaveBeenCalledTimes(1);
  });

  it("marks error when the import fails and imports again on the next grant", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const load = npm();
    load.mockRejectedValueOnce(new Error("chunk failed"));
    const { host, set } = makeHost({ analytics: true });
    const runner = runIntegrations(
      [mod.plausibleAnalytics({ npm: load, domain: "example.com" })],
      host,
    );
    await flush();
    expect(runner.status().plausible).toBe("error");

    set("analytics", false);
    set("analytics", true);
    await flush();
    expect(load).toHaveBeenCalledTimes(2);
    expect(runner.status().plausible).toBe("active");
  });

  it("marks error when init throws, as when the site already called it", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    fake.init.mockImplementationOnce(() => {
      throw new Error("plausible.init() can only be called once");
    });
    const runner = runIntegrations(
      [mod.plausibleAnalytics({ npm: npm(), domain: "example.com" })],
      makeHost({ analytics: true }).host,
    );
    await flush();
    expect(runner.status().plausible).toBe("error");
  });
});

describe("plausibleEvent()", () => {
  it("sends nothing before Plausible has loaded, and calls the callback with no result", async () => {
    const { host, set } = makeHost();
    runIntegrations([mod.plausibleAnalytics({ scriptId: SCRIPT_ID })], host);
    const callback = vi.fn();
    expect(() => mod.plausibleEvent("Signup", { callback })).not.toThrow();
    set("analytics", true);
    await flush();
    // Granted, but the script is still loading.
    mod.plausibleEvent("Signup", { callback });
    expect(callback).toHaveBeenCalledTimes(2);
    expect(callback).toHaveBeenCalledWith();
    expect(fake.track).not.toHaveBeenCalled();
  });

  it("sends with consent once Plausible has loaded", async () => {
    await loadedScript();
    mod.plausibleEvent("Signup", { props: { plan: "pro" } });
    expect(fake.track).toHaveBeenLastCalledWith("Signup", { props: { plan: "pro" } });
    mod.plausibleEvent("Download");
    expect(fake.track).toHaveBeenLastCalledWith("Download", {});
    expect(fake.names()).toEqual(["pageview", "Signup", "Download"]);
  });

  it("drops events after a withdrawal and sends again after a re-grant", async () => {
    const { set } = await loadedScript();
    set("analytics", false);
    fake.track.mockClear();
    mod.plausibleEvent("Signup");
    expect(fake.track).not.toHaveBeenCalled();

    set("analytics", true);
    mod.plausibleEvent("Signup");
    expect(fake.names()).toEqual(["pageview", "Signup"]);
  });
});

describe("plausibleAnalytics() during SSR", () => {
  it("resolves setup without touching the DOM when there is no window", async () => {
    vi.stubGlobal("window", undefined);
    try {
      const integration = mod.plausibleAnalytics({ scriptId: SCRIPT_ID });
      const ctx = { granted: () => true, onConsentChange: () => () => {}, region: REGION };
      const control = (await integration.setup(ctx)) as SilenceControl;
      expect(() => control.silence()).not.toThrow();
      expect(() => control.resume()).not.toThrow();
      expect(() => mod.plausibleEvent("Signup")).not.toThrow();
    } finally {
      vi.unstubAllGlobals();
    }
    expect(el()).toBeNull();
  });
});
