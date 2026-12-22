import type { Integration, SetupCtx, SilenceControl } from "@cookieyes/core";
import { deleteCookie } from "./cookies.js";
import { devTrackScript } from "./dev-queue.js";

/** Declared locally so the guard survives as a literal; see core's `deprecations.ts`. */
declare const process: { env: { NODE_ENV?: string } };

/** Options for {@link xPixel}. */
export type XPixelConfig = {
  /**
   * Your pixel id: the value in `twq("config", "…")` in the base code from X's Events
   * Manager. Pass an array to send to several pixels.
   */
  pixelId: string | string[];
  /**
   * X Restricted Data Use (US privacy). Leave unset to turn it on for a US opt-out
   * visitor (CCPA); `true`/`false` forces it on/off. It asks X to restrict how it uses
   * the events, and can lower campaign performance.
   */
  limitedDataUse?: boolean | undefined;
  /** Send no page address to X, for sites whose addresses hold personal data. Default `false`. */
  hidePageLocation?: boolean | undefined;
  /**
   * Reload the page when consent is withdrawn. Default `false`. X has no consent
   * switch and its script cannot be unloaded: without a reload it can still send
   * page-leave and dataLayer events until the next page load.
   */
  reloadOnRevoke?: boolean | undefined;
  /** Where to load the pixel from. Default X's own `uwt.js`. */
  scriptUrl?: string | undefined;
  /** Consent category that gates it. Default `"advertisement"`. */
  category?: string | undefined;
};

/** A product in {@link XEventParams}, in the pixel's own names. */
export type XContent = {
  content_type?: string | undefined;
  content_id?: string | undefined;
  content_name?: string | undefined;
  content_price?: number | undefined;
  num_items?: number | undefined;
  content_group_id?: string | undefined;
};

/**
 * Event data for {@link xTrack}, in the pixel's own names. `email_address` and
 * `phone_number` are personal data: only pass values the visitor gave you on
 * this site, for example at checkout. X's script hashes them with SHA-256 in
 * the browser and sends only the hash.
 */
export type XEventParams = {
  value?: number | undefined;
  /** ISO 4217 code, for example `"USD"`. */
  currency?: string | undefined;
  /** For de-duplication with X's Conversion API: send the same id from your server. */
  conversion_id?: string | undefined;
  search_string?: string | undefined;
  description?: string | undefined;
  status?: "started" | "completed" | undefined;
  contents?: XContent[] | undefined;
  /** Trimmed and lowercased before X hashes it, so the hash matches. */
  email_address?: string | undefined;
  /** With the country code, for example `"+15551234567"`. */
  phone_number?: string | undefined;
};

/**
 * X (Twitter) Pixel (`twq`), consent-gated.
 *
 * Nothing loads until the category is granted (`load: "afterConsent"`): no
 * script, no `twq`, no cookie. On grant we create X's queue, queue `config`
 * for each pixel (with Restricted Data Use and the hidden page address when
 * set) and load `uwt.js`, which records the first site visit.
 *
 * X has no consent switch and no way to unload its script. On withdrawal
 * (`onRevoke: "silence"`) we swap `window.twq` for an empty function, so no
 * call reaches X, and delete the pixel's cookies on this site. The script's
 * own page-leave and dataLayer events go on until the next page load, and it
 * writes its cookies again; we delete them again whenever the page is hidden
 * or left, so none is left behind. `reloadOnRevoke: true` reloads at once. A
 * re-grant on the same page puts the real `twq` back; it never loads a second
 * copy.
 *
 * Send events with {@link xTrack}: it does nothing without consent. X does not
 * count route changes by itself: in a single-page app, send a page view event
 * with {@link xTrack} on each one.
 *
 * @example
 * initCookieYes({ mode: "cookie-only", integrations: [xPixel({ pixelId: "o1abc" })] });
 */
