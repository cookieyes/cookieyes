import {
  type CategoryDef,
  type IntegrationHost,
  type RegionDecision,
  resolveCategories,
  runIntegrations,
  serializeCookie,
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
    consent,
    set(values: Record<string, boolean>) {
      Object.assign(consent, values);
      for (const fn of [...subs]) fn();
    },
  };
}

const flush = () => new Promise((r) => setTimeout(r, 0));

/** The consent cookie a visitor who decided on an earlier page carries. */
function storeConsent(categories: Record<string, boolean>, defs?: CategoryDef[]) {
  const value = serializeCookie({
    consentId: "c1",
    hasActed: true,
    categories,
    regulation: "GDPR",
    taxonomyHash: resolveCategories(defs).taxonomyHash,
  });
  document.cookie = `cookieyes-consent=${encodeURIComponent(value)}; path=/`;
}

type FakeIntegration = {
  name: string;
  setup?: (client: FakeClient) => void;
  afterAllSetup?: (client: FakeClient) => void;
};
type Envelope = [unknown, [{ type: string }, unknown][]];
type FakeClient = ReturnType<typeof startSentry>;

/** Sentry's Replay, sampled the way the site's rates would decide; `null` is sampled out. */
function fakeReplay(sampled: "session" | "buffer" | null = "session") {
  let mode: "session" | "buffer" | undefined;
  return {
    name: "Replay",
    afterAllSetup: vi.fn(() => {
      mode = sampled ?? undefined;
    }),
    start: vi.fn(() => {
      mode = "session";
    }),
    startBuffering: vi.fn(() => {
      mode = "buffer";
    }),
    stop: vi.fn(async (_options: { flush: boolean }) => {
      mode = undefined;
    }),
    getRecordingMode: () => mode,
  };
}

/** Starts a stand-in Sentry client from the options, as `Sentry.init` does. */
function startSentry(options: Started) {
  const listeners: ((envelope: Envelope) => void)[] = [];
  const installed: string[] = [];
  const client = {
    installed,
    addIntegration(integration: FakeIntegration) {
      installed.push(integration.name);
      integration.setup?.(client);
      integration.afterAllSetup?.(client);
    },
    on(_hook: "beforeEnvelope", callback: (envelope: Envelope) => void) {
      listeners.push(callback);
    },
    /** The item types Sentry would still send from an envelope holding these. */
    send(types: string[]): string[] {
      const envelope: Envelope = [{}, types.map((type) => [{ type }, {}])];
      for (const listener of listeners) listener(envelope);
      return envelope[1].map(([item]) => item.type);
    },
  };
  const integrations = options.integrations(DEFAULTS()) as FakeIntegration[];
  for (const integration of integrations) {
    installed.push(integration.name);
    integration.setup?.(client);
  }
  for (const integration of integrations) integration.afterAllSetup?.(client);
  return client;
}

const DEFAULTS = (): FakeIntegration[] => [{ name: "Dedupe" }, { name: "BrowserSession" }];
const SAMPLING = { inheritOrSampleWith: (rate: number) => rate };

/** What sentryOptions() hands to `Sentry.init`, typed for the tests. */
type Started = {
  integrations: (defaults: FakeIntegration[]) => unknown[];
  beforeSend: (event: Record<string, unknown>, hint: unknown) => unknown;
  beforeBreadcrumb: (breadcrumb: unknown) => unknown;
  beforeSendLog: (log: unknown) => unknown;
  beforeSendMetric: (metric: unknown) => unknown;
  tracesSampler?: (context: typeof SAMPLING) => number | boolean;
  tracePropagationTargets: (string | RegExp)[];
  sendClientReports?: boolean;
  dataCollection?: Record<string, unknown>;
};

// The module and its page-wide state are per page, so each test gets fresh ones.
let mod: typeof import("../sentry.js");
type Options = Parameters<typeof mod.sentryOptions>[0];
type Settings = Parameters<typeof mod.sentryOptions>[1];

function wrap(options: Options, settings: Settings = { onReject: "stop" }): Started {
  return mod.sentryOptions(options, settings) as unknown as Started;
}

const EVENT = () => ({
  message: "boom",
  user: { id: "user-1", email: "jane@example.com" },
  breadcrumbs: [{ message: "click" }],
  request: {
    url: "https://shop.example/cart?email=jane%40example.com#step-2",
    headers: { "User-Agent": "Chrome" },
    cookies: { session: "secret" },
    query_string: "email=jane%40example.com",
  },
});

