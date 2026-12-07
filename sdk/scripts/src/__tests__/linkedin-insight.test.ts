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

type Lintrk = ((command: string, data?: unknown) => void) & { q?: unknown[][] | undefined };
type LinkedInWindow = {
  lintrk?: Lintrk | undefined;
  _linkedin_partner_id?: string | undefined;
  _linkedin_data_partner_ids?: string[] | undefined;
  _linkedin_event_id?: string | undefined;
};
const w = window as unknown as LinkedInWindow;

const PARTNER = "1234567";
const flush = () => new Promise((r) => setTimeout(r, 0));
const el = () => document.getElementById("cky-linkedin-insight") as HTMLScriptElement | null;
const fireError = () => el()?.dispatchEvent(new Event("error"));

// What LinkedIn's script does when it runs: it replays the queued calls and puts
// the real `lintrk` on the page.
let sent: unknown[][];
function scriptRuns() {
  const queued = w.lintrk?.q ?? [];
  w.lintrk = (command, data) => {
    sent.push([command, data]);
  };
  for (const call of queued) sent.push(call);
  el()?.dispatchEvent(new Event("load"));
}

// The module is per page, so each test gets a fresh one.
let mod: typeof import("../linkedin-insight.js");

beforeEach(async () => {
  vi.resetModules();
  mod = await import("../linkedin-insight.js");
  document.head.innerHTML = "";
  sent = [];
  w.lintrk = undefined;
  w._linkedin_partner_id = undefined;
  w._linkedin_data_partner_ids = undefined;
  w._linkedin_event_id = undefined;
  for (const name of ["li_fat_id", "li_giant", "li_adsId", "keep"]) {
    document.cookie = `${name}=; max-age=0; path=/`;
  }
  localStorage.clear();
});
afterEach(() => {
  vi.restoreAllMocks();
});

/** Granted and loaded. */
async function loaded(config: Partial<Parameters<typeof mod.linkedinInsight>[0]> = {}) {
  const ctl = makeHost({ advertisement: true });
  const runner = runIntegrations(
    [mod.linkedinInsight({ partnerId: PARTNER, ...config })],
    ctl.host,
  );
  await flush();
  scriptRuns();
  await flush();
  return { ...ctl, runner };
}

/** What the tag stores on this site after a visit from a LinkedIn ad, plus one unrelated cookie and key. */
function tagStored() {
  document.cookie = "li_fat_id=click; path=/";
  document.cookie = "li_giant=group; path=/";
  document.cookie = "li_adsId=id; path=/";
  document.cookie = "keep=1; path=/";
  localStorage.setItem("li_adsId", "a");
  localStorage.setItem("li_hem", "h");
  localStorage.setItem("keep", "1");
}

/** A `lintrk` call from site code must not throw and must not reach LinkedIn. */
function expectLintrkDropped() {
  const before = sent.length;
  expect(typeof w.lintrk).toBe("function");
  (w.lintrk as Lintrk)("track", { conversion_id: 1 });
  expect(sent).toHaveLength(before);
}

/** What a real withdrawal sends: an empty email, which clears the hashed one the script keeps. */
const CLEAR_EMAIL = ["setUserData", { email: "" }];

