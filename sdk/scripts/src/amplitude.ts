import type { Integration, SetupCtx, SilenceControl } from "@cookieyes/core";
import { deleteCookie } from "./cookies.js";
import { devTrackScript } from "./dev-queue.js";

/** Declared locally so the guard survives as a literal; see core's `deprecations.ts`. */
declare const process: { env: { NODE_ENV?: string } };

/** Options for {@link amplitudeAnalytics}. */
export type AmplitudeConfig = {
  /** Your project's API key, from the project settings in Amplitude. Public by design. */
  apiKey: string;
  /** Where your project stores data: `"eu"` sets Amplitude's `serverZone: "EU"`. Default `"us"`. */
  region?: "us" | "eu" | undefined;
  /** Send events to this URL instead, for example a proxy (Amplitude's `serverUrl`). */
  serverUrl?: string | undefined;
  /**
   * Amplitude's own `init` options, applied over `region` and `serverUrl`. `optOut` is
   * always `false`: Amplitude is started only with consent.
   */
  initOptions?: Record<string, unknown> | undefined;
  /**
   * Amplitude plugins, for example `sessionReplayPlugin()` from
   * `@amplitude/plugin-session-replay-browser`. Added before `init`, removed on withdrawal
   * and added again on a re-grant.
   */
  plugins?: AmplitudePlugin[] | undefined;
  /**
   * Use your own `@amplitude/analytics-browser` instead of Amplitude's CDN:
   * `npm: () => import("@amplitude/analytics-browser")`. Called only after consent.
   */
  npm?: (() => Promise<AmplitudeSdk>) | undefined;
  /** Reload the page when consent is withdrawn. Default `false`. */
  reloadOnRevoke?: boolean | undefined;
  /** Consent category that gates it. Default `"analytics"`. */
  category?: string | undefined;
};

/**
 * Amplitude Analytics (Browser SDK 2), consent-gated.
 *
 * Nothing loads until the category is granted (`load: "afterConsent"`): Amplitude writes
 * its cookie at `init` even when told to opt out, so it is never started without consent.
 * On grant the integration loads Amplitude's CDN build, pinned with an integrity hash, or
 * your own package through `npm`, adds your `plugins` and calls `init` with
 * `optOut: false`.
 *
 * On withdrawal (`onRevoke: "silence"`) Amplitude is opted out, its automatic tracking
 * plugins and your `plugins` are removed so it stops writing by itself, and everything it
 * stored on this site is deleted, once more after the events it had already queued are
 * sent. There is no reload unless `reloadOnRevoke` is set. A
 * re-grant on the same page starts a new identity (`reset()`), opts in and adds your
 * `plugins` again, without a second copy. Amplitude's own automatic tracking cannot be
 * added again, so it returns on the next page load; the helpers work at once.
 *
 * Send calls with {@link amplitudeTrack} and the other helpers; they do nothing without
 * consent.
 *
 * Amplitude runs one instance per page here, so there is no `id` option.
 *
 * @example
 * initCookieYes({ mode: "cookie-only", integrations: [amplitudeAnalytics({ apiKey: "…" })] });
 */
export function amplitudeAnalytics(config: AmplitudeConfig): Integration {
  const apiKey = config.apiKey.trim();
  const reloadOnRevoke = config.reloadOnRevoke ?? false;
  const options: Record<string, unknown> = {};
  if (config.region) options.serverZone = config.region === "eu" ? "EU" : "US";
  if (config.serverUrl) options.serverUrl = config.serverUrl;
  // Without an explicit `optOut: false`, an opt-out stored by an earlier withdrawal wins.
  Object.assign(options, config.initOptions, { optOut: false });
  const begin = (sdk: AmplitudeSdk) => start(sdk, apiKey, options, config.plugins ?? []);

  return {
    id: "amplitude",
    category: config.category ?? "analytics",
    version: 1,
    load: "afterConsent",
    onRevoke: "silence",
    setup: async (ctx) => {
      const control: SilenceControl = {
        silence: () => silence(ctx, apiKey, reloadOnRevoke),
        resume: () => resume(begin),
      };
      if (typeof window === "undefined" || typeof document === "undefined") return control;
      if (!apiKey) {
        console.error(
          "[cookieyes] amplitudeAnalytics: apiKey is empty, so Amplitude will not load.",
        );
        // Nothing loaded, so a withdrawal has nothing to clean up or reload.
        return { silence: () => {}, resume: () => {} };
      }
      activeCtx = ctx;
      // A runner restarted on the same page shares the first load and `init`.
      loading ??= (config.npm ? loadModule(config.npm) : loadScript()).catch((err: unknown) => {
        loading = undefined;
        throw err;
      });
      sdk = await loading;
      // Setup runs a moment after the grant, and the load takes longer still: start only
      // if consent is still there. Otherwise a re-grant starts it.
      if (ctx.granted()) {
        if (optedOut) resume(begin);
        else await begin(sdk);
      }
      return control;
    },
  };
}

