import type { Integration, SetupCtx, SilenceControl } from "@cookieyes/core";
import { devTrackScript } from "./dev-queue.js";

/** Custom property values, as Plausible accepts them. */
type Properties = Record<string, string | number | boolean>;

/**
 * An event as Plausible is about to send it: what `transformRequest` receives.
 * The optional fields leave out `| undefined` on purpose: they match Plausible's
 * own type exactly, so a function typed for its npm package fits here unchanged.
 */
export type PlausibleRequestPayload = {
  /** Event name, such as `"pageview"`. */
  n: string;
  /** Page address. */
  u: string;
  /** Your site's domain in Plausible. */
  d: string;
  /** Referrer. */
  r?: string | null;
  /** Custom properties. */
  p?: Properties;
  /** Revenue. */
  $?: { amount: number | string; currency: string };
  /** `false` for an event kept out of the bounce rate. */
  i?: boolean;
} & Record<string, unknown>;

/** Options for {@link plausibleEvent}, as Plausible's own `track` takes them. */
export type PlausibleEventOptions = {
  /**
   * Custom properties. Never put personal data in them: Plausible cannot delete
   * a single value afterwards.
   */
  props?: Properties | undefined;
  /** Revenue for a goal, for example `{ amount: 9.99, currency: "EUR" }`. */
  revenue?: { amount: number | string; currency: string } | undefined;
  /** `false` keeps the event out of the bounce rate. Default `true`. */
  interactive?: boolean | undefined;
  /** Record the event for this page address instead of the current one. */
  url?: string | undefined;
  /**
   * Called when the request is done, or with no result when the event is
   * dropped, as Plausible does for an event it ignores.
   */
  callback?: ((result?: { status: number } | { error: unknown }) => void) | undefined;
};

/** Plausible's own `init` options. All but `transformRequest` reach it unchanged. */
type PlausibleOptions = {
  /**
   * Where Plausible sends events. Default: Plausible's own endpoint. Set it for a
   * proxy or self-hosted Plausible: a proxied script still sends to plausible.io
   * without it, because the address is built into the script.
   */
  endpoint?: string | undefined;
  /** Count changes of the `#` part of the address as page views. Default `false`. */
  hashBasedRouting?: boolean | undefined;
  /** Send outbound link clicks. Default: your Plausible site settings for the script, `false` for npm. */
  outboundLinks?: boolean | undefined;
  /** Send file downloads. Default: your Plausible site settings for the script, `false` for npm. */
  fileDownloads?: boolean | { fileExtensions: string[] } | undefined;
  /** Send form submissions. Default: your Plausible site settings for the script, `false` for npm. */
  formSubmissions?: boolean | undefined;
  /** Properties added to every event, or a function of the event name that returns them. */
  customProperties?: Properties | ((eventName: string) => Properties) | undefined;
  /** Send from `localhost` and from browsers driven by automation tools. Default `false`. */
  captureOnLocalhost?: boolean | undefined;
  /** Count the first page and every route change. Default `true`. */
  autoCapturePageviews?: boolean | undefined;
  /** Log each ignored event in the console. Default `true`. */
  logging?: boolean | undefined;
  /**
   * Change an event before it is sent, or return `null` to drop it. Runs only for
   * events the visitor's consent lets through.
   */
  transformRequest?:
    | ((payload: PlausibleRequestPayload) => PlausibleRequestPayload | null)
    | undefined;
};

/** The part of `@plausible-analytics/tracker` the integration calls. */
type PlausibleModule = {
  init(config: PlausibleOptions & { domain: string }): void;
  track(eventName: string, options: PlausibleEventOptions): void;
};

/** Options for {@link plausibleAnalytics}: one way to install Plausible, plus its own `init` options. */
export type PlausibleAnalyticsConfig = PlausibleOptions & {
  /** Consent category that gates it. Default `"analytics"`. */
  category?: string | undefined;
} & (
    | {
        /** The `pa-…` id in your Plausible snippet's script address. */
        scriptId: string;
        /**
         * Load the script from this address instead of
         * `https://plausible.io/js/<scriptId>.js`: a proxy, or self-hosted Plausible.
         */
        scriptUrl?: string | undefined;
        npm?: never;
        domain?: never;
      }
    | {
        /** Loads your own copy of Plausible's npm package: `() => import("@plausible-analytics/tracker")`. */
        npm: () => Promise<PlausibleModule>;
        /** Your site's domain as added in Plausible. */
        domain: string;
        scriptId?: never;
        scriptUrl?: never;
      }
  );

