import type { Integration, SetupCtx, SilenceControl } from "@cookieyes/core";
import { deleteCookie } from "./cookies.js";
import { devTrackScript } from "./dev-queue.js";

/** Declared locally so the guard survives as a literal; see core's `deprecations.ts`. */
declare const process: { env: { NODE_ENV?: string } };

/** Options for {@link redditPixel}. */
export type RedditPixelConfig = {
  /** Your pixel id: the value in `rdt("init", "…")` in the base code from Reddit Ads. */
  pixelId: string;
  /**
   * Send a `PageVisit` when the pixel loads. Default `true`. Reddit does not count
   * route changes by itself: in a single-page app, call `redditTrack("PageVisit")`
   * on each one.
   */
  autoPageVisit?: boolean | undefined;
  /**
   * Reddit Limited Data Use (US privacy). Leave unset to turn it on for a US
   * opt-out visitor (CCPA); `true`/`false` forces it on/off. The visitor's country
   * and state go with it when the SDK knows the region.
   */
  limitedDataUse?: boolean | undefined;
  /**
   * Reload the page when consent is withdrawn. Default `false`. Reddit's script
   * cannot be unloaded: without a reload it sends nothing more, but parts of it
   * can log errors in the console until the next page load.
   */
  reloadOnRevoke?: boolean | undefined;
  /** Consent category that gates it. Default `"advertisement"`. */
  category?: string | undefined;
};

/** Reddit's standard events. Send any other conversion as `"Custom"` with a `customEventName`. */
export type RedditStandardEvent =
  | "PageVisit"
  | "ViewContent"
  | "Search"
  | "AddToCart"
  | "AddToWishlist"
  | "Purchase"
  | "Lead"
  | "SignUp"
  | "Custom";

/** A product in {@link RedditEventParams}. */
export type RedditProduct = {
  id?: string | undefined;
  name?: string | undefined;
  category?: string | undefined;
};

/**
 * Event data for {@link redditTrack}, in the pixel's own names. `email`,
 * `phoneNumber` and `externalId` are personal data: only pass values the visitor
 * gave you on this site. Reddit's script hashes them with SHA-256 in the browser
 * and keeps the email and phone hashes in its cookies for later events.
 */
export type RedditEventParams = {
  value?: number | undefined;
  currency?: string | undefined;
  itemCount?: number | undefined;
  products?: RedditProduct[] | undefined;
  /** The name of a `"Custom"` event. Reddit's documentation allows 64 characters. */
  customEventName?: string | undefined;
  transactionId?: string | undefined;
  /** For de-duplication with Reddit's Conversions API. The script sends it hashed. */
  conversionId?: string | undefined;
  email?: string | undefined;
  phoneNumber?: string | undefined;
  externalId?: string | undefined;
  [key: string]: unknown;
};

/**
 * Reddit Pixel (`rdt`), consent-gated.
 *
 * Nothing loads until the category is granted (`load: "afterConsent"`): no
 * script, no `rdt`, no cookie. On grant we create Reddit's queue, queue `init`
 * and the first `PageVisit`, and load `pixel.js`.
 *
 * Reddit has no consent API and no way to unload its script. On withdrawal
 * (`onRevoke: "silence"`) we turn its cookies off, swap `window.rdt` for an empty
 * function so nothing more is sent, and delete what it stored on this site. Its
 * leftover code can log errors in the console until the next page load;
 * `reloadOnRevoke: true` reloads at once. A re-grant on the same page puts the
 * real `rdt` back; it never loads a second copy, which would count events twice.
 *
 * Send events with {@link redditTrack}: it does nothing without consent.
 *
 * Reddit's script supports one pixel per page, so there is no `id` option.
 *
 * @example
 * initCookieYes({ mode: "cookie-only", integrations: [redditPixel({ pixelId: "a2_abc123" })] });
 */
export function redditPixel(config: RedditPixelConfig): Integration {
  const pixelId = config.pixelId.trim();
  return {
    id: "reddit-pixel",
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
        if (!pixelId) {
          console.error(
            "[cookieyes] redditPixel: pixelId is empty, so the Reddit Pixel will not load.",
          );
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
          inject(pixelId, {
            autoPageVisit: config.autoPageVisit ?? true,
            // Limited Data Use: explicit config wins; otherwise on for a US opt-out (CCPA) visitor.
            limitedDataUse: config.limitedDataUse ?? ctx.region.regulation === "CCPA",
            region: ctx.region.region,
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
            // Undo this attempt so a retry queues init and the page visit once, not
            // twice. An `rdt` the site already had stays.
            script.remove();
            consented = false;
            const w = window as WindowWithReddit;
            const rdt = paused ?? w.rdt;
            paused = undefined;
            if (rdt === ownQueue) delete w.rdt;
            else w.rdt = rdt;
            reject(new Error("Reddit Pixel (pixel.js) failed to load"));
          },
          { once: true },
        );
      }),
  };
}

/**
 * Send a Reddit event, for example
 * `redditTrack("Purchase", { value: 19.99, currency: "USD", conversionId: order.id })`,
 * or `redditTrack("PageVisit")` on a route change. Does nothing before the visitor
 * accepts or after a withdrawal; the call is dropped, not sent later. A call made
 * while the script is still loading waits in Reddit's own queue.
 */