/** Send an event, for example `amplitudeTrack("Signed Up", { plan: "pro" })`. Does nothing without consent. */
export function amplitudeTrack(eventType: string, eventProperties?: Record<string, unknown>): void {
  target()?.track(eventType, eventProperties);
}

/**
 * Set properties on the current user, for example `amplitudeIdentify({ plan: "pro" })`
 * (Amplitude's `identify` with `set` for each property). These values can be personal
 * data: pass only what the user gave you. Does nothing without consent.
 */
export function amplitudeIdentify(userProperties: Record<string, unknown>): void {
  const amplitude = target();
  if (!amplitude) return;
  const identify = new amplitude.Identify();
  for (const [property, value] of Object.entries(userProperties)) identify.set(property, value);
  amplitude.identify(identify);
}

/**
 * Tie this visitor's events to your own user id (Amplitude's `setUserId`). The id is
 * personal data: pass it only for a user who is logged in. Does nothing without consent.
 */
export function amplitudeSetUserId(userId: string): void {
  target()?.setUserId(userId);
}

/** Forget the user and start a new anonymous device id (Amplitude's `reset`), for example on logout. Does nothing without consent. */
export function amplitudeReset(): void {
  target()?.reset();
}

const VERSION = "2.52.0";
const SCRIPT_ID = "cky-amplitude";
const LIB = `https://cdn.amplitude.com/libs/analytics-browser-${VERSION}-min.js.gz`;
/** The hash in Amplitude's own snippet for this version, checked against the file. */
const INTEGRITY = "sha384-/7YRo5rXmhs+28OCzzI159LYVptUrPxdMl87rAm3U7U/VTxh997P0r1/8zJ/bRBt";
/**
 * The plugins Amplitude's `init` adds by itself (`browser-client.js` in 2.52.0). Removed on
 * withdrawal, because opted out they still write: route changes rewrite `AMP_URL_INFO` and
 * `AMP_PAGE_VIEW`, and an automatic event after the 30-minute session ends rewrites the
 * `AMP_` cookie. Amplitude logs a warning for each one that was not added.
 */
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
/** The methods Amplitude's snippet queues until the script has loaded; the second list returns `{ promise }`. */
const METHODS = [
  "getDeviceId",
  "setDeviceId",
  "getSessionId",
  "setSessionId",
  "getUserId",
  "setUserId",
  "setOptOut",
  "setTransport",
  "reset",
  "extendSession",
];
const PROMISE_METHODS = [
  "init",
  "add",
  "remove",
  "track",
  "logEvent",
  "identify",
  "groupIdentify",
  "setGroup",
  "revenue",
  "flush",
];

type Method = (...args: unknown[]) => unknown;
/** An Amplitude plugin. Amplitude names an unnamed one when it is added. */
type AmplitudePlugin = { name?: string | undefined };
type AmplitudeIdentify = { set(property: string, value: unknown): unknown };
/** The part of `@amplitude/analytics-browser` the integration calls, typed by shape so it is not a dependency. */
type AmplitudeSdk = {
  init(apiKey: string, options?: Record<string, unknown>): { promise: Promise<unknown> };
  add(plugin: AmplitudePlugin): unknown;
  remove(pluginName: string): unknown;
  setOptOut(optOut: boolean): void;
  reset(): void;
  setUserId(userId: string | undefined): void;
  track(eventType: string, eventProperties?: Record<string, unknown>): unknown;
  identify(identify: AmplitudeIdentify): unknown;
  flush(): { promise: Promise<unknown> };
  Identify: new () => AmplitudeIdentify;
};
type QueuedCall = {
  name: string;
  args: unknown[];
  resolve?: ((value: unknown) => void) | undefined;
};
/** The snippet's queue: the CDN script runs `_q` when `invoked` is set, and needs `_iq`. */
type AmplitudeQueue = AmplitudeSdk & {
  _q: QueuedCall[];
  _iq: Record<string, unknown>;
  invoked: boolean;
};
type WindowWithAmplitude = Window & typeof globalThis & { amplitude?: AmplitudeSdk | undefined };

