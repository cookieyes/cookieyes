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

type Push = { push: (command: unknown[]) => unknown };
type CrispWindow = {
  $crisp?: (unknown[] & Push) | Push | undefined;
  CRISP_WEBSITE_ID?: string | undefined;
  CRISP_TOKEN_ID?: string | undefined;
  CRISP_RUNTIME_CONFIG?: Record<string, unknown> | undefined;
  CRISP_COOKIE_DOMAIN?: string | undefined;
  CRISP_COOKIE_EXPIRE?: number | undefined;
  CRISP_READY_TRIGGER?: (() => void) | undefined;
};
const w = window as unknown as CrispWindow;

const SITE = "1a2b3c4d-0000-4000-8000-000000000000";
const flush = () => new Promise((r) => setTimeout(r, 0));
const el = () => document.getElementById("cky-crisp") as HTMLScriptElement | null;

// What Crisp does: the loader loads first; about two seconds later the client
// runs the queued commands, replaces `$crisp` with its own object and calls the
// documented ready callback.
let sent: unknown[][];
const loaderLoads = () => el()?.dispatchEvent(new Event("load"));
function crispReady() {
  const queue = w.$crisp as unknown[][] | undefined;
  for (const command of queue ?? []) sent.push(command);
  w.$crisp = {
    push: (command: unknown[]) => {
      sent.push(command);
      return 0;
    },
  };
  w.CRISP_READY_TRIGGER?.();
}

const STORED = ["crisp-client%2Fsession%2Fabc", "crisp-client%2Fsocket%2Fabc"];
/** What Crisp stores on this site, plus one unrelated cookie and key. */
function crispStored() {
  for (const name of STORED) document.cookie = `${name}=x; path=/`;
  document.cookie = "keep=1; path=/";
  localStorage.setItem("crisp-client/session/abc", "x");
  localStorage.setItem("keep", "1");
}

// The module is per page, so each test gets a fresh one. Its page listeners are
// removed after each test, so an earlier test's module cannot act on a later one.
let mod: typeof import("../crisp.js");
let listeners: [string, EventListenerOrEventListenerObject][];

