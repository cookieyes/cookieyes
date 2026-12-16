import {
  type CategoryDef,
  type Integration,
  readServerConsent,
  type SetupCtx,
} from "@cookieyes/core";

/** Declared locally so the guard survives as a literal; see core's `deprecations.ts`. */
declare const process: { env: { NODE_ENV?: string } };

/** Options for {@link sentry}. */
export type SentryConfig = {
  /** Consent category that gates it. Default `"performance"`. Give `sentryOptions()` the same. */
  category?: string | undefined;
};

/** Options for {@link sentryReplay}. */
export type SentryReplayConfig = {
  /**
   * Consent categories that gate Session Replay; every one must be granted. Default
   * `["performance", "analytics"]`. Give `sentryOptions()` the same.
   */
  category?: string | string[] | undefined;
};

/** The second argument of {@link sentryOptions}. */
export type SentrySettings = {
  /**
   * What Sentry sends without consent. Required, because the choice is yours:
   * - `"stop"`: nothing.
   * - `"minimal"`: error reports, without the user, IP address, cookies, headers, query string
   *   or breadcrumbs.
   */
  onReject: "stop" | "minimal";
  /** The `categories` you give CookieYes, if you use your own. */
  categories?: CategoryDef[] | undefined;
  /** The `category` you give {@link sentry}, if not the default. */
  category?: string | undefined;
  /** The `category` you give {@link sentryReplay}, if not the default. */
  replayCategory?: string | string[] | undefined;
};

// Sentry's types, written structurally so this package depends on no Sentry package. Only what
// this file reads or calls is listed. The hooks are methods, so Sentry's own, stricter hook types
// still fit them.
type SentryIntegration = { name: string };

type SentryReplay = SentryIntegration & {
  start(): void;
  startBuffering(): void;
  stop(options: { flush: boolean }): Promise<void>;
  getRecordingMode(): "session" | "buffer" | undefined;
};

type SentryEnvelope = [unknown, [{ type: string }, unknown][]];

type SentryClient = {
  addIntegration(integration: SentryIntegration): void;
  on(hook: "beforeEnvelope", callback: (envelope: SentryEnvelope) => void): unknown;
};

type SentryEvent = {
  user?: unknown;
  breadcrumbs?: unknown;
  request?: { url?: string | undefined } | undefined;
};

type SamplingContext = { inheritOrSampleWith(fallbackSampleRate: number): number };

type SentryOptions = {
  dsn?: string | undefined;
  integrations?:
    | SentryIntegration[]
    | ((defaults: SentryIntegration[]) => SentryIntegration[] | SentryIntegration)
    | undefined;
  beforeSend?(event: SentryEvent, hint: unknown): unknown;
  beforeBreadcrumb?(breadcrumb: unknown, hint?: unknown): unknown;
  beforeSendLog?(log: unknown): unknown;
  beforeSendMetric?(metric: unknown): unknown;
  tracesSampler?(context: SamplingContext): number | boolean;
  tracesSampleRate?: number | undefined;
  tracePropagationTargets?: (string | RegExp)[] | undefined;
};

type Hook = (item: unknown, hint?: unknown) => unknown;

/** One consent gate: error reports and the rest, or Session Replay. */
type Gate = {
  /** The CookieYes integration's context while it runs. */
  live: SetupCtx | undefined;
  /** Whether the gate is open while no CookieYes integration runs: at first, the stored choice. */
  granted: boolean;
  /** The categories `sentryOptions()` read the stored choice with. */
  read: string[] | undefined;
  /** The categories the CookieYes integration was created with; unset until it is. */
  added: string[] | undefined;
};

/** What `sentryOptions()` set up for the Sentry client it configures. */
type Start = {
  client: SentryClient | undefined;
  /** Given to Sentry as its own list, so emptying it in place stops the tracing headers. */
  targets: (string | RegExp)[];
  siteTargets: (string | RegExp)[];
  /** Sentry's visit report, kept out until consent. */
  session: SentryIntegration | undefined;
  replay: SentryReplay | undefined;
  /** The site's Replay: not yet added to the client, recording, or stopped by a withdrawal. */
  replayState: "out" | "on" | "off";
  /** Sentry's first sampling decision, reused on a new grant because `start()` ignores the rates. */
  replayMode: "session" | "buffer" | undefined;
};