/**
 * Plausible Analytics, consent-gated, from Plausible's `pa-…` script or your own
 * copy of its npm package.
 *
 * Nothing loads until the category is granted (`load: "afterConsent"`): no
 * script, no `window.plausible`, no request. On grant we load Plausible and call
 * its `init` once, with a `transformRequest` that drops every event unless the
 * category is granted at the moment it is sent. Yours, if you pass one, runs
 * after ours and only for events ours lets through.
 *
 * Plausible stores nothing in the browser and cannot be unloaded. On withdrawal
 * (`onRevoke: "silence"`) the gate closes and nothing more is sent from the page,
 * including time on page, with no reload. A re-grant opens it again; the next
 * page view counts.
 *
 * Send custom events with {@link plausibleEvent}. Plausible starts once per
 * page, so there is no `id` option.
 *
 * @example
 * initCookieYes({ mode: "cookie-only", integrations: [plausibleAnalytics({ scriptId: "pa-abc123def456" })] });
 */
export function plausibleAnalytics(config: PlausibleAnalyticsConfig): Integration {
  const { scriptId, scriptUrl, npm, domain, category, transformRequest, ...options } = config;
  const init: PlausibleOptions = {
    ...options,
    transformRequest: (payload) => {
      // Read at send time: consent can be withdrawn before the engine calls silence().
      if (!gateOpen()) return null;
      return transformRequest ? transformRequest(payload) : payload;
    },
  };

  return {
    id: "plausible",
    category: category ?? "analytics",
    version: 1,
    load: "afterConsent",
    onRevoke: "silence",
    setup: (ctx) => {
      if (typeof window === "undefined" || typeof document === "undefined") {
        return { silence: () => {}, resume: () => {} };
      }
      live = ctx;
      started ??= (
        npm
          ? startNpm(npm, { ...init, domain })
          : startScript(scriptUrl ?? `https://plausible.io/js/${scriptId}.js`, init)
      ).catch((err: unknown) => {
        started = undefined; // so the next grant tries again
        throw err;
      });
      return started.then(
        (): SilenceControl => ({
          silence: () => {
            // A runner stopped after its replacement started clears only its own context.
            if (live === ctx) live = undefined;
            // The engine also silences when the SDK is stopped with consent still
            // granted. Only a real withdrawal ends the page's engagement, and never
            // while a replacement runner holds the gate open: the page view would count.
            if (ctx.granted() || gateOpen()) return;
            // Plausible's scroll-depth and time-on-page events skip transformRequest.
            // A page view the gate drops marks the page as ignored, which stops them
            // after one last event for the time before the withdrawal (checked in
            // December 2026, see contributing/design/vendor-runtime-behaviour.md).
            tracker?.("pageview", {});
          },
          resume: () => {
            live = ctx;
          },
        }),
      );
    },
  };
}

/**
 * Send a custom event to Plausible, for example
 * `plausibleEvent("Signup", { props: { plan: "pro" } })`. Without consent, or
 * before Plausible has loaded, it sends nothing (the event is dropped, not sent
 * later) and calls `callback` with no result. It never throws.
 */
export function plausibleEvent(name: string, options: PlausibleEventOptions = {}): void {
  if (tracker && gateOpen()) tracker(name, options);
  else options.callback?.();
}

const SCRIPT_ID = "cky-plausible";

type WindowWithPlausible = Window &
  typeof globalThis & {
    plausible?:
      | (PlausibleModule["track"] & { init?: (options: PlausibleOptions) => void })
      | undefined;
  };

/** The running integration's setup context, while its category is granted. */
let live: SetupCtx | undefined;
/** Loading and `init`, once per page: Plausible's npm `init` throws on a second call. */
let started: Promise<void> | undefined;
/** Plausible's `track`, once `init` has run. */
let tracker: PlausibleModule["track"] | undefined;

function gateOpen(): boolean {
  return live?.granted() === true;
}

async function startNpm(
  load: () => Promise<PlausibleModule>,
  options: PlausibleOptions & { domain: string },
): Promise<void> {
  const plausible = await load();
  plausible.init(options);
  tracker = plausible.track;
}

async function startScript(src: string, options: PlausibleOptions): Promise<void> {
  // Plausible's own snippet is still on the page. Its script would skip our init,
  // so our gate would never be installed, and it replays calls made before consent.
  if ((window as WindowWithPlausible).plausible) {
    throw new Error(
      "Plausible's own snippet is on the page, so Plausible would run without consent. " +
        "Remove it: plausibleAnalytics() loads Plausible itself.",
    );
  }
  await loadScript(src);
  const w = window as WindowWithPlausible;
  // The per-site script waits for init; a file without it is not that script.
  if (typeof w.plausible?.init !== "function") {
    throw new Error(`${src} is not Plausible's per-site script: it defines no plausible.init`);
  }
  w.plausible.init(options);
  // init replaces window.plausible with Plausible's track function.
  tracker = w.plausible;
}

function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.id = SCRIPT_ID;
    script.async = true;
    script.src = src;
    script.addEventListener("load", () => resolve(), { once: true });
    script.addEventListener(
      "error",
      () => {
        script.remove(); // so a retry adds a fresh tag
        reject(new Error(`Plausible's script failed to load from ${src}`));
      },
      { once: true },
    );
    devTrackScript(script);
    document.head.appendChild(script);
  });
}