beforeEach(async () => {
  vi.resetModules();
  mod = await import("../crisp.js");
  document.head.innerHTML = "";
  sent = [];
  for (const key of Object.keys(w) as (keyof CrispWindow)[]) {
    if (key === "$crisp" || key.startsWith("CRISP_")) delete w[key];
  }
  for (const name of [...STORED, "keep"]) document.cookie = `${name}=; max-age=0; path=/`;
  localStorage.clear();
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

/** Granted, loaded and ready. */
async function loaded(config: Partial<Parameters<typeof mod.crisp>[0]> = {}) {
  const ctl = makeHost({ functional: true });
  const runner = runIntegrations([mod.crisp({ websiteId: SITE, ...config })], ctl.host);
  await flush();
  loaderLoads();
  crispReady();
  await flush();
  sent = [];
  return { ...ctl, runner };
}

describe("crisp()", () => {
  it("loads nothing and sets no global before consent", async () => {
    const { host } = makeHost();
    runIntegrations([mod.crisp({ websiteId: SITE })], host);
    await flush();
    expect(el()).toBeNull();
    expect(w.$crisp).toBeUndefined();
    expect(w.CRISP_WEBSITE_ID).toBeUndefined();
  });

  it("loads l.js once on grant, with the trimmed website id (loading, then active)", async () => {
    const { host, set } = makeHost();
    const runner = runIntegrations([mod.crisp({ websiteId: ` ${SITE} ` })], host);
    set("functional", true);
    await flush();
    expect(el()?.src).toBe("https://client.crisp.chat/l.js");
    expect(w.CRISP_WEBSITE_ID).toBe(SITE);
    expect(Array.isArray(w.$crisp)).toBe(true);
    expect(runner.status().crisp).toBe("loading");

    loaderLoads();
    await flush();
    await flush();
    expect(document.querySelectorAll("script")).toHaveLength(1);
    expect(runner.status().crisp).toBe("active");
  });

  it("passes the options Crisp reads on load, safe mode first", async () => {
    const { host } = makeHost({ functional: true });
    runIntegrations(
      [
        mod.crisp({
          websiteId: SITE,
          locale: "fr",
          sessionMerge: true,
          lockMaximized: true,
          lockFullView: true,
          disableFullView: true,
          cookieDomain: "example.com",
          cookieExpire: 86400,
          safeMode: true,
          scriptUrl: "https://proxy.example.com/l.js",
        }),
      ],
      host,
    );
    await flush();
    expect(el()?.src).toBe("https://proxy.example.com/l.js");
    expect(w.CRISP_RUNTIME_CONFIG).toEqual({
      locale: "fr",
      session_merge: true,
      lock_maximized: true,
      lock_full_view: true,
      disable_full_view: true,
    });
    expect(w.CRISP_COOKIE_DOMAIN).toBe("example.com");
    expect(w.CRISP_COOKIE_EXPIRE).toBe(86400);
    crispReady();
    expect(sent[0]).toEqual(["safe", true]);
  });

  it("on withdrawal hides the chat, drops every $crisp call and deletes what Crisp stored", async () => {
    const { set, runner } = await loaded();
    crispStored();
    set("functional", false);

    expect(sent).toEqual([
      ["do", "chat:close"],
      ["do", "chat:hide"],
    ]);
    w.$crisp?.push(["do", "chat:open"]);
    expect(sent).toHaveLength(2);
    expect(document.cookie).toBe("keep=1");
    expect(localStorage.getItem("crisp-client/session/abc")).toBeNull();
    expect(localStorage.getItem("keep")).toBe("1");
    expect(runner.status().crisp).toBe("silenced");
  });

  it("on re-grant puts the real $crisp back and shows the chat, without a second copy", async () => {
    const { set, runner } = await loaded();
    set("functional", false);
    set("functional", true);

    w.$crisp?.push(["do", "chat:open"]);
    expect(sent.slice(2)).toEqual([
      ["do", "chat:show"],
      ["do", "chat:open"],
    ]);
    expect(document.querySelectorAll("script")).toHaveLength(1);
    expect(runner.status().crisp).toBe("active");
  });

  it("after a withdrawal deletes what Crisp stores later, when the page is hidden or left", async () => {
    const { set } = await loaded();
    set("functional", false);

    crispStored();
    document.dispatchEvent(new Event("visibilitychange", { bubbles: true }));
    expect(document.cookie).toBe("keep=1");
    expect(Object.keys(localStorage)).toEqual(["keep"]);

    crispStored();
    window.dispatchEvent(new Event("pagehide"));
    expect(document.cookie).toBe("keep=1");

    // After a re-grant they are Crisp's to keep again.
    set("functional", true);
    await flush();
    crispStored();
    window.dispatchEvent(new Event("pagehide"));
    expect(document.cookie).toContain("crisp-client%2Fsession%2Fabc=x");
  });

  it("applies a withdrawal again when Crisp becomes ready, deleting the cookie it wrote meanwhile", async () => {
    const { host, set } = makeHost({ functional: true });
    const runner = runIntegrations([mod.crisp({ websiteId: SITE })], host);
    await flush();
    set("functional", false);
    loaderLoads();
    await flush();
    await flush();
    expect(runner.status().crisp).toBe("silenced");

    // Crisp writes its session about two seconds after the loader, then is ready.
    crispStored();
    crispReady();
    expect(sent).toContainEqual(["do", "chat:hide"]);
    expect(document.cookie).toBe("keep=1");
    const before = sent.length;
    w.$crisp?.push(["do", "chat:open"]);
    expect(sent).toHaveLength(before);
  });

  it("keeps the chat and its cookies when the SDK restarts with consent still granted", async () => {
    const { runner, host } = await loaded();
    crispStored();
    runner.stop();
    expect(document.cookie).toContain("crisp-client%2Fsession%2Fabc=x");
    expect(sent).toEqual([]);

    const next = runIntegrations([mod.crisp({ websiteId: SITE })], host);
    await flush();
    await flush();
    expect(next.status().crisp).toBe("active");
    expect(document.querySelectorAll("script")).toHaveLength(1);
    mod.crispEvent("Upgraded");
    expect(sent).toContainEqual(["set", "session:event", [[["Upgraded", {}]]]]);
  });

  it("goes to error when the script fails, removes its queue, and loads once on the retry", async () => {
    const { host, set } = makeHost({ functional: true });
    const runner = runIntegrations([mod.crisp({ websiteId: SITE })], host);
    await flush();
    el()?.dispatchEvent(new Event("error"));
    await flush();
    expect(runner.status().crisp).toBe("error");
    expect(el()).toBeNull();
    expect(w.$crisp).toBeUndefined();
    expect(mod.crispOpen()).toBe(false);

    set("functional", true);
    await flush();
    expect(runner.status().crisp).toBe("loading");
    expect(document.querySelectorAll("script")).toHaveLength(1);
  });

  it("does not show a chat the site hid while Crisp was loading", async () => {
    runIntegrations([mod.crisp({ websiteId: SITE })], makeHost({ functional: true }).host);
    await flush();
    mod.crispHide();
    loaderLoads();
    await flush();
    crispReady();
    expect(sent).toContainEqual(["do", "chat:hide"]);
    expect(sent).not.toContainEqual(["do", "chat:show"]);
  });

  it("warns once, and keeps a $crisp the site already had when the script fails", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const own = Object.assign([], { push: () => 0 });
    w.$crisp = own;
    const { host } = makeHost({ functional: true });
    runIntegrations([mod.crisp({ websiteId: SITE })], host);
    await flush();
    el()?.dispatchEvent(new Event("error"));
    await flush();
    expect(w.$crisp).toBe(own);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).toContain("already on the page");
  });

  it("still calls the site's own ready callback", async () => {
    const siteReady = vi.fn();
    w.CRISP_READY_TRIGGER = siteReady;
    await loaded();
    expect(siteReady).toHaveBeenCalledTimes(1);
  });

  it("does not load with an empty website id", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const { host } = makeHost({ functional: true });
    runIntegrations([mod.crisp({ websiteId: " " })], host);
    await flush();
    expect(el()).toBeNull();
    expect(error).toHaveBeenCalledTimes(1);
  });

  it("resolves setup, silence and resume without touching the DOM when there is no window", async () => {
    vi.stubGlobal("window", undefined);
    try {
      const integration: Integration = mod.crisp({ websiteId: SITE });
      const ctx: SetupCtx = {
        granted: () => false,
        onConsentChange: () => () => {},
        region: REGION,
      };
      const control = (await integration.setup(ctx)) as SilenceControl;
      expect(() => control.silence()).not.toThrow();
      expect(() => control.resume()).not.toThrow();
      expect(mod.crispOpen()).toBe(false);
    } finally {
      vi.unstubAllGlobals();
    }
    expect(el()).toBeNull();
  });
});