beforeEach(async () => {
  vi.resetModules();
  delete (globalThis as Record<symbol, unknown>)[Symbol.for("cookieyes.sentry")];
  document.cookie = "cookieyes-consent=; max-age=0; path=/";
  mod = await import("../sentry.js");
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("sentryOptions", () => {
  it("sends nothing before consent in stop mode", () => {
    const options = wrap({ tracesSampleRate: 1 });
    startSentry(options);
    expect(options.beforeSend(EVENT(), {})).toBeNull();
    expect(options.beforeBreadcrumb({ message: "click" })).toBeNull();
    expect(options.beforeSendLog({ body: "log" })).toBeNull();
    expect(options.beforeSendMetric({ name: "metric" })).toBeNull();
    expect(options.tracesSampler?.(SAMPLING)).toBe(0);
  });

  it("sends error reports without personal data before consent in minimal mode", () => {
    const own = vi.fn((event: unknown) => event);
    const options = wrap({ beforeSend: own }, { onReject: "minimal" });
    startSentry(options);
    const sent = options.beforeSend(EVENT(), {});
    expect(sent).toEqual({ message: "boom", request: { url: "https://shop.example/cart" } });
    // Ours runs first, so the site's own hook sees the stripped report.
    expect(own).toHaveBeenCalledWith(sent, {});
    expect(options.beforeSend({ message: "no request" }, {})).toEqual({ message: "no request" });
  });

  it("starts Sentry with every data setting off in minimal mode, which also stops IP inference", () => {
    const options = wrap({}, { onReject: "minimal" });
    expect(options.dataCollection).toEqual({
      userInfo: false,
      cookies: false,
      httpHeaders: { request: false, response: false },
      httpBodies: [],
      urlQueryParams: false,
      graphQL: { document: false, variables: false },
      genAI: { inputs: false, outputs: false },
      mcp: { inputs: false, outputs: false },
      databaseQueryData: false,
      queues: false,
      stackFrameVariables: false,
      frameContextLines: 0,
    });
    expect(options.sendClientReports).toBe(false);
  });

  it("keeps the site's own data settings in stop mode", () => {
    const options = wrap({}, { onReject: "stop" });
    expect(options.dataCollection).toBeUndefined();
    expect(options.sendClientReports).toBe(false);
  });

  it("leaves the visit report and Replay out until consent, and adds its own integration last", () => {
    const replay = fakeReplay();
    const options = wrap({ integrations: [replay, { name: "Feedback" }] });
    const client = startSentry(options);
    expect(client.installed).toEqual(["Dedupe", "Feedback", "CookieYesConsent"]);
    expect(replay.afterAllSetup).not.toHaveBeenCalled();
  });

  it("takes integrations given as a function, with Sentry's defaults", () => {
    const replay = fakeReplay();
    const own = vi.fn((defaults: { name: string }[]) => [...defaults, replay]);
    const client = startSentry(wrap({ integrations: own }));
    expect(own).toHaveBeenCalledWith(DEFAULTS());
    expect(client.installed).toEqual(["Dedupe", "CookieYesConsent"]);
    // Sentry also accepts a function that returns one integration.
    const single = startSentry(wrap({ integrations: () => ({ name: "Solo" }) }));
    expect(single.installed).toEqual(["Solo", "CookieYesConsent"]);
  });

  it("adds no sampler where the site does not trace, because a sampler turns tracing on", () => {
    expect(wrap({}).tracesSampler).toBeUndefined();
  });

  it("keeps tracing headers off until consent, then uses Sentry's same-origin default", () => {
    const options = wrap({});
    startSentry(options);
    expect(options.tracePropagationTargets).toEqual([]);
    runIntegrations([mod.sentry()], makeHost({ performance: true }).host);
    return flush().then(() => {
      const [target] = options.tracePropagationTargets;
      expect(options.tracePropagationTargets).toHaveLength(1);
      // Sentry tests a same-origin request's path too, and only a path starts with "/".
      expect((target as RegExp).test("/api/data")).toBe(true);
      expect((target as RegExp).test("https://api.other.example/data")).toBe(false);
    });
  });

  it("falls back to stop with one warning when onReject is missing", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const options = wrap({}, {} as Settings);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain("`onReject` is required");
    expect(options.beforeSend(EVENT(), {})).toBeNull();
    expect(options.dataCollection).toBeUndefined();
  });

  it("starts with closed gates and no crash without a document (SSR)", () => {
    vi.stubGlobal("document", undefined);
    const options = wrap({ tracesSampleRate: 1 }, { onReject: "minimal" });
    startSentry(options);
    expect(options.beforeBreadcrumb({ message: "click" })).toBeNull();
    expect(options.tracesSampler?.(SAMPLING)).toBe(0);
  });

  it("warns once in development when sentry() was never added", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const options = wrap({});
    startSentry(options);
    options.beforeBreadcrumb({});
    options.beforeBreadcrumb({});
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain("Add sentry() to your CookieYes integrations");
  });

  it("warns when the site's Replay has no sentryReplay(), and not before the page has loaded", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const readyState = vi.spyOn(document, "readyState", "get").mockReturnValue("loading");
    mod.sentry();
    const options = wrap({ integrations: [fakeReplay()] });
    startSentry(options);
    options.beforeBreadcrumb({});
    expect(warn).not.toHaveBeenCalled();
    readyState.mockReturnValue("complete");
    options.beforeBreadcrumb({});
    expect(warn.mock.calls[0]?.[0]).toContain("Add sentryReplay()");
  });

  it("does not warn when both integrations are added", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    mod.sentry();
    mod.sentryReplay();
    const options = wrap({ integrations: [fakeReplay()] });
    startSentry(options);
    options.beforeBreadcrumb({});
    expect(warn).not.toHaveBeenCalled();
  });

  it("warns when the two sides name different categories, whichever runs first", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    mod.sentry({ category: "stats" });
    wrap({});
    expect(warn.mock.calls[0]?.[0]).toContain(
      'integration "sentry" is gated on "stats", but sentryOptions() reads "performance"',
    );
    wrap({}, { onReject: "stop", replayCategory: "analytics" });
    mod.sentryReplay();
    expect(warn).toHaveBeenLastCalledWith(
      expect.stringContaining('integration "sentry-replay" is gated on "analytics, performance"'),
    );
  });

  it("gives no development warnings in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    mod.sentry({ category: "stats" });
    const options = wrap({});
    startSentry(options);
    options.beforeBreadcrumb({});
    expect(warn).not.toHaveBeenCalled();
  });

  it("does not compare category order", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    wrap({}, { onReject: "stop", replayCategory: ["analytics", "performance"] });
    mod.sentryReplay();
    expect(warn).not.toHaveBeenCalled();
  });
});