type Shared = { errors: Gate; replay: Gate; start: Start | undefined; warned: boolean };

const REPLAY_CATEGORIES = ["performance", "analytics"];

// With no targets, Sentry adds tracing headers to same-origin requests only. A list replaces that
// rule, so it is spelled out: Sentry also tests a same-origin request's path, and only a path
// starts with "/".
const SAME_ORIGIN = /^\//;

// Every field is set: Sentry fills a field left out of `dataCollection` with "collect
// everything". `userInfo: false` also stops Sentry inferring the IP address.
const MINIMAL_DATA_COLLECTION = {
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
};

// Envelope items that no Sentry hook can drop: the visit report, the count of dropped items, and
// spans and profiles of a trace sampled before a withdrawal, such as a later click's web vital.
const UNHOOKED_ITEMS = new Set([
  "session",
  "sessions",
  "client_report",
  "span",
  "transaction",
  "profile",
  "profile_chunk",
]);

// Sentry's start file is often bundled apart from the CookieYes setup (Next.js
// `instrumentation-client.ts`, Nuxt `sentry.client.config.ts`), each bundle with its own copy of
// this module. A registered symbol on the page's global object is the one place both copies find.
const STATE_KEY = Symbol.for("cookieyes.sentry");

/**
 * Wraps the options of your own `Sentry.init` call with consent gates. Sentry starts as before,
 * and sends only what the visitor has consented to, as {@link sentry} and {@link sentryReplay}
 * in your CookieYes integrations report it:
 *
 * - Error reports, breadcrumbs, logs, metrics, tracing and the visit report wait for the
 *   `sentry()` category. Until then, `onReject` decides: `"stop"` sends nothing, `"minimal"`
 *   sends error reports without personal data.
 * - Session Replay starts once the `sentryReplay()` categories are granted.
 * - A visitor who consented earlier is read from the consent cookie, so the page-load error and
 *   trace are kept.
 *
 * Sentry fixes its data settings when it starts: with `"minimal"`, a visitor who consents
 * mid-page gets full reports from the next page on.
 *
 * @example
 * Sentry.init(sentryOptions({ dsn: "https://…", tracesSampleRate: 0.2 }, { onReject: "stop" }));
 */