describe("crisp() loadMode: on-open", () => {
  it("loads nothing on grant, then loads and opens the chat on the first crispOpen()", async () => {
    const { host } = makeHost({ functional: true });
    const runner = runIntegrations([mod.crisp({ websiteId: SITE, loadMode: "on-open" })], host);
    await flush();
    await flush();
    expect(el()).toBeNull();
    expect(w.$crisp).toBeUndefined();
    expect(runner.status().crisp).toBe("active");

    expect(mod.crispOpen()).toBe(true);
    expect(el()?.src).toBe("https://client.crisp.chat/l.js");
    loaderLoads();
    crispReady();
    expect(sent).toEqual([
      ["do", "chat:show"],
      ["do", "chat:open"],
    ]);
    mod.crispOpen();
    expect(document.querySelectorAll("script")).toHaveLength(1);
  });

  it("loads at once for a returning visitor who has a Crisp session", async () => {
    document.cookie = `crisp-client%2Fsession%2F${SITE}=x; path=/`;
    const { host } = makeHost({ functional: true });
    runIntegrations([mod.crisp({ websiteId: SITE, loadMode: "on-open" })], host);
    await flush();
    expect(el()).not.toBeNull();
    document.cookie = `crisp-client%2Fsession%2F${SITE}=; max-age=0; path=/`;
  });

  it("does not load without consent, and crispOpen() says so", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { host } = makeHost();
    runIntegrations([mod.crisp({ websiteId: SITE, loadMode: "on-open" })], host);
    await flush();
    expect(mod.crispOpen()).toBe(false);
    expect(mod.crispOpen()).toBe(false);
    expect(el()).toBeNull();
    expect(warn).toHaveBeenCalledTimes(1);
  });
});

describe("crisp() reloadOnRevoke", () => {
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
    crispStored();
    set("functional", false);
    expect(reload).toHaveBeenCalledTimes(1);
    expect(document.cookie).toBe("keep=1");
  });

  it("does not reload by default", async () => {
    const { set } = await loaded();
    set("functional", false);
    expect(reload).not.toHaveBeenCalled();
  });

  it("does not reload when the SDK is torn down with consent still granted", async () => {
    const { runner } = await loaded({ reloadOnRevoke: true });
    runner.stop();
    expect(reload).not.toHaveBeenCalled();
  });
});

