import type { Integration, SetupCtx, SilenceControl } from "@cookieyes/core";
import { deleteCookie } from "./cookies.js";
import { devTrackScript } from "./dev-queue.js";

/** Declared locally so the guard survives as a literal; see core's `deprecations.ts`. */
declare const process: { env: { NODE_ENV?: string } };

/** Options for {@link linkedinInsight}. */
export type LinkedInInsightConfig = {
  /**
   * Your Insight Tag partner id: the `_linkedin_partner_id` value in the snippet
   * from Campaign Manager. Digits only. Pass an array to send to several accounts.
   */
  partnerId: string | string[];
  /**
   * Event id for the page-load event, set as `window._linkedin_event_id` before
   * the script loads, so LinkedIn can de-duplicate it against a Conversions API
   * event with the same id.
   */
  eventId?: string | undefined;
  /**
   * Reload the page when consent is withdrawn. Default `false`. LinkedIn offers no
   * supported way to stop its script, so without a reload it keeps reporting page
   * changes, clicks and time on page, without your partner id, until the next page load.
   */
  reloadOnRevoke?: boolean | undefined;
  /** Consent category that gates it. Default `"advertisement"`. */
  category?: string | undefined;
  /**
   * Override the integration id (only needed if you run more than one). Default
   * `"linkedin-insight"`. Instances share LinkedIn's one script and `lintrk`, so
   * withdrawing any of them stops conversions for all: give them the same category.
   */
  id?: string | undefined;
};

/**
 * LinkedIn Insight Tag (`lintrk`), consent-gated.
 *
 * Nothing loads until the category is granted (`load: "afterConsent"`): no
 * script, no `lintrk`, no partner id on the page, nothing stored.
 *
 * LinkedIn has no consent API and no supported way to stop its script once it
 * runs: removing it changes nothing. So on withdrawal (`onRevoke: "silence"`) we
 * do what can be done. `window.lintrk` is swapped for a function that drops calls,
 * so no conversion is sent; the partner ids and the visitor's hashed email are
 * cleared, so later reports name no account and carry no email; and what the tag
 * stored on this site is deleted. Its page-change, click and time-on-page reports
 * go on until the next page load, with the ad click id if the visit came from an
 * ad, as Hotjar's recording does. `reloadOnRevoke: true` reloads at once. A re-grant on the same
 * page puts `lintrk` and the partner ids back; it never loads a second copy.
 *
 * Send conversions with {@link linkedinTrack} and, for enhanced matching,
 * {@link linkedinSetUserData}: they do nothing without consent.
 *
 * @example
 * initCookieYes({ mode: "cookie-only", integrations: [linkedinInsight({ partnerId: "1234567" })] });
 */
export function linkedinInsight(config: LinkedInInsightConfig): Integration {
  const ids = (Array.isArray(config.partnerId) ? config.partnerId : [config.partnerId]).map((id) =>
    id.trim(),
  );
  return {
    id: config.id ?? "linkedin-insight",
    category: config.category ?? "advertisement",
    version: 1,
    load: "afterConsent",
    onRevoke: "silence",
    setup: (ctx) =>
      new Promise<SilenceControl>((resolve, reject) => {
        const control: SilenceControl = {
          silence: () => silence(ids, ctx, config.reloadOnRevoke ?? false),
          resume: () => resume(ids),
        };
        if (typeof window === "undefined" || typeof document === "undefined") {
          resolve(control);
          return;
        }
        if (ids.length === 0 || !ids.every((id) => /^\d+$/.test(id))) {
          console.error(
            "[cookieyes] linkedinInsight: partnerId must be digits, as in LinkedIn's snippet, " +
              "so the Insight Tag will not load.",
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
            if (ctx.granted()) resume(ids);
            resolve(control);
          }, 0);
        if (existing?.dataset.ckyLoaded === "true") {
          // A restart, or a re-grant after a runner restart: the script still runs
          // on this page, so never load a second copy.
          settle();
          return;
        }
        // Also when joining a load another instance or runner started.
        consented = true;
        addPartnerIds(ids);
        const script = existing ?? inject(config.eventId);
        // The engine applies a withdrawal only once setup has settled. Until then,
        // keep calls from waiting in LinkedIn's queue: the script sends them on arrival.
        ctx.onConsentChange(() => {
          if (settled) return;
          if (ctx.granted()) resume(ids);
          else drop(ids);
        });
        // Setup runs a moment after the grant, so consent may already be gone.
        if (!ctx.granted()) drop(ids);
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
            // Undo this attempt so a retry starts from a clean page.
            script.remove();
            const w = window as WindowWithLinkedIn;
            consented = false;
            if (w.lintrk?.q) delete w.lintrk;
            removePartnerIds(ids);
            reject(new Error("LinkedIn Insight Tag (insight.min.js) failed to load"));
          },
          { once: true },
        );
      }),
  };
}

