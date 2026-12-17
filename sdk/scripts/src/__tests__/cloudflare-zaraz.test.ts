import {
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

// Zaraz's documented consent API, as far as the bridge uses it.
type FakeZaraz = {
  consent: {
    APIReady: boolean;
    purposes: Record<string, { name: string }>;
    modal: boolean;
    set: (choices: Record<string, boolean>) => void;
    getAll: () => Record<string, boolean>;
    sendQueuedEvents: () => void;
  };
  set: (key: string, value: unknown) => void;
  track: (name: string) => void;
};
const w = window as unknown as { zaraz?: FakeZaraz | undefined };

let writes: Record<string, boolean>[];
let googleWrites: unknown[];
// Zaraz calls in order, to check what happens before what.
let calls: string[];
// What Zaraz holds, as `getAll()` returns it.
let state: Record<string, boolean>;
function fakeZaraz(ready = true): FakeZaraz {
  const zaraz: FakeZaraz = {
    consent: {
      APIReady: ready,
      purposes: { Ana1: { name: "Analytics" }, Ads1: { name: "Ads" }, Oth1: { name: "Other" } },
      modal: false,
      set: (choices) => {
        writes.push({ ...choices });
        calls.push("set");
        Object.assign(state, choices);
      },
      getAll: () => ({ ...state }),
      sendQueuedEvents: () => {
        calls.push("sendQueuedEvents");
      },
    },
    set: (key, value) => {
      googleWrites.push([key, value]);
    },
    track: (name) => {
      calls.push(`track:${name}`);
    },
  };
  w.zaraz = zaraz;
  return zaraz;
}

const flush = () => new Promise((r) => setTimeout(r, 0));
const PURPOSES = { analytics: ["Ana1"], advertisement: ["Ads1"] };
const last = () => writes[writes.length - 1];

// The module is per page, so each test gets a fresh one, and its page listeners
// are removed so an earlier test's bridge cannot act on a later one.
let mod: typeof import("../cloudflare-zaraz.js");
let listeners: [string, EventListenerOrEventListenerObject][];

beforeEach(async () => {
  vi.resetModules();
  mod = await import("../cloudflare-zaraz.js");
  document.head.innerHTML = "";
  writes = [];
  googleWrites = [];
  calls = [];
  state = {};
  w.zaraz = undefined;
  document.cookie = "_ga=; max-age=0; path=/";
  document.cookie = "keep=; max-age=0; path=/";
  listeners = [];
  const add = document.addEventListener.bind(document);
  vi.spyOn(document, "addEventListener").mockImplementation((type, fn, options) => {
    listeners.push([type, fn]);
    add(type, fn, options);
  });
});
afterEach(() => {
  for (const [type, fn] of listeners) document.removeEventListener(type, fn);
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("cloudflareZaraz()", () => {
  it("returns one integration per category, each running for every visitor with no script", () => {
    const list = mod.cloudflareZaraz({ purposes: PURPOSES });
    expect(list.map((i) => [i.id, i.category, i.load, i.onRevoke])).toEqual([
      ["cloudflare-zaraz-analytics", "analytics", "immediately", "silence"],
      ["cloudflare-zaraz-advertisement", "advertisement", "immediately", "silence"],
    ]);
  });

  it("turns each listed purpose on only for a granted category, and every other purpose off", async () => {
    fakeZaraz();
    const { host } = makeHost({ analytics: true });
    runIntegrations(mod.cloudflareZaraz({ purposes: PURPOSES }), host);
    await flush();
    expect(writes).toEqual([{ Ana1: true, Ads1: false, Oth1: false }]);
    expect(document.querySelectorAll("script")).toHaveLength(0);
    expect(document.cookie).toBe("");
  });

  it("waits for Zaraz's consent API, then applies the current choice", async () => {
    const zaraz = fakeZaraz(false);
    const { host } = makeHost({ advertisement: true });
    runIntegrations(mod.cloudflareZaraz({ purposes: PURPOSES }), host);
    await flush();
    expect(writes).toEqual([]);

    zaraz.consent.APIReady = true;
    document.dispatchEvent(new Event("zarazConsentAPIReady"));
    await flush();
    expect(writes).toEqual([{ Ana1: false, Ads1: true, Oth1: false }]);
  });

  it("updates Zaraz once per consent change, with no reload", async () => {
    fakeZaraz();
    const { host, set } = makeHost();
    runIntegrations(mod.cloudflareZaraz({ purposes: PURPOSES }), host);
    await flush();
    set("analytics", true);
    await flush();
    expect(last()).toEqual({ Ana1: true, Ads1: false, Oth1: false });
    set("analytics", false);
    await flush();
    expect(last()).toEqual({ Ana1: false, Ads1: false, Oth1: false });
    expect(writes).toHaveLength(3);
  });

  it("logs one error for a purpose listed twice, and turns it on only when both categories are granted", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    fakeZaraz();
    const { host, set } = makeHost({ analytics: true });
    const purposes = { analytics: ["Ana1", "Oth1"], advertisement: ["Ads1", "Oth1"] };
    runIntegrations(mod.cloudflareZaraz({ purposes }), host);
    await flush();
    expect(error).toHaveBeenCalledTimes(1);
    expect(last()?.Oth1).toBe(false);
    set("advertisement", true);
    await flush();
    expect(last()?.Oth1).toBe(true);
  });

  it("turns a category's purposes off when the SDK is torn down", async () => {
    fakeZaraz();
    const { host } = makeHost({ analytics: true });
    const runner = runIntegrations(mod.cloudflareZaraz({ purposes: PURPOSES }), host);
    await flush();
    expect(last()?.Ana1).toBe(true);
    runner.stop();
    await flush();
    expect(last()?.Ana1).toBe(false);
  });

  it("deletes the cookies listed for a withdrawn category, and only those", async () => {
    fakeZaraz();
    document.cookie = "_ga=x; path=/";
    document.cookie = "keep=1; path=/";
    const { host, set } = makeHost({ analytics: true });
    runIntegrations(
      mod.cloudflareZaraz({ purposes: PURPOSES, cookies: { analytics: ["_ga"] } }),
      host,
    );
    await flush();
    set("analytics", false);
    expect(document.cookie).toBe("keep=1");
  });

  it("tries a refused update three times, then reports it once", async () => {
    vi.useFakeTimers();
    const zaraz = fakeZaraz();
    let tries = 0;
    zaraz.consent.set = () => {
      tries++;
      throw new Error("not now");
    };
    const onError = vi.fn();
    const { host } = makeHost({ analytics: true });
    runIntegrations(mod.cloudflareZaraz({ purposes: PURPOSES, onError }), host);
    await vi.advanceTimersByTimeAsync(2000);
    expect(tries).toBe(3);
    expect(onError).toHaveBeenCalledTimes(1);
    expect(String(onError.mock.calls[0]?.[0])).toContain("not now");
  });

  it("logs a refused update when there is no onError", async () => {
    vi.useFakeTimers();
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const zaraz = fakeZaraz();
    zaraz.consent.set = () => {
      throw new Error("not now");
    };
    const { host } = makeHost({ analytics: true });
    runIntegrations(mod.cloudflareZaraz({ purposes: PURPOSES }), host);
    await vi.advanceTimersByTimeAsync(2000);
    expect(error).toHaveBeenCalledTimes(1);
  });

  it("hides Zaraz's own consent pop-up, with one warning", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const zaraz = fakeZaraz();
    zaraz.consent.modal = true;
    const { host } = makeHost();
    runIntegrations(mod.cloudflareZaraz({ purposes: PURPOSES }), host);
    await flush();
    expect(zaraz.consent.modal).toBe(false);
    expect(warn.mock.calls.filter((c) => String(c[0]).includes("pop-up"))).toHaveLength(1);
  });

  it("does nothing on the server", async () => {
    vi.stubGlobal("window", undefined);
    try {
      const [first] = mod.cloudflareZaraz({ purposes: PURPOSES });
      const ctx: SetupCtx = {
        granted: () => false,
        onConsentChange: () => () => {},
        region: REGION,
      };
      const control = (await first?.setup(ctx)) as SilenceControl;
      await flush();
      expect(() => control.silence()).not.toThrow();
      expect(() => control.resume()).not.toThrow();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe("cloudflareZaraz() reloadOnRevoke", () => {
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

  it("reloads when a category is withdrawn, after switching its purposes off", async () => {
    fakeZaraz();
    const { host, set } = makeHost({ analytics: true });
    runIntegrations(mod.cloudflareZaraz({ purposes: PURPOSES, reloadOnRevoke: true }), host);
    await flush();
    set("analytics", false);
    expect(last()?.Ana1).toBe(false);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it("does not reload at start for a visitor who never granted the category", async () => {
    fakeZaraz();
    const { host } = makeHost();
    runIntegrations(mod.cloudflareZaraz({ purposes: PURPOSES, reloadOnRevoke: true }), host);
    await flush();
    await flush();
    expect(writes.length).toBeGreaterThan(0);
    expect(reload).not.toHaveBeenCalled();
  });

  it("does not reload by default, nor on teardown", async () => {
    fakeZaraz();
    const { host, set } = makeHost({ analytics: true });
    const runner = runIntegrations(mod.cloudflareZaraz({ purposes: PURPOSES }), host);
    await flush();
    set("analytics", false);
    runner.stop();
    expect(reload).not.toHaveBeenCalled();
  });
});

describe("cloudflareZaraz() googleConsentMode", () => {
  it("sends Google's signals through Zaraz on every change, from the categories' Google mapping", async () => {
    fakeZaraz();
    const { host, set } = makeHost({ analytics: true });
    const list = mod.cloudflareZaraz({ purposes: PURPOSES, googleConsentMode: true });
    expect(list.map((i) => i.category)).toContain("functional");
    runIntegrations(list, host);
    await flush();
    expect(googleWrites).toEqual([
      [
        "google_consent_update",
        {
          ad_storage: "denied",
          ad_user_data: "denied",
          ad_personalization: "denied",
          analytics_storage: "granted",
        },
      ],
    ]);
    set("advertisement", true);
    await flush();
    expect(googleWrites[1]).toEqual([
      "google_consent_update",
      {
        ad_storage: "granted",
        ad_user_data: "granted",
        ad_personalization: "granted",
        analytics_storage: "granted",
      },
    ]);
  });

  it("uses the signals given for the site's own categories", async () => {
    fakeZaraz();
    const { host } = makeHost({ marketing: true });
    runIntegrations(
      mod.cloudflareZaraz({
        purposes: { marketing: ["Ads1"] },
        googleConsentMode: true,
        googleSignals: { marketing: ["ad_storage"] },
      }),
      host,
    );
    await flush();
    expect(googleWrites[0]).toEqual([
      "google_consent_update",
      {
        ad_storage: "granted",
        ad_user_data: "denied",
        ad_personalization: "denied",
        analytics_storage: "denied",
      },
    ]);
  });

  it("sends nothing to Google by default", async () => {
    fakeZaraz();
    const { host } = makeHost({ advertisement: true });
    runIntegrations(mod.cloudflareZaraz({ purposes: PURPOSES }), host);
    await flush();
    expect(googleWrites).toEqual([]);
  });
});

describe("cloudflareZaraz() sendPageview", () => {
  it("sends the page view once, only after the purposes are set", async () => {
    fakeZaraz();
    // Zaraz's cookie still holds an older grant; CookieYes has no consent.
    state = { Ana1: true, Ads1: true, Oth1: true };
    const { host, set } = makeHost();
    runIntegrations(mod.cloudflareZaraz({ purposes: PURPOSES, sendPageview: true }), host);
    await flush();
    expect(calls).toEqual(["set", "track:Pageview"]);
    expect(writes[0]).toEqual({ Ana1: false, Ads1: false, Oth1: false });

    set("analytics", true);
    await flush();
    expect(calls.filter((c) => c === "track:Pageview")).toHaveLength(1);
  });

  it("waits for Zaraz's consent API before sending it", async () => {
    const zaraz = fakeZaraz(false);
    const { host } = makeHost();
    runIntegrations(mod.cloudflareZaraz({ purposes: PURPOSES, sendPageview: true }), host);
    await flush();
    expect(calls).toEqual([]);
    zaraz.consent.APIReady = true;
    document.dispatchEvent(new Event("zarazConsentAPIReady"));
    await flush();
    expect(calls).toEqual(["set", "track:Pageview"]);
  });

  it("sends no page view by default", async () => {
    fakeZaraz();
    runIntegrations(mod.cloudflareZaraz({ purposes: PURPOSES }), makeHost().host);
    await flush();
    expect(calls).toEqual(["set"]);
  });
});

describe("cloudflareZaraz() onReady", () => {
  it("is called once, after the first update", async () => {
    fakeZaraz();
    const onReady = vi.fn(() => calls.push("ready"));
    const { host, set } = makeHost();
    runIntegrations(mod.cloudflareZaraz({ purposes: PURPOSES, onReady }), host);
    await flush();
    set("analytics", true);
    await flush();
    expect(calls).toEqual(["set", "ready", "set"]);
  });

  it("is not called when Zaraz refuses the update", async () => {
    vi.useFakeTimers();
    const zaraz = fakeZaraz();
    zaraz.consent.set = () => {
      throw new Error("not now");
    };
    const onReady = vi.fn();
    runIntegrations(
      mod.cloudflareZaraz({ purposes: PURPOSES, onReady, onError: () => {} }),
      makeHost().host,
    );
    await vi.advanceTimersByTimeAsync(2000);
    expect(onReady).not.toHaveBeenCalled();
  });
});

describe("cloudflareZaraz() replayQueuedEvents", () => {
  it("sends the held page views when a category is granted, not when one is withdrawn", async () => {
    fakeZaraz();
    const { host, set } = makeHost();
    runIntegrations(mod.cloudflareZaraz({ purposes: PURPOSES, replayQueuedEvents: true }), host);
    await flush();
    expect(calls).toEqual(["set"]);

    set("analytics", true);
    await flush();
    expect(calls).toEqual(["set", "set", "sendQueuedEvents"]);
    set("analytics", false);
    await flush();
    expect(calls.filter((c) => c === "sendQueuedEvents")).toHaveLength(1);
  });

  it("sends them at start for a visitor who already granted a category", async () => {
    fakeZaraz();
    runIntegrations(
      mod.cloudflareZaraz({ purposes: PURPOSES, replayQueuedEvents: true }),
      makeHost({ analytics: true }).host,
    );
    await flush();
    expect(calls).toEqual(["set", "sendQueuedEvents"]);
  });

  it("sends nothing held back by default", async () => {
    fakeZaraz();
    const { host, set } = makeHost();
    runIntegrations(mod.cloudflareZaraz({ purposes: PURPOSES }), host);
    await flush();
    set("analytics", true);
    await flush();
    expect(calls).not.toContain("sendQueuedEvents");
  });
});

describe("cloudflareZaraz() outside changes", () => {
  const changed = () => document.dispatchEvent(new Event("zarazConsentChoicesUpdated"));

  it("puts back a purpose changed outside CookieYes", async () => {
    fakeZaraz();
    runIntegrations(
      mod.cloudflareZaraz({ purposes: PURPOSES }),
      makeHost({ analytics: true }).host,
    );
    await flush();
    state.Ads1 = true;
    changed();
    await flush();
    expect(writes).toHaveLength(2);
    expect(state).toEqual({ Ana1: true, Ads1: false, Oth1: false });
  });

  it("does not loop on, or count, the bridge's own updates when Zaraz reports them", async () => {
    const zaraz = fakeZaraz();
    const set = zaraz.consent.set;
    zaraz.consent.set = (choices) => {
      set(choices);
      changed();
    };
    const onError = vi.fn();
    const host = makeHost();
    runIntegrations(mod.cloudflareZaraz({ purposes: PURPOSES, onError }), host.host);
    await flush();
    for (const value of [true, false, true, false]) {
      host.set("analytics", value);
      await flush();
    }
    expect(writes).toHaveLength(5);
    expect(onError).not.toHaveBeenCalled();
  });

  it("stops after three put-backs on a page, and reports it once", async () => {
    const zaraz = fakeZaraz();
    // Another script grants everything again after each change.
    zaraz.consent.getAll = () => ({ Ana1: true, Ads1: true, Oth1: true });
    const onError = vi.fn();
    runIntegrations(mod.cloudflareZaraz({ purposes: PURPOSES, onError }), makeHost().host);
    await flush();
    for (let i = 0; i < 6; i++) {
      changed();
      await flush();
    }
    expect(writes).toHaveLength(4);
    expect(onError).toHaveBeenCalledTimes(1);
    expect(String(onError.mock.calls[0]?.[0])).toContain("Another script");
  });

  it("ignores changes before the bridge's first update", async () => {
    fakeZaraz(false);
    runIntegrations(mod.cloudflareZaraz({ purposes: PURPOSES }), makeHost().host);
    await flush();
    changed();
    await flush();
    expect(writes).toEqual([]);
  });
});

describe('cloudflareZaraz() loadMode: "after-consent"', () => {
  const el = () => document.getElementById("cky-cloudflare-zaraz") as HTMLScriptElement | null;

  it("adds Zaraz's script once, only when a listed category is granted", async () => {
    const { host, set } = makeHost();
    runIntegrations(mod.cloudflareZaraz({ purposes: PURPOSES, loadMode: "after-consent" }), host);
    await flush();
    expect(el()).toBeNull();

    set("analytics", true);
    await flush();
    expect(el()?.getAttribute("src")).toBe("/cdn-cgi/zaraz/i.js");
    expect(el()?.referrerPolicy).toBe("origin");
    set("advertisement", true);
    await flush();
    expect(document.querySelectorAll("script")).toHaveLength(1);
  });

  it("warns once and adds nothing when Cloudflare already added Zaraz", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    fakeZaraz();
    const { host } = makeHost({ analytics: true });
    runIntegrations(mod.cloudflareZaraz({ purposes: PURPOSES, loadMode: "after-consent" }), host);
    await flush();
    expect(el()).toBeNull();
    expect(warn.mock.calls.filter((c) => String(c[0]).includes("Auto-inject"))).toHaveLength(1);
  });
});

describe("cloudflareZaraz() development warnings", () => {
  it("names a listed ID that is not a Zaraz purpose, and a purpose in no category", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    fakeZaraz();
    const { host } = makeHost();
    runIntegrations(mod.cloudflareZaraz({ purposes: { analytics: ["Nope"] } }), host);
    await flush();
    const messages = warn.mock.calls.map((c) => String(c[0]));
    expect(messages.some((m) => m.includes('"Nope"') && m.includes("Ana1 (Analytics)"))).toBe(true);
    expect(messages.filter((m) => m.includes("in no category"))).toHaveLength(3);
  });

  it("reads each purpose's ID and name, whether the name is plain or per language", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const zaraz = fakeZaraz();
    (zaraz.consent as { purposes: unknown }).purposes = {
      a: { id: "Ana1", name: { en: "Analytics", de: "Analyse" } },
      b: { id: "Ads1", name: "Ads" },
    };
    runIntegrations(mod.cloudflareZaraz({ purposes: { analytics: ["Nope"] } }), makeHost().host);
    await flush();
    expect(writes).toEqual([{ Ana1: false, Ads1: false }]);
    const messages = warn.mock.calls.map((c) => String(c[0]));
    expect(messages.some((m) => m.includes("Ana1 (Analytics), Ads1 (Ads)"))).toBe(true);
  });

  it("says when Zaraz is missing, or its consent API never gets ready", async () => {
    vi.useFakeTimers();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { host } = makeHost();
    runIntegrations(mod.cloudflareZaraz({ purposes: PURPOSES }), host);
    await vi.advanceTimersByTimeAsync(6000);
    expect(warn.mock.calls.filter((c) => String(c[0]).includes("not on this page"))).toHaveLength(
      1,
    );

    vi.resetModules();
    mod = await import("../cloudflare-zaraz.js");
    fakeZaraz(false);
    runIntegrations(mod.cloudflareZaraz({ purposes: PURPOSES }), makeHost().host);
    await vi.advanceTimersByTimeAsync(6000);
    expect(warn.mock.calls.filter((c) => String(c[0]).includes("Consent Management"))).toHaveLength(
      1,
    );
  });
});