describe("crispIdentify() and crispReset()", () => {
  it("keeps details in memory before consent and passes them once Crisp is ready", async () => {
    mod.crispIdentify({ email: "ada@example.com", emailSignature: "sig", tokenId: "tok-1" });
    mod.crispIdentify({ nickname: "Ada" });
    const { host, set } = makeHost();
    runIntegrations([mod.crisp({ websiteId: SITE })], host);
    await flush();
    expect(w.$crisp).toBeUndefined();

    set("functional", true);
    await flush();
    expect(w.CRISP_TOKEN_ID).toBe("tok-1");
    crispReady();
    expect(sent).toEqual([
      ["set", "user:email", ["ada@example.com", "sig"]],
      ["set", "user:nickname", ["Ada"]],
    ]);
  });

  it("sends no details, events or token when consent is withdrawn while Crisp starts", async () => {
    mod.crispIdentify({ email: "ada@example.com", phone: "+15551234567", tokenId: "tok-1" });
    const { host, set } = makeHost({ functional: true });
    runIntegrations([mod.crisp({ websiteId: SITE })], host);
    await flush();
    mod.crispEvent("Viewed pricing");
    expect(w.CRISP_TOKEN_ID).toBe("tok-1");

    set("functional", false);
    // At once: Crisp's loader reads the token as soon as it runs.
    expect(w.CRISP_TOKEN_ID).toBeUndefined();
    loaderLoads();
    await flush();
    crispReady();
    expect(sent.filter((command) => command[0] === "set")).toEqual([]);
  });

  it("passes the details once Crisp is ready when the visitor accepts again while it starts", async () => {
    mod.crispIdentify({ email: "ada@example.com", tokenId: "tok-1" });
    const { host, set } = makeHost({ functional: true });
    runIntegrations([mod.crisp({ websiteId: SITE })], host);
    await flush();
    mod.crispEvent("Viewed pricing");
    set("functional", false);
    set("functional", true);
    expect(w.CRISP_TOKEN_ID).toBe("tok-1");
    loaderLoads();
    await flush();
    crispReady();
    expect(sent.filter((command) => command[0] === "set")).toEqual([
      ["set", "user:email", ["ada@example.com"]],
    ]);
  });

  it("sends details at once with consent, and resets the session for a new token", async () => {
    await loaded();
    mod.crispIdentify({
      email: "ada@example.com",
      phone: "+15551234567",
      data: { plan: "pro", seats: 3 },
      segments: ["customer"],
      tokenId: "tok-2",
    });
    expect(sent).toEqual([
      ["set", "user:email", ["ada@example.com"]],
      ["set", "user:phone", ["+15551234567"]],
      [
        "set",
        "session:data",
        [
          [
            ["plan", "pro"],
            ["seats", 3],
          ],
        ],
      ],
      ["set", "session:segments", [["customer"]]],
      ["do", "session:reset"],
    ]);
    expect(w.CRISP_TOKEN_ID).toBe("tok-2");
  });

  it("forgets the visitor on reset: token, details in memory and the session", async () => {
    mod.crispIdentify({ email: "ada@example.com", tokenId: "tok-1" });
    mod.crispReset();
    const { set } = await loaded();
    expect(w.CRISP_TOKEN_ID).toBeUndefined();

    mod.crispIdentify({ tokenId: "tok-3" });
    sent = [];
    mod.crispReset();
    expect(w.CRISP_TOKEN_ID).toBeUndefined();
    expect(sent).toEqual([["do", "session:reset"]]);

    set("functional", false);
    sent = [];
    mod.crispReset();
    expect(sent).toEqual([]);
  });

  it("warns once in development when a token looks like an email, without logging it", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    mod.crispIdentify({ tokenId: "ada@example.com" });
    mod.crispIdentify({ tokenId: "ada@example.com" });
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).not.toContain("ada@example.com");
  });
});

describe("crispEvent(), crispClose(), crispShow() and crispHide()", () => {
  it("drop calls before consent and after withdrawal, with one warning in development", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { set } = await loaded();
    set("functional", false);
    sent = [];
    mod.crispEvent("Upgraded");
    mod.crispShow();
    mod.crispHide();
    mod.crispClose();
    expect(sent).toEqual([]);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("send Crisp's exact calls with consent", async () => {
    await loaded();
    mod.crispEvent("Upgraded", { plan: "pro" }, "green");
    mod.crispShow();
    mod.crispHide();
    mod.crispClose();
    expect(sent).toEqual([
      ["set", "session:event", [[["Upgraded", { plan: "pro" }, "green"]]]],
      ["do", "chat:show"],
      ["do", "chat:hide"],
      ["do", "chat:close"],
    ]);
  });
});