/** Options for {@link linkedinTrack}. */
export type LinkedInTrackOptions = {
  /** Sent as `event_id`, so LinkedIn can de-duplicate against the same event sent through the Conversions API. */
  eventId?: string | undefined;
};

/**
 * Personal data for {@link linkedinSetUserData}. Only pass an address the visitor
 * gave you on this site, for example in the form whose conversion you send.
 */
export type LinkedInUserData = {
  /** LinkedIn's script hashes it with SHA-256 in the browser and sends only the hash. */
  email: string;
};

/**
 * Send a LinkedIn conversion, for example `linkedinTrack(9876543, { eventId: order.id })`,
 * with the conversion id from Campaign Manager. Does nothing before the visitor
 * accepts or after a withdrawal; the call is dropped, not sent later. A call made
 * while the script is still loading waits in LinkedIn's own queue.
 */
export function linkedinTrack(
  conversionId: number | string,
  options: LinkedInTrackOptions = {},
): void {
  const lintrk = live();
  if (!lintrk) {
    warnDropped();
    return;
  }
  lintrk(
    "track",
    options.eventId
      ? { conversion_id: conversionId, event_id: options.eventId }
      : { conversion_id: conversionId },
  );
}

/**
 * Pass the visitor's email for LinkedIn's enhanced matching (`lintrk("setUserData")`).
 * Same consent rules as {@link linkedinTrack}. This is personal data: see
 * {@link LinkedInUserData}.
 */
export function linkedinSetUserData(user: LinkedInUserData): void {
  const lintrk = live();
  if (!lintrk) {
    warnDropped();
    return;
  }
  lintrk("setUserData", { email: user.email });
}

const SCRIPT_ID = "cky-linkedin-insight";
const INSIGHT_JS = "https://snap.licdn.com/li.lms-analytics/insight.min.js";
/** What the tag writes on this site: localStorage keys, and cookies on the widest parent domain. */
const STORAGE_KEYS = ["li_adsId", "li_hem"];
const COOKIES = ["li_fat_id", "li_giant", "li_adsId"];

type Lintrk = ((command: string, data?: unknown) => void) & {
  /** The calls LinkedIn's snippet queues until the script has loaded. */
  q?: unknown[][] | undefined;
  /** On our stand-in after a withdrawal: the real function, put back on re-grant. */
  ckyReal?: Lintrk | undefined;
};
type WindowWithLinkedIn = Window &
  typeof globalThis & {
    lintrk?: Lintrk | undefined;
    _linkedin_partner_id?: string | undefined;
    _linkedin_data_partner_ids?: string[] | undefined;
    _linkedin_event_id?: string | undefined;
  };