export function xPixel(config: XPixelConfig): Integration {
  const ids = (Array.isArray(config.pixelId) ? config.pixelId : [config.pixelId]).map((id) =>
    id.trim(),
  );
  return {
    id: "x-pixel",
    category: config.category ?? "advertisement",
    version: 1,
    load: "afterConsent",
    onRevoke: "silence",
    setup: (ctx) =>
      new Promise<SilenceControl>((resolve, reject) => {
        const control: SilenceControl = {
          silence: () => silence(ctx, config.reloadOnRevoke ?? false),
          resume,
        };
        if (typeof window === "undefined" || typeof document === "undefined") {
          resolve(control);
          return;
        }
        if (ids.length === 0 || ids.some((id) => !id)) {
          console.error("[cookieyes] xPixel: pixelId is empty, so the X Pixel will not load.");
          // Nothing loaded, so a withdrawal has nothing to clean up or reload.
          resolve({ silence: () => {}, resume: () => {} });
          return;
        }
        const existing = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null;
        // A runner stopped just before silences the same script once its own
        // setup settles. Settle after that, then undo it if this runner is granted.
        let settled = false;
        const settle = () =>
          setTimeout(() => {
            settled = true;
            if (ctx.granted()) resume();
            resolve(control);
          }, 0);
        if (existing?.dataset.ckyLoaded === "true") {
          // A restart, or a re-grant after a runner restart: the script still runs
          // on this page, so never load a second copy.
          settle();
          return;
        }
        consented = true;
        const script =
          existing ??
          inject(ids, {
            // Restricted Data Use: explicit config wins; otherwise on for a US opt-out (CCPA) visitor.
            restrictedDataUse: config.limitedDataUse ?? ctx.region.regulation === "CCPA",
            hidePageLocation: config.hidePageLocation ?? false,
            scriptUrl: config.scriptUrl ?? UWT_JS,
          });
        // The engine applies a withdrawal only once setup has settled. Until then,
        // keep the queue away from the script: it sends whatever it finds there.
        ctx.onConsentChange(() => {
          if (settled) return;
          if (ctx.granted()) resume();
          else pause();
        });
        // Setup runs a moment after the grant, so consent may already be gone.
        if (!ctx.granted()) pause();
        script.addEventListener(
          "load",
          () => {
            script.dataset.ckyLoaded = "true";
            settle();
          },
          { once: true },
        );
        script.addEventListener(
          "error",
          () => {
            // Undo this attempt so a retry queues `config` once, not twice. A `twq`
            // the site already had stays.
            script.remove();
            consented = false;
            const w = window as WindowWithX;
            const twq = paused ?? w.twq;
            paused = undefined;
            if (twq === ownQueue) delete w.twq;
            else w.twq = twq;
            reject(new Error("X Pixel (uwt.js) failed to load"));
          },
          { once: true },
        );
      }),
  };
}

/**
 * Send an X event, for example
 * `xTrack("tw-o1abc-od4xm", { value: 49, currency: "USD", conversion_id: order.id })`, with
 * the event id from X's Events Manager. Does nothing before the visitor accepts or
 * after a withdrawal; the call is dropped, not sent later. A call made while the
 * script is still loading waits in X's own queue.
 */
export function xTrack(eventId: string, params: XEventParams = {}): void {
  const twq = live();
  if (!twq) {
    warnDropped();
    return;
  }
  const data: XEventParams = { ...params };
  // X hashes the address as given, so "Ada@Example.com " and "ada@example.com" would not match.
  if (data.email_address !== undefined)
    data.email_address = data.email_address.trim().toLowerCase();
  if (data.phone_number !== undefined && !data.phone_number.trim().startsWith("+")) {
    warnPhone();
  }
  twq("event", eventId, data);
}

const SCRIPT_ID = "cky-x-pixel";
const UWT_JS = "https://static.ads-twitter.com/uwt.js";
/** The pixel's first-party cookies, on the widest parent domain. */
const COOKIES = ["_twclid", "_twpid", "_twsid"];
/** X's own base code, its older Universal Website Tag and its Single Event tag. */
const OTHER_X_TAGS =
  'script[src*="ads-twitter.com/uwt.js"], script[src*="ads-twitter.com/oct.js"], script[src*="platform.twitter.com/oct.js"]';

type Twq = ((...args: unknown[]) => void) & {
  /** Calls made before the script loads; the script sends them on arrival. */
  queue?: unknown[][] | undefined;
  /** Added by the script when it runs. */
  exe?: ((...args: unknown[]) => void) | undefined;
  version?: string | undefined;
};
type WindowWithX = Window & typeof globalThis & { twq?: Twq | undefined };

/** X's queue, a port of the base code: calls wait until the script adds `exe`. */
function createStub(): Twq {
  const twq: Twq = Object.assign(
    (...args: unknown[]) => {
      if (twq.exe) twq.exe(...args);
      else twq.queue?.push(args);
    },
    { version: "1.1", queue: [] as unknown[][] },
  );
  return twq;
}