export function sentryOptions<O extends SentryOptions>(options: O, settings: SentrySettings): O {
  const onReject = resolveOnReject(settings.onReject);
  const state = shared();
  const stored =
    typeof document === "undefined"
      ? null
      : readServerConsent(document.cookie, { categories: settings.categories });
  const storedYes = (ids: string[]) =>
    ids.length > 0 && ids.every((id) => stored?.categories[id] === true);

  state.errors.read = categoryList(settings.category ?? "performance");
  state.replay.read = categoryList(settings.replayCategory ?? REPLAY_CATEGORIES);
  state.errors.granted = storedYes(state.errors.read);
  state.replay.granted = storedYes(state.replay.read);
  if (process.env.NODE_ENV !== "production") {
    warnIfCategoriesDiffer("sentry", state.errors);
    warnIfCategoriesDiffer("sentry-replay", state.replay);
  }

  const errorsOpen = isOpen(state.errors);
  const replayOpen = isOpen(state.replay);
  // Sentry fixes `dataCollection` and IP inference when it starts, so a report can go out
  // stripped only from a client started minimal. After a withdrawal on a page that started with
  // consent, reports are dropped instead.
  const strip = onReject === "minimal" && !errorsOpen;

  const start: Start = {
    client: undefined,
    targets: [],
    siteTargets: options.tracePropagationTargets ?? [SAME_ORIGIN],
    session: undefined,
    replay: undefined,
    replayState: "out",
    replayMode: undefined,
  };
  state.start = start;

  const open = (): boolean => {
    if (process.env.NODE_ENV !== "production") warnIfNotAdded(state);
    return isOpen(state.errors);
  };
  const gated =
    (hook: Hook | undefined): Hook =>
    (item, hint) => {
      if (!open()) return null;
      return hook ? hook(item, hint) : item;
    };

  const result: SentryOptions & {
    sendClientReports?: boolean;
    dataCollection?: typeof MINIMAL_DATA_COLLECTION;
  } = {
    ...options,
    integrations: (defaults) => {
      const own = options.integrations;
      const all =
        typeof own === "function" ? [own(defaults)].flat() : [...defaults, ...(own ?? [])];
      const kept = all.filter((integration) => {
        if (integration.name === "Replay") {
          start.replay = integration as SentryReplay;
          return replayOpen;
        }
        if (integration.name === "BrowserSession" && !errorsOpen) {
          start.session = integration;
          return false;
        }
        return true;
      });
      if (replayOpen) start.replayState = "on";
      return [...kept, consentIntegration(state, start)];
    },
    beforeSend: (event: SentryEvent, hint: unknown) => {
      if (!open()) {
        if (!strip) return null;
        // Only this report goes without the user: the one the site set stays on Sentry's scope
        // for after consent. Breadcrumbs left from before a withdrawal go too.
        delete event.user;
        delete event.breadcrumbs;
        if (event.request) event.request = { url: event.request.url?.split(/[?#]/)[0] };
      }
      return options.beforeSend ? options.beforeSend(event, hint) : event;
    },
    beforeBreadcrumb: gated(options.beforeBreadcrumb),
    beforeSendLog: gated(options.beforeSendLog),
    beforeSendMetric: gated(options.beforeSendMetric),
    tracePropagationTargets: start.targets,
  };

  const { tracesSampler, tracesSampleRate } = options;
  // With only a `tracesSampleRate`, Sentry lets a parent trace's decision win; so does this.
  const siteSampler =
    tracesSampler ??
    (tracesSampleRate == null
      ? undefined
      : (context: SamplingContext) => context.inheritOrSampleWith(tracesSampleRate));
  // A sampler turns tracing on, so one is added only where the site traces already.
  if (siteSampler) result.tracesSampler = (context) => (open() ? siteSampler(context) : 0);
  if (!errorsOpen) {
    // Sentry reads both only when it starts, so they hold for this page.
    result.sendClientReports = false;
    if (onReject === "minimal") result.dataCollection = MINIMAL_DATA_COLLECTION;
  }

  sync(state);
  // `integrations` is now always Sentry's function form, which every `init` accepts.
  return result as unknown as O;
}

/**
 * Sentry's consent gate for error reports, breadcrumbs, logs, metrics, tracing and the visit
 * report. It loads nothing: Sentry starts from your own `Sentry.init`, wrapped in
 * {@link sentryOptions}. A withdrawal closes the gates at once, with no reload, and a new grant
 * opens them again.
 *
 * @example
 * initCookieYes({ mode: "cookie-only", integrations: [sentry(), sentryReplay()] });
 */
export function sentry(config: SentryConfig = {}): Integration {
  return gateIntegration("sentry", config.category ?? "performance", shared().errors);
}

/**
 * Sentry Session Replay, consent-gated. It takes the `replayIntegration()` out of the options
 * given to {@link sentryOptions} and starts it, with your sample rates, once every category is
 * granted. A withdrawal stops the recording and drops its unsent part; a new grant starts a new
 * recording.
 *
 * @example
 * initCookieYes({ mode: "cookie-only", integrations: [sentry(), sentryReplay()] });
 */
export function sentryReplay(config: SentryReplayConfig = {}): Integration {
  return gateIntegration("sentry-replay", config.category ?? REPLAY_CATEGORIES, shared().replay);
}

function gateIntegration(id: string, category: string | string[], gate: Gate): Integration {
  gate.added = categoryList(category);
  if (process.env.NODE_ENV !== "production") warnIfCategoriesDiffer(id, gate);
  return {
    id,
    category,
    version: 1,
    load: "afterConsent",
    onRevoke: "silence",
    setup: (ctx) => {
      gate.live = ctx;
      sync(shared());
      return {
        silence: () => {
          // The engine also silences when the SDK restarts with consent still granted; the gate
          // then stays open until the new integration takes over.
          gate.granted = ctx.granted();
          // A runner stopped by a restart can be torn down after the new one has set up.
          if (gate.live === ctx) gate.live = undefined;
          sync(shared());
        },
        resume: () => {
          gate.live = ctx;
          sync(shared());
        },
      };
    },
  };
}

/** Our own Sentry integration, so that Sentry hands us its client. */
function consentIntegration(state: Shared, start: Start) {
  return {
    name: "CookieYesConsent",
    setup(client: SentryClient): void {
      start.client = client;
      client.on("beforeEnvelope", (envelope) => {
        if (isOpen(state.errors)) return;
        // Sentry sends what is left in the envelope, and nothing when it is empty.
        envelope[1] = envelope[1].filter(([item]) => !UNHOOKED_ITEMS.has(item.type));
      });
    },
    afterAllSetup(): void {
      // Ours comes last, so a Replay kept at start has made its sampling decision by now.
      if (start.replayState === "on") start.replayMode = start.replay?.getRecordingMode();
      sync(state);
    },
  };
}

/** Brings the Sentry client in line with both gates. Safe to call at any time. */
function sync(state: Shared): void {
  const start = state.start;
  if (!start) return;
  if (isOpen(state.errors)) {
    start.targets.splice(0, start.targets.length, ...start.siteTargets);
    if (start.client && start.session) {
      start.client.addIntegration(start.session);
      start.session = undefined;
    }
  } else {
    start.targets.length = 0;
  }

  const { client, replay } = start;
  if (!client || !replay) return;
  const open = isOpen(state.replay);
  if (!open && start.replayState === "on") {
    // Without a final upload; Replay also deletes its sessionStorage entry.
    void replay.stop({ flush: false });
    start.replayState = "off";
  } else if (open && start.replayState === "out") {
    client.addIntegration(replay);
    start.replayMode = replay.getRecordingMode();
    start.replayState = "on";
  } else if (open && start.replayState === "off") {
    if (start.replayMode === "session") replay.start();
    if (start.replayMode === "buffer") replay.startBuffering();
    start.replayState = "on";
  }
}

function isOpen(gate: Gate): boolean {
  return gate.live ? gate.live.granted() : gate.granted;
}

function shared(): Shared {
  const page = globalThis as unknown as Record<symbol, Shared | undefined>;
  page[STATE_KEY] ??= {
    errors: closedGate(),
    replay: closedGate(),
    start: undefined,
    warned: false,
  };
  return page[STATE_KEY];
}

function closedGate(): Gate {
  return { live: undefined, granted: false, read: undefined, added: undefined };
}

function categoryList(category: string | string[]): string[] {
  return [category].flat().sort();
}

/** Coerce `onReject`. Missing or invalid (a plain-JS caller): warn and fail safe to `"stop"`. */
function resolveOnReject(value: unknown): "stop" | "minimal" {
  if (value === "stop" || value === "minimal") return value;
  console.warn(
    '[cookieyes] sentryOptions(): `onReject` is required. Choose "stop" (nothing is sent ' +
      'without consent) or "minimal" (error reports without personal data). Falling back to "stop".',
  );
  return "stop";
}

function warnIfCategoriesDiffer(id: string, gate: Gate): void {
  if (!gate.read || !gate.added || gate.read.join() === gate.added.join()) return;
  console.warn(
    `[cookieyes] integration "${id}" is gated on "${gate.added.join(", ")}", but ` +
      `sentryOptions() reads "${gate.read.join(", ")}" when Sentry starts. Give both the same.`,
  );
}

function warnIfNotAdded(state: Shared): void {
  // The CookieYes setup can run after Sentry's start file, so wait for the page to load.
  if (state.warned || typeof document === "undefined" || document.readyState !== "complete") {
    return;
  }
  let missing: string | undefined;
  if (!state.errors.added) missing = "sentry()";
  else if (state.start?.replay && !state.replay.added) missing = "sentryReplay()";
  if (!missing) return;
  state.warned = true;
  console.warn(
    `[cookieyes] Add ${missing} to your CookieYes integrations: without it, sentryOptions() ` +
      "cannot follow the visitor's consent.",
  );
}