describe("linkedinInsight()", () => {
  it("loads nothing and sets no global before consent", async () => {
    const { host } = makeHost();
    runIntegrations([mod.linkedinInsight({ partnerId: PARTNER })], host);
    await flush();
    expect(el()).toBeNull();
    expect(w.lintrk).toBeUndefined();
    expect(w._linkedin_partner_id).toBeUndefined();
    expect(w._linkedin_data_partner_ids).toBeUndefined();
  });

  it("adds LinkedIn's snippet once on grant (loading, then active)", async () => {
    const { host, set } = makeHost();
    const runner = runIntegrations([mod.linkedinInsight({ partnerId: ` ${PARTNER} ` })], host);
    set("advertisement", true);
    await flush();
    expect(el()?.src).toBe("https://snap.licdn.com/li.lms-analytics/insight.min.js");
    expect(w._linkedin_partner_id).toBe(PARTNER);
    expect(w._linkedin_data_partner_ids).toEqual([PARTNER]);
    expect(w.lintrk?.q).toEqual([]);
    expect(runner.status()["linkedin-insight"]).toBe("loading");

    scriptRuns();
    await flush();
    set("advertisement", true);
    await flush();
    expect(runner.status()["linkedin-insight"]).toBe("active");
    expect(document.querySelectorAll("script")).toHaveLength(1);
  });

  it("registers several partner ids, the first as _linkedin_partner_id", async () => {
    await loaded({ partnerId: ["111", "222", "222"] });
    expect(w._linkedin_partner_id).toBe("111");
    expect(w._linkedin_data_partner_ids).toEqual(["111", "222"]);
  });

  it("keeps partner ids and queued calls that were already on the page", async () => {
    w._linkedin_partner_id = "999";
    w._linkedin_data_partner_ids = ["999"];
    const queue: Lintrk = (command, data) => {
      queue.q?.push([command, data]);
    };
    queue.q = [["track", { conversion_id: 5 }]];
    w.lintrk = queue;
    const { set } = await loaded();
    expect(w._linkedin_partner_id).toBe("999");
    expect(w._linkedin_data_partner_ids).toEqual(["999", PARTNER]);
    expect(sent).toEqual([["track", { conversion_id: 5 }]]);

    set("advertisement", false);
    expect(w._linkedin_partner_id).toBe("999");
    expect(w._linkedin_data_partner_ids).toEqual(["999"]);
  });

  it.each([[[]], [["abc"]], [["123abc"]], [["urn:li:123"]], [["123", "abc"]]])(
    "logs one error and loads nothing for partnerId %j",
    async (partnerId) => {
      const error = vi.spyOn(console, "error").mockImplementation(() => {});
      const { host } = makeHost({ advertisement: true });
      runIntegrations([mod.linkedinInsight({ partnerId })], host);
      await flush();
      expect(error).toHaveBeenCalledTimes(1);
      expect(el()).toBeNull();
      expect(w.lintrk).toBeUndefined();
    },
  );

  it("on withdrawal clears the hashed email, drops lintrk calls, removes the partner ids and deletes what the tag stored", async () => {
    const { set, runner } = await loaded();
    tagStored();
    set("advertisement", false);

    expect(sent).toEqual([CLEAR_EMAIL]);
    expectLintrkDropped();
    expect(w._linkedin_partner_id).toBeUndefined();
    expect(w._linkedin_data_partner_ids).toBeUndefined();
    expect(document.cookie).toBe("keep=1");
    expect(localStorage.getItem("li_adsId")).toBeNull();
    expect(localStorage.getItem("li_hem")).toBeNull();
    expect(localStorage.getItem("keep")).toBe("1");
    expect(runner.status()["linkedin-insight"]).toBe("silenced");
  });

  it("on re-grant puts lintrk and the partner ids back, without a second copy", async () => {
    const { set, runner } = await loaded();
    set("advertisement", false);
    set("advertisement", true);

    expect(w._linkedin_data_partner_ids).toEqual([PARTNER]);
    w.lintrk?.("track", { conversion_id: 2 });
    expect(sent).toEqual([CLEAR_EMAIL, ["track", { conversion_id: 2 }]]);
    expect(document.querySelectorAll("script")).toHaveLength(1);
    expect(runner.status()["linkedin-insight"]).toBe("active");
  });

  it("keeps the ad click when the SDK restarts with consent still granted, and loads no second copy", async () => {
    const { runner, host } = await loaded();
    tagStored();
    runner.stop();
    expect(document.cookie).toContain("li_fat_id=click");
    expect(sent).toEqual([]);

    const next = runIntegrations([mod.linkedinInsight({ partnerId: PARTNER })], host);
    await flush();
    await flush();
    expect(next.status()["linkedin-insight"]).toBe("active");
    expect(document.querySelectorAll("script")).toHaveLength(1);
    mod.linkedinTrack(4);
    expect(sent).toEqual([["track", { conversion_id: 4 }]]);
  });

  it("keeps tracking on when the SDK restarts while the script is still loading", async () => {
    const { host } = makeHost({ advertisement: true });
    const first = runIntegrations([mod.linkedinInsight({ partnerId: PARTNER })], host);
    await flush();
    first.stop();
    const next = runIntegrations([mod.linkedinInsight({ partnerId: PARTNER })], host);
    await flush();
    scriptRuns();
    await flush();
    await flush();

    expect(next.status()["linkedin-insight"]).toBe("active");
    expect(w._linkedin_data_partner_ids).toEqual([PARTNER]);
    mod.linkedinTrack(3);
    expect(sent).toEqual([["track", { conversion_id: 3 }]]);
  });

  it("keeps tracking on when the SDK restarts between the load and the end of setup", async () => {
    const { host } = makeHost({ advertisement: true });
    const first = runIntegrations([mod.linkedinInsight({ partnerId: PARTNER })], host);
    await flush();
    first.stop();
    scriptRuns();
    const next = runIntegrations([mod.linkedinInsight({ partnerId: PARTNER })], host);
    await flush();
    await flush();

    expect(next.status()["linkedin-insight"]).toBe("active");
    mod.linkedinTrack(6);
    expect(sent).toEqual([["track", { conversion_id: 6 }]]);
  });

  it("drops calls made after a withdrawal while the script is still loading", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const { host, set } = makeHost({ advertisement: true });
    const runner = runIntegrations([mod.linkedinInsight({ partnerId: PARTNER })], host);
    await flush();
    mod.linkedinTrack(7);
    set("advertisement", false);
    expect(w._linkedin_data_partner_ids).toBeUndefined();
    mod.linkedinTrack(8);
    w.lintrk?.("track", { conversion_id: 9 });
    scriptRuns();
    await flush();
    await flush();

    // Only the clearing call that every withdrawal makes once the script runs.
    expect(sent).toEqual([CLEAR_EMAIL]);
    expect(runner.status()["linkedin-insight"]).toBe("silenced");
  });

  it("sends no partner id when consent is withdrawn before setup even runs", async () => {
    const { host, set } = makeHost();
    const runner = runIntegrations([mod.linkedinInsight({ partnerId: PARTNER })], host);
    set("advertisement", true);
    set("advertisement", false);
    await flush();
    expect(w._linkedin_data_partner_ids).toBeUndefined();
    scriptRuns();
    await flush();
    await flush();
    expect(sent).toEqual([CLEAR_EMAIL]);
    expect(runner.status()["linkedin-insight"]).toBe("silenced");
  });

  it("keeps queued calls when consent comes back while the script is still loading", async () => {
    const { host, set } = makeHost({ advertisement: true });
    const runner = runIntegrations([mod.linkedinInsight({ partnerId: PARTNER })], host);
    await flush();
    set("advertisement", false);
    set("advertisement", true);
    mod.linkedinTrack(10);
    scriptRuns();
    await flush();
    await flush();

    expect(sent).toEqual([["track", { conversion_id: 10 }]]);
    expect(runner.status()["linkedin-insight"]).toBe("active");
  });

  it("registers the ids of a second instance that joins a load in progress", async () => {
    const { host } = makeHost({ advertisement: true });
    runIntegrations(
      [
        mod.linkedinInsight({ partnerId: "111", id: "li-a" }),
        mod.linkedinInsight({ partnerId: "222", id: "li-b" }),
      ],
      host,
    );
    await flush();
    expect(document.querySelectorAll("script")).toHaveLength(1);
    expect(w._linkedin_data_partner_ids).toEqual(["111", "222"]);
  });

  it("goes to error when the script fails, undoes the snippet, and retries on the next grant", async () => {
    const { host, set } = makeHost({ advertisement: true });
    const runner = runIntegrations([mod.linkedinInsight({ partnerId: PARTNER })], host);
    await flush();
    fireError();
    await flush();
    expect(runner.status()["linkedin-insight"]).toBe("error");
    expect(el()).toBeNull();
    expect(w.lintrk).toBeUndefined();
    expect(w._linkedin_data_partner_ids).toBeUndefined();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    mod.linkedinTrack(1);
    expect(warn).toHaveBeenCalledTimes(1);

    set("advertisement", true);
    await flush();
    expect(el()).not.toBeNull();
    expect(runner.status()["linkedin-insight"]).toBe("loading");
  });

  it("leaves a lintrk the site already had when the script fails to load", async () => {
    const own: Lintrk = () => {};
    w.lintrk = own;
    const { host } = makeHost({ advertisement: true });
    runIntegrations([mod.linkedinInsight({ partnerId: PARTNER })], host);
    await flush();
    fireError();
    await flush();
    expect(w.lintrk).toBe(own);
  });

  it("resolves setup, silence and resume without touching the DOM when there is no window", async () => {
    vi.stubGlobal("window", undefined);
    try {
      const integration: Integration = mod.linkedinInsight({ partnerId: PARTNER });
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

describe("linkedinInsight() reloadOnRevoke", () => {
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
    tagStored();
    set("advertisement", false);
    expect(reload).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem("li_adsId")).toBeNull();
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

  it("does not reload for an invalid partner id, which loaded nothing", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { host, set } = makeHost({ advertisement: true });
    runIntegrations([mod.linkedinInsight({ partnerId: "abc", reloadOnRevoke: true })], host);
    await flush();
    set("advertisement", false);
    expect(reload).not.toHaveBeenCalled();
  });
});

describe("linkedinInsight() eventId", () => {
  it("sets _linkedin_event_id before the script loads", async () => {
    const { host } = makeHost({ advertisement: true });
    runIntegrations([mod.linkedinInsight({ partnerId: PARTNER, eventId: "page-1" })], host);
    await flush();
    expect(el()).not.toBeNull();
    expect(w._linkedin_event_id).toBe("page-1");
  });

  it("leaves _linkedin_event_id alone without the option", async () => {
    await loaded();
    expect(w._linkedin_event_id).toBeUndefined();
  });
});

describe("linkedinTrack() and linkedinSetUserData()", () => {
  it.each([
    ["linkedinTrack", () => mod.linkedinTrack(9876543)],
    ["linkedinSetUserData", () => mod.linkedinSetUserData({ email: "anna@example.com" })],
  ])("%s does nothing before consent, with one warning in development", async (_name, call) => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { host } = makeHost();
    runIntegrations([mod.linkedinInsight({ partnerId: PARTNER })], host);
    await flush();
    call();
    call();
    expect(w.lintrk).toBeUndefined();
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("wait in LinkedIn's queue while the script loads, then are sent", async () => {
    const { host } = makeHost({ advertisement: true });
    runIntegrations([mod.linkedinInsight({ partnerId: PARTNER })], host);
    await flush();
    mod.linkedinTrack(9876543, { eventId: "order-1" });
    expect(sent).toEqual([]);
    scriptRuns();
    expect(sent).toEqual([["track", { conversion_id: 9876543, event_id: "order-1" }]]);
  });

  it("send LinkedIn's exact calls once loaded", async () => {
    await loaded();
    mod.linkedinTrack(9876543);
    mod.linkedinSetUserData({ email: "anna@example.com" });
    expect(sent).toEqual([
      ["track", { conversion_id: 9876543 }],
      ["setUserData", { email: "anna@example.com" }],
    ]);
  });

  it("are dropped while consent is withdrawn and work again after a re-grant", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { set } = await loaded();
    set("advertisement", false);
    mod.linkedinTrack(1);
    mod.linkedinSetUserData({ email: "anna@example.com" });
    expect(sent).toEqual([CLEAR_EMAIL]);
    expect(warn).toHaveBeenCalledTimes(1);

    set("advertisement", true);
    mod.linkedinTrack(2);
    expect(sent).toEqual([CLEAR_EMAIL, ["track", { conversion_id: 2 }]]);
  });

  it("do not throw when there is no window", () => {
    vi.stubGlobal("window", undefined);
    try {
      expect(() => mod.linkedinTrack(1)).not.toThrow();
      expect(() => mod.linkedinSetUserData({ email: "anna@example.com" })).not.toThrow();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