export function redditTrack(event: RedditStandardEvent, params: RedditEventParams = {}): void {
  const rdt = live();
  if (!rdt) {
    warnDropped();
    return;
  }
  rdt("track", event, params);
}

const SCRIPT_ID = "cky-reddit-pixel";
const PIXEL_JS = "https://www.redditstatic.com/ads/pixel.js";
/** The pixel's first-party cookies, on the widest parent domain. */
const COOKIES = ["_rdt_uuid", "_rdt_cid", "_rdt_em", "_rdt_pn"];
/** The pixel's sessionStorage key: its config for the rest of the visit. */
const STORAGE_KEY = "_rdt_cfg";

type Rdt = ((...args: unknown[]) => void) & {
  /** Calls made before the script loads; the script sends them on arrival. */
  callQueue?: unknown[][] | undefined;
  /** Added by the script when it runs. */
  sendEvent?: ((...args: unknown[]) => void) | undefined;
};
type WindowWithReddit = Window & typeof globalThis & { rdt?: Rdt | undefined };

/** Reddit's queue, a port of the base code: calls wait until the script adds `sendEvent`. */
function createStub(): Rdt {
  const rdt: Rdt = Object.assign(
    (...args: unknown[]) => {
      if (rdt.sendEvent) rdt.sendEvent(...args);
      else rdt.callQueue?.push(args);
    },
    { callQueue: [] as unknown[][] },
  );
  return rdt;
}

/** Create `rdt`, queue `init` and the first page visit, and add `pixel.js` with our own tag so the load can be awaited. */
function inject(
  pixelId: string,
  opts: { autoPageVisit: boolean; limitedDataUse: boolean; region: string | undefined },
): HTMLScriptElement {
  const w = window as WindowWithReddit;
  if (!w.rdt) ownQueue = w.rdt = createStub();
  const rdt = w.rdt;
  const options: Record<string, unknown> = { optOut: false, useDecimalCurrencyValues: true };
  if (opts.limitedDataUse) {
    options.dpm = "LDU";
    const region = opts.region?.toUpperCase();
    const country = region?.split("-")[0];
    if (country) options.dpcc = country;
    if (region?.includes("-")) options.dprc = region;
  }
  rdt("init", pixelId, options);
  if (opts.autoPageVisit) rdt("track", "PageVisit");

  const script = document.createElement("script");
  script.id = SCRIPT_ID;
  script.async = true;
  script.src = PIXEL_JS;
  devTrackScript(script);
  document.head.appendChild(script);
  return script;
}

/**
 * Swap `rdt` for an empty function, keeping the real one to put back on a
 * re-grant. Every helper, site and dashboard event goes through `window.rdt`, so
 * this stops all sending. The stand-in must stay empty: one that copies the
 * script's own properties lets its page scanner write the email cookie again
 * (checked in December 2026, see contributing/design/vendor-runtime-behaviour.md).
 * Swapped while the script is still loading, the script finds no queue and
 * starts nothing.
 */
function pause(): void {
  consented = false;
  const w = window as WindowWithReddit;
  if (w.rdt && !paused) {
    paused = w.rdt;
    w.rdt = () => {};
  }
}

/** Withdrawal, and also teardown while still granted. */
function silence(ctx: SetupCtx, reloadOnRevoke: boolean): void {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  const real = paused ?? (window as WindowWithReddit).rdt;
  pause();

  // The rest only on a real withdrawal: a restart with consent still granted
  // keeps the visitor's cookies for the next runner.
  if (ctx.granted()) return;
  // Called on the real function, the script stops writing its cookies; on the
  // stand-in it would do nothing.
  if (real?.sendEvent) real("disableFirstPartyCookies");
  cookiesOff = true;
  for (const name of COOKIES) deleteCookie(name);
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage can throw (private mode / disabled): non-fatal.
  }
  if (reloadOnRevoke) window.location.reload();
}

/** Re-grant: the real `rdt` back on the page, and its cookies on again if a withdrawal turned them off. */
function resume(): void {
  if (typeof window === "undefined") return;
  consented = true;
  if (!paused) return;
  const real = paused;
  paused = undefined;
  (window as WindowWithReddit).rdt = real;
  if (cookiesOff && real.sendEvent) {
    cookiesOff = false;
    real("enableFirstPartyCookies");
  }
}

/** Granted and not withdrawn since; the helper sends only then. */
let consented = false;
/** The real `rdt` while the empty stand-in is on the page. */
let paused: Rdt | undefined;
/** The queue {@link inject} created, so a failed load removes only ours. */
let ownQueue: Rdt | undefined;
/** Set when a withdrawal turned the script's cookies off, so a re-grant turns them on. */
let cookiesOff = false;

/** The queue or the loaded `rdt`, unless consent is missing or withdrawn. */
function live(): Rdt | undefined {
  if (typeof window === "undefined" || !consented) return undefined;
  return (window as WindowWithReddit).rdt;
}

let warned = false;
/** Dev-only, once per page: a helper call went nowhere. */
function warnDropped(): void {
  if (process.env.NODE_ENV !== "production" && !warned) {
    warned = true;
    console.warn(
      "[cookieyes] Reddit Pixel call dropped: the visitor has not granted its category, or " +
        "has withdrawn it. Calls outside consent are not queued.",
    );
  }
}