describe("sentry", () => {
  it("opens every gate once the performance category is granted, with the site's own hooks after ours", async () => {
    const options = wrap({
      tracePropagationTargets: ["api.example"],
      beforeBreadcrumb: (crumb) => ({ ...(crumb as object), seen: true }),
      tracesSampler: () => 0.5,
    });
    const client = startSentry(options);
    runIntegrations([mod.sentry()], makeHost({ performance: true }).host);
    await flush();
    const event = EVENT();
    expect(options.beforeSend(event, {})).toBe(event);
    expect(options.beforeBreadcrumb({ message: "click" })).toEqual({
      message: "click",
      seen: true,
    });
    expect(options.beforeSendLog("log")).toBe("log");
    expect(options.tracesSampler?.(SAMPLING)).toBe(0.5);
    expect(options.tracePropagationTargets).toEqual(["api.example"]);
    expect(client.installed).toContain("BrowserSession");
  });

  it("samples with the site's rate, inheriting the decision of a parent trace", async () => {
    const options = wrap({ tracesSampleRate: 0.25 });
    startSentry(options);
    runIntegrations([mod.sentry()], makeHost({ performance: true }).host);
    await flush();
    expect(options.tracesSampler?.({ inheritOrSampleWith: () => 1 })).toBe(1);
    expect(options.tracesSampler?.(SAMPLING)).toBe(0.25);
  });

  it("does not open for the analytics category alone", async () => {
    const options = wrap({});
    startSentry(options);
    runIntegrations([mod.sentry()], makeHost({ analytics: true }).host);
    await flush();
    expect(options.beforeSend(EVENT(), {})).toBeNull();
  });

  it("adds the visit report back once, after a grant made later in the page", async () => {
    const options = wrap({});
    const client = startSentry(options);
    const ctl = makeHost();
    runIntegrations([mod.sentry()], ctl.host);
    await flush();
    expect(client.installed).not.toContain("BrowserSession");
    ctl.set({ performance: true });
    await flush();
    ctl.set({ performance: false });
    ctl.set({ performance: true });
    expect(client.installed.filter((name) => name === "BrowserSession")).toHaveLength(1);
  });

  it("closes every gate at once on withdrawal, with no reload, and opens them on a new grant", async () => {
    const options = wrap({ tracesSampleRate: 1 });
    const client = startSentry(options);
    const ctl = makeHost({ performance: true });
    runIntegrations([mod.sentry()], ctl.host);
    await flush();
    const unhooked = ["session", "sessions", "client_report", "span", "transaction", "profile"];
    expect(client.send(unhooked)).toEqual(unhooked);

    ctl.set({ performance: false });
    expect(options.beforeSend(EVENT(), {})).toBeNull();
    expect(options.beforeBreadcrumb({})).toBeNull();
    expect(options.tracesSampler?.(SAMPLING)).toBe(0);
    expect(options.tracePropagationTargets).toEqual([]);
    // No hook drops these, including spans of a trace sampled before the withdrawal.
    expect(client.send([...unhooked, "profile_chunk", "event", "feedback"])).toEqual([
      "event",
      "feedback",
    ]);

    ctl.set({ performance: true });
    expect(options.beforeSend(EVENT(), {})).not.toBeNull();
    expect(options.tracesSampler?.(SAMPLING)).toBe(1);
    expect(options.tracePropagationTargets).toHaveLength(1);
  });

  it("reads consent when the item is sent, not when the integration last heard of a change", async () => {
    const options = wrap({});
    startSentry(options);
    const ctl = makeHost({ performance: true });
    runIntegrations([mod.sentry()], ctl.host);
    await flush();
    ctl.consent.performance = false;
    expect(options.beforeSend(EVENT(), {})).toBeNull();
  });

  it("stays open when the SDK restarts with consent still granted", async () => {
    const options = wrap({});
    startSentry(options);
    const runner = runIntegrations([mod.sentry()], makeHost({ performance: true }).host);
    await flush();
    runner.stop();
    expect(options.beforeSend(EVENT(), {})).not.toBeNull();
    runIntegrations([mod.sentry()], makeHost({ performance: true }).host);
    await flush();
    expect(options.beforeSend(EVENT(), {})).not.toBeNull();
  });

  it("follows the newer runner when an older one is torn down after it has set up", async () => {
    const options = wrap({});
    startSentry(options);
    const older = runIntegrations([mod.sentry()], makeHost({ performance: true }).host);
    await flush();
    const newer = makeHost({ performance: true });
    runIntegrations([mod.sentry()], newer.host);
    await flush();
    older.stop();
    newer.set({ performance: false });
    expect(options.beforeSend(EVENT(), {})).toBeNull();
  });

  it("opens from the first moment for a visitor who consented on an earlier page", () => {
    storeConsent({ necessary: true, performance: true, analytics: false });
    const options = wrap({ tracesSampleRate: 1 }, { onReject: "minimal" });
    const client = startSentry(options);
    // No CookieYes integration has run yet: the page-load error and trace are kept.
    const event = EVENT();
    expect(options.beforeSend(event, {})).toBe(event);
    expect(options.tracesSampler?.(SAMPLING)).toBe(1);
    expect(options.tracePropagationTargets).toHaveLength(1);
    expect(client.installed).toContain("BrowserSession");
    expect(options.sendClientReports).toBeUndefined();
    expect(options.dataCollection).toBeUndefined();
  });

  it("drops reports after a withdrawal in minimal mode when the page started with consent", async () => {
    storeConsent({ necessary: true, performance: true });
    const options = wrap({}, { onReject: "minimal" });
    startSentry(options);
    const ctl = makeHost({ performance: true });
    runIntegrations([mod.sentry()], ctl.host);
    await flush();
    ctl.set({ performance: false });
    // Sentry started with the site's settings and IP inference, so nothing can be stripped.
    expect(options.beforeSend(EVENT(), {})).toBeNull();
  });

  it("strips reports again after a withdrawal when the page started without consent", async () => {
    const options = wrap({}, { onReject: "minimal" });
    startSentry(options);
    const ctl = makeHost();
    runIntegrations([mod.sentry()], ctl.host);
    ctl.set({ performance: true });
    await flush();
    ctl.set({ performance: false });
    expect(options.beforeSend(EVENT(), {})).toEqual({
      message: "boom",
      request: { url: "https://shop.example/cart" },
    });
  });

  it("reads a stored choice made with custom categories only when it is given them", () => {
    const categories: CategoryDef[] = [{ id: "essential", required: true }, { id: "stats" }];
    storeConsent({ essential: true, stats: true }, categories);
    expect(wrap({}, { onReject: "stop", category: "stats" }).beforeSend(EVENT(), {})).toBeNull();
    const options = wrap({}, { onReject: "stop", categories, category: "stats" });
    expect(options.beforeSend(EVENT(), {})).not.toBeNull();
  });

  it("is found by a sentryOptions() from another copy of this module", async () => {
    const options = wrap({});
    startSentry(options);
    // A second bundle on the same page: a separate module instance, the same global state.
    vi.resetModules();
    const other = await import("../sentry.js");
    runIntegrations([other.sentry()], makeHost({ performance: true }).host);
    await flush();
    expect(options.beforeSend(EVENT(), {})).not.toBeNull();
  });

  it("opens at start when CookieYes granted before Sentry started", async () => {
    runIntegrations(
      [mod.sentry(), mod.sentryReplay()],
      makeHost({ performance: true, analytics: true }).host,
    );
    await flush();
    const replay = fakeReplay();
    const options = wrap({ integrations: [replay] });
    const client = startSentry(options);
    expect(client.installed).toEqual(["Dedupe", "BrowserSession", "Replay", "CookieYesConsent"]);
    expect(options.sendClientReports).toBeUndefined();
  });
});