/** LinkedIn's snippet: the `lintrk` queue and the script, with our own tag so the load can be awaited. */
function inject(eventId: string | undefined): HTMLScriptElement {
  const w = window as WindowWithLinkedIn;
  if (eventId) w._linkedin_event_id = eventId;
  if (!w.lintrk) {
    const queue: Lintrk = (command, data) => {
      queue.q?.push([command, data]);
    };
    queue.q = [];
    w.lintrk = queue;
  }
  const script = document.createElement("script");
  script.id = SCRIPT_ID;
  script.async = true;
  script.src = INSIGHT_JS;
  devTrackScript(script);
  document.head.appendChild(script);
  return script;
}

/** The script reads the ids each time it sends, so they must be back before tracking resumes. */
function addPartnerIds(ids: string[]): void {
  const w = window as WindowWithLinkedIn;
  w._linkedin_partner_id ??= ids[0];
  w._linkedin_data_partner_ids ??= [];
  for (const id of ids) {
    if (!w._linkedin_data_partner_ids.includes(id)) w._linkedin_data_partner_ids.push(id);
  }
}

function removePartnerIds(ids: string[]): void {
  const w = window as WindowWithLinkedIn;
  if (w._linkedin_partner_id !== undefined && ids.includes(w._linkedin_partner_id)) {
    delete w._linkedin_partner_id;
  }
  const rest = w._linkedin_data_partner_ids?.filter((id) => !ids.includes(id));
  if (rest?.length) w._linkedin_data_partner_ids = rest;
  else delete w._linkedin_data_partner_ids;
}

/**
 * Stop the helpers and site code from reaching LinkedIn. `lintrk` sends
 * conversions whatever happens to the script, so it is swapped for a stand-in
 * that drops them; a queued call is dropped with it. The reports the script sends
 * by itself read the partner ids at send time, so without them they name no
 * account (checked in December 2026, see contributing/design/vendor-runtime-behaviour.md).
 */
function drop(ids: string[]): void {
  consented = false;
  const w = window as WindowWithLinkedIn;
  const real = w.lintrk;
  if (real && !real.ckyReal) w.lintrk = Object.assign(() => {}, { ckyReal: real });
  removePartnerIds(ids);
}

/** Withdrawal, and also teardown while still granted. */
function silence(ids: string[], ctx: SetupCtx, reloadOnRevoke: boolean): void {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  const real = (window as WindowWithLinkedIn).lintrk;
  drop(ids);

  // The rest only on a real withdrawal: a restart with consent still granted
  // keeps the visitor's ad click (li_fat_id) for the next runner.
  if (ctx.granted()) return;
  // The script keeps a hashed email in memory and adds it to every report; an
  // empty one clears it without a request. It re-creates li_adsId, deleted below.
  if (real && !real.q && !real.ckyReal) real("setUserData", { email: "" });
  for (const name of COOKIES) deleteCookie(name);
  try {
    for (const key of STORAGE_KEYS) localStorage.removeItem(key);
  } catch {
    // Storage can throw (private mode / disabled): non-fatal.
  }
  if (reloadOnRevoke) window.location.reload();
}

/** Re-grant: the partner ids and the real `lintrk` back on the page. */
function resume(ids: string[]): void {
  if (typeof window === "undefined") return;
  consented = true;
  const w = window as WindowWithLinkedIn;
  addPartnerIds(ids);
  if (w.lintrk?.ckyReal) w.lintrk = w.lintrk.ckyReal;
}

/** Granted and not withdrawn since; the helpers send only then. */
let consented = false;

/** The queue or the loaded `lintrk`, unless consent is missing or withdrawn. */
function live(): Lintrk | undefined {
  if (typeof window === "undefined" || !consented) return undefined;
  return (window as WindowWithLinkedIn).lintrk;
}

let warned = false;
/** Dev-only, once per page: a helper call went nowhere. */
function warnDropped(): void {
  if (process.env.NODE_ENV !== "production" && !warned) {
    warned = true;
    console.warn(
      "[cookieyes] LinkedIn Insight Tag call dropped: the visitor has not granted its category, " +
        "or has withdrawn it. Calls outside consent are not queued.",
    );
  }
}