/** Create `twq`, queue `config` for each pixel, and add `uwt.js` with our own tag so the load can be awaited. */
function inject(
  ids: string[],
  opts: { restrictedDataUse: boolean; hidePageLocation: boolean; scriptUrl: string },
): HTMLScriptElement {
  const w = window as WindowWithX;
  if (w.twq || document.querySelector(OTHER_X_TAGS)) warnDuplicate();
  if (!w.twq) ownQueue = w.twq = createStub();
  const twq = w.twq;
  // X reads this before `config`, as its documentation requires.
  if (opts.hidePageLocation) twq("set", { hide_page_location: true });
  for (const id of ids) {
    if (opts.restrictedDataUse) twq("config", id, { restricted_data_use: "restrict_optimization" });
    else twq("config", id);
  }

  const script = document.createElement("script");
  script.id = SCRIPT_ID;
  script.async = true;
  script.src = opts.scriptUrl;
  devTrackScript(script);
  document.head.appendChild(script);
  return script;
}

/**
 * Swap `twq` for an empty function, keeping the real one to put back on a
 * re-grant, so neither our helper nor the site's own calls reach X. Swapped
 * while the script is still loading, the script finds no queue and starts
 * nothing.
 */
function pause(): void {
  consented = false;
  const w = window as WindowWithX;
  if (w.twq && !paused) {
    paused = w.twq;
    w.twq = () => {};
  }
}

/** Withdrawal, and also teardown while still granted. */
function silence(ctx: SetupCtx, reloadOnRevoke: boolean): void {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  pause();

  // The rest only on a real withdrawal: a restart with consent still granted
  // keeps the visitor's cookies for the next runner.
  if (ctx.granted()) return;
  clearCookies();
  // The running script keeps its own page-leave and dataLayer listeners, and
  // writes its cookies again when the page is hidden or left (also during a
  // reload). These listeners run after the script's, so nothing is left behind
  // (checked in December 2026, see contributing/design/vendor-runtime-behaviour.md).
  if (!watching) {
    watching = true;
    window.addEventListener("visibilitychange", clearWhileWithdrawn);
    window.addEventListener("pagehide", clearWhileWithdrawn);
  }
  if (reloadOnRevoke) window.location.reload();
}

/** Re-grant: the real `twq` back on the page. */
function resume(): void {
  if (typeof window === "undefined") return;
  consented = true;
  if (!paused) return;
  (window as WindowWithX).twq = paused;
  paused = undefined;
}

function clearCookies(): void {
  for (const name of COOKIES) deleteCookie(name);
}

function clearWhileWithdrawn(): void {
  if (!consented) clearCookies();
}

/** Granted and not withdrawn since; the helper sends only then. */
let consented = false;
/** The real `twq` while the empty stand-in is on the page. */
let paused: Twq | undefined;
/** The queue {@link inject} created, so a failed load removes only ours. */
let ownQueue: Twq | undefined;
/** Set once the cookie listeners are on the page. */
let watching = false;

/** The queue or the loaded `twq`, unless consent is missing or withdrawn. */
function live(): Twq | undefined {
  if (typeof window === "undefined" || !consented) return undefined;
  return (window as WindowWithX).twq;
}

let warnedDropped = false;
/** Dev-only, once per page: a helper call went nowhere. */
function warnDropped(): void {
  if (process.env.NODE_ENV !== "production" && !warnedDropped) {
    warnedDropped = true;
    console.warn(
      "[cookieyes] X Pixel call dropped: the visitor has not granted its category, or has " +
        "withdrawn it. Calls outside consent are not queued.",
    );
  }
}

let warnedDuplicate = false;
/** Dev-only, once per page: X's own pixel code is on the page too. */
function warnDuplicate(): void {
  if (process.env.NODE_ENV !== "production" && !warnedDuplicate) {
    warnedDuplicate = true;
    console.warn(
      "[cookieyes] xPixel: X's own pixel code is already on the page, so it loads without " +
        "consent and counts every visit twice. Remove it and keep only the integration.",
    );
  }
}

let warnedPhone = false;
/** Dev-only, once per page: X needs the country code to match a phone number. */
function warnPhone(): void {
  if (process.env.NODE_ENV !== "production" && !warnedPhone) {
    warnedPhone = true;
    console.warn(
      '[cookieyes] xTrack: phone_number has no country code. X needs one, for example "+15551234567".',
    );
  }
}