/** What the helpers call: the queue while Amplitude loads, then Amplitude itself. */
let amp: AmplitudeSdk | undefined;
/** Amplitude once loaded, for the integration's own calls. */
let sdk: AmplitudeSdk | undefined;
/** The load, shared by a runner restarted on the same page. */
let loading: Promise<AmplitudeSdk> | undefined;
/** Amplitude's `init`, called once per page. */
let started: Promise<unknown> | undefined;
/** Set by a withdrawal and cleared by a re-grant. */
let optedOut = false;
/** The running integration's setup context; the helpers read consent from it at call time. */
let activeCtx: SetupCtx | undefined;
/** The plugins added at `init`, removed on withdrawal and added again on a re-grant. */
let added: AmplitudePlugin[] = [];

/** A port of Amplitude's snippet: calls wait in `_q` until the script replays them. */
function createQueue(): AmplitudeQueue {
  const queue = {
    _q: [],
    _iq: {},
    invoked: true,
    Identify: QueuedIdentify,
  } as unknown as AmplitudeQueue;
  const methods = queue as unknown as Record<string, Method>;
  for (const name of METHODS) {
    methods[name] = (...args) => {
      queue._q.push({ name, args });
    };
  }
  for (const name of PROMISE_METHODS) {
    methods[name] = (...args) => ({
      promise: new Promise((resolve) => {
        queue._q.push({ name, args, resolve });
      }),
    });
  }
  return queue;
}

/** The snippet's stand-in for `Identify`: Amplitude turns its queued `set` calls into a real one. */
class QueuedIdentify {
  _q: QueuedCall[] = [];
  set(property: string, value: unknown): this {
    this._q.push({ name: "set", args: [property, value] });
    return this;
  }
}

/** Load Amplitude's CDN build behind the snippet's queue, with our own tag so the load can be awaited. */
function loadScript(): Promise<AmplitudeSdk> {
  return new Promise((resolve, reject) => {
    const w = window as WindowWithAmplitude;
    const queue = createQueue();
    w.amplitude = amp = queue;
    const script = document.createElement("script");
    script.id = SCRIPT_ID;
    script.async = true;
    script.src = LIB;
    script.integrity = INTEGRITY;
    script.crossOrigin = "anonymous";
    // The script copies Amplitude onto the queue object itself, so the queue becomes the SDK.
    script.addEventListener("load", () => resolve(queue), { once: true });
    script.addEventListener(
      "error",
      () => {
        // Undo this attempt so a retry starts from a clean page.
        script.remove();
        if (w.amplitude === queue) delete w.amplitude;
        amp = undefined;
        reject(new Error(`Amplitude (analytics-browser-${VERSION}) failed to load`));
      },
      { once: true },
    );
    devTrackScript(script);
    document.head.appendChild(script);
  });
}

/** Load the developer's own package; calls made meanwhile wait in a private queue. */
async function loadModule(npm: () => Promise<AmplitudeSdk>): Promise<AmplitudeSdk> {
  const queue = createQueue();
  amp = queue;
  let module: AmplitudeSdk;
  try {
    module = await npm();
  } catch (err) {
    amp = undefined;
    throw err;
  }
  // Amplitude holds calls made before `init` and runs them once it has started.
  for (const { name, args } of queue._q.splice(0)) {
    (module as unknown as Record<string, Method>)[name]?.(...args);
  }
  amp = module;
  return module;
}

/** Start Amplitude once per page: clear stale data, add the plugins, then `init`. */
function start(
  sdk: AmplitudeSdk,
  apiKey: string,
  options: Record<string, unknown>,
  plugins: AmplitudePlugin[],
): Promise<unknown> {
  if (!started) {
    clearStaleData(apiKey, options.identityStorage);
    added = plugins;
    for (const plugin of plugins) sdk.add(plugin);
    started = sdk.init(apiKey, options).promise;
  }
  return started;
}

/**
 * Withdrawal, and also teardown while still granted. Amplitude's opt-out stops new events
 * but not its own writes, so the plugins that write by themselves are removed too, then
 * everything it stored is deleted (checked in December 2026, see
 * contributing/design/vendor-runtime-behaviour.md).
 */
function silence(ctx: SetupCtx, apiKey: string, reloadOnRevoke: boolean): void {
  if (typeof window === "undefined") return;
  if (ctx.granted()) {
    // A restart with consent still granted: Amplitude keeps running for the next runner.
    // A runner torn down after the next one has set up leaves that one's context alone.
    if (activeCtx === ctx) activeCtx = undefined;
    return;
  }
  // Withdrawn before Amplitude started: nothing ran, nothing was stored.
  if (!sdk || !started) return;
  if (!optedOut) {
    optedOut = true;
    sdk.setOptOut(true);
    for (const name of AUTO_PLUGINS) sdk.remove(name);
    for (const plugin of added) if (plugin.name) sdk.remove(plugin.name);
  }
  clearStorage(apiKey);
  // Events Amplitude accepted just before the opt-out are still processed and sent, and
  // that writes the cookie and the unsent queue again. Clear once more when they are out,
  // and only then reload, or the reloaded page keeps the cookie.
  const done = () => {
    clearStorage(apiKey);
    if (reloadOnRevoke) window.location.reload();
  };
  sdk.flush().promise.then(done, done);
}