describe("sentryReplay", () => {
  it("starts the site's Replay only once every category is granted", async () => {
    const replay = fakeReplay();
    const client = startSentry(wrap({ integrations: [replay] }));
    const ctl = makeHost();
    runIntegrations([mod.sentry(), mod.sentryReplay()], ctl.host);
    ctl.set({ performance: true });
    await flush();
    expect(client.installed).not.toContain("Replay");
    ctl.set({ analytics: true });
    await flush();
    expect(client.installed).toContain("Replay");
    expect(replay.afterAllSetup).toHaveBeenCalledTimes(1);
  });

  it("stops the recording without a final upload on withdrawal", async () => {
    const replay = fakeReplay();
    startSentry(wrap({ integrations: [replay] }));
    const ctl = makeHost({ performance: true, analytics: true });
    runIntegrations([mod.sentryReplay()], ctl.host);
    await flush();
    ctl.set({ analytics: false });
    expect(replay.stop).toHaveBeenCalledWith({ flush: false });
  });

  it.each([
    ["session", "start"],
    ["buffer", "startBuffering"],
  ] as const)(
    "starts a new %s recording on a new grant, as Sentry first sampled it",
    async (sampled, method) => {
      const replay = fakeReplay(sampled);
      startSentry(wrap({ integrations: [replay] }));
      const ctl = makeHost({ performance: true, analytics: true });
      runIntegrations([mod.sentryReplay()], ctl.host);
      await flush();
      ctl.set({ analytics: false });
      ctl.set({ analytics: true });
      expect(replay[method]).toHaveBeenCalledTimes(1);
      expect(replay.afterAllSetup).toHaveBeenCalledTimes(1);
    },
  );

  it("starts nothing on a new grant when Sentry sampled the visit out", async () => {
    const replay = fakeReplay(null);
    startSentry(wrap({ integrations: [replay] }));
    const ctl = makeHost({ performance: true, analytics: true });
    runIntegrations([mod.sentryReplay()], ctl.host);
    await flush();
    ctl.set({ analytics: false });
    ctl.set({ analytics: true });
    expect(replay.start).not.toHaveBeenCalled();
    expect(replay.startBuffering).not.toHaveBeenCalled();
  });

  it("keeps Replay from the start for a visitor who consented earlier, and stops it on withdrawal", async () => {
    storeConsent({ necessary: true, performance: true, analytics: true });
    const replay = fakeReplay("buffer");
    const client = startSentry(wrap({ integrations: [replay] }));
    expect(client.installed).toContain("Replay");
    const ctl = makeHost({ performance: true, analytics: true });
    runIntegrations([mod.sentryReplay()], ctl.host);
    await flush();
    ctl.set({ analytics: false });
    expect(replay.stop).toHaveBeenCalledWith({ flush: false });
    ctl.set({ analytics: true });
    expect(replay.startBuffering).toHaveBeenCalledTimes(1);
  });

  it("starts Replay once Sentry's client exists when consent came between the two", async () => {
    const replay = fakeReplay();
    const options = wrap({ integrations: [replay] });
    runIntegrations(
      [mod.sentry(), mod.sentryReplay()],
      makeHost({ performance: true, analytics: true }).host,
    );
    await flush();
    const client = startSentry(options);
    expect(client.installed).toEqual(["Dedupe", "CookieYesConsent", "BrowserSession", "Replay"]);
  });

  it("opens for no stored choice when given an empty category list", () => {
    storeConsent({ necessary: true, performance: true, analytics: true });
    const replay = fakeReplay();
    const client = startSentry(
      wrap({ integrations: [replay] }, { onReject: "stop", replayCategory: [] }),
    );
    expect(client.installed).not.toContain("Replay");
  });
});