/**
 * Re-grant: a new identity, then opt in, then the developer's plugins again. Amplitude's
 * own automatic tracking plugins cannot be added back (their factories are not exported),
 * so they return on the next page load.
 */
function resume(begin: (sdk: AmplitudeSdk) => Promise<unknown>): void {
  if (!sdk) return;
  if (!started) {
    // Consent was withdrawn while Amplitude loaded, so it never started.
    void begin(sdk);
    return;
  }
  if (!optedOut) return;
  optedOut = false;
  sdk.reset();
  sdk.setOptOut(false);
  for (const plugin of added) sdk.add(plugin);
}

/**
 * Amplitude sends the unsent events it finds in localStorage at `init`, without checking its
 * opt-out, and reuses the device id of an opted-out record. Keep what is stored only for a
 * visitor whose identity record exists and is not opted out; otherwise start clean.
 */
function clearStaleData(apiKey: string, identityStorage: unknown): void {
  try {
    const raw = storedIdentity(`AMP_${apiKey.slice(0, 10)}`, identityStorage);
    if (raw && (JSON.parse(raw) as { optOut?: unknown } | null)?.optOut !== true) return;
  } catch {
    // An unreadable record counts as none.
  }
  clearStorage(apiKey);
}

/** Amplitude's identity record as JSON, from where `identityStorage` keeps it (a cookie by default). */
function storedIdentity(name: string, identityStorage: unknown): string | null | undefined {
  if (identityStorage === "localStorage") return localStorage.getItem(name);
  if (identityStorage === "sessionStorage") return sessionStorage.getItem(name);
  if (identityStorage === "none") return undefined;
  const cookie = document.cookie.split("; ").find((c) => c.startsWith(`${name}=`));
  return cookie && decodeURIComponent(atob(cookie.slice(name.length + 1)));
}

/** Delete everything Amplitude stores on this site. Its names use the first 10 characters of the key. */
function clearStorage(apiKey: string): void {
  const key = apiKey.slice(0, 10);
  // Identity and campaign records follow `identityStorage`, so clear every place it allows.
  for (const name of [`AMP_${key}`, `AMP_MKTG_${key}`, `AMP_MKTG_ORIGINAL_${key}`]) {
    deleteCookie(name);
    removeItem("localStorage", name);
    removeItem("sessionStorage", name);
  }
  removeItem("localStorage", `AMP_unsent_${key}`);
  removeItem("localStorage", `AMP_remote_config_${key}`);
  removeItem("sessionStorage", "AMP_URL_INFO");
  removeItem("sessionStorage", "AMP_PAGE_VIEW");
  try {
    for (const name of Object.keys(localStorage)) {
      if (name.startsWith(`AMP_SR_START_${key}_`)) localStorage.removeItem(name);
    }
    // Session Replay keeps data in IndexedDB only with `storeType: "idb"`.
    for (const db of [
      `AMP_diagnostics_${key}`,
      `${key}_amp_session_replay_events`,
      `${key}_amp_session_replay_events_interaction`,
      `${key}_amp_session_replay_targeting`,
    ]) {
      indexedDB.deleteDatabase(db);
    }
  } catch {
    // Storage can throw (private mode / disabled): non-fatal.
  }
}

function removeItem(storage: "localStorage" | "sessionStorage", key: string): void {
  try {
    window[storage].removeItem(key);
  } catch {
    // Storage can throw (private mode / disabled): non-fatal.
  }
}

/** Amplitude, when a helper may call it: loaded or still queueing, and consent granted. */
function target(): AmplitudeSdk | undefined {
  if (amp && activeCtx?.granted()) return amp;
  warnDropped();
  return undefined;
}

let warned = false;
/** Dev-only, once per page: a helper call went nowhere. */
function warnDropped(): void {
  if (process.env.NODE_ENV !== "production" && !warned) {
    warned = true;
    console.warn(
      "[cookieyes] Amplitude call dropped: the visitor has not granted its category, or has " +
        "withdrawn it. Calls outside consent are not queued.",
    );
  }
}
