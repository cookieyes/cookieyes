import {
  DEFAULT_CATEGORIES,
  type GoogleConsentSignal,
  type Integration,
  type SetupCtx,
} from "@cookieyes/core";
import { deleteCookie } from "./cookies.js";
import { devTrackScript } from "./dev-queue.js";

/** Declared locally so the guard survives as a literal; see core's `deprecations.ts`. */
declare const process: { env: { NODE_ENV?: string } };

/** Options for {@link cloudflareZaraz}. */
export type CloudflareZarazConfig = {
  /**
   * The Zaraz purpose IDs (not their names) each category allows, for example
   * `{ analytics: ["AbCd"], advertisement: ["EfGh"] }`. A Zaraz purpose that is not
   * listed is always off.
   */
  purposes: Record<string, string[]>;
  /**
   * `"cloudflare"` (default) leaves loading Zaraz to Cloudflare. `"after-consent"`
   * adds Zaraz's script once a listed category is granted; turn off "Auto-inject
   * script" in Zaraz's settings for it.
   */
  loadMode?: "cloudflare" | "after-consent" | undefined;
  /** Zaraz's script for `loadMode: "after-consent"`. Default `"/cdn-cgi/zaraz/i.js"`. */
  scriptUrl?: string | undefined;
  /**
   * Send Google's consent signals through Zaraz on every change. Default `false`.
   * The signals follow the categories' Google mapping: advertising from
   * `advertisement`, analytics from `analytics`.
   */
  googleConsentMode?: boolean | undefined;
  /** The Google signals of your own categories, for example `{ marketing: ["ad_storage"] }`. */
  googleSignals?: Record<string, GoogleConsentSignal[]> | undefined;
  /** Cookies the tools of a category leave on your site, deleted when it is withdrawn. */
  cookies?: Record<string, string[]> | undefined;
  /**
   * Reload the page when a category is withdrawn. Default `false`. Tools that run in
   * the page, such as Custom HTML, keep running until the next page load.
   */
  reloadOnRevoke?: boolean | undefined;
  /**
   * Send Zaraz's page view (`zaraz.track("Pageview")`) right after the bridge has set
   * the purposes, so no tool gets it on an older choice kept in Zaraz's cookie.
   * Default `false`. Turn off "Automatic Pageview Tracking" in Zaraz's settings with
   * it, or the page view is sent twice.
   */
  sendPageview?: boolean | undefined;
  /**
   * When a category is granted, send the page views Zaraz held back for its tools
   * (`zaraz.consent.sendQueuedEvents()`). Default `false`. Cloudflare does not say
   * whether page views of earlier pages are included.
   */
  replayQueuedEvents?: boolean | undefined;
  /** Called once, after the bridge has first set Zaraz's purposes on this page. */
  onReady?: (() => void) | undefined;
  /**
   * Called when Zaraz refuses an update after three tries, or when another script
   * keeps changing Zaraz's consent.
   */
  onError?: ((error: Error) => void) | undefined;
};

/**
 * Cloudflare Zaraz consent bridge: keeps Zaraz's consent purposes in step with
 * the visitor's CookieYes choice, so CookieYes is the only consent pop-up.
 *
 * It returns one integration per category, so add it with a spread. Each runs for
 * every visitor (`load: "immediately"`), sets no cookie of its own, and adds no script
 * unless `loadMode: "after-consent"` is set. When Zaraz's consent API is ready, a listed
 * purpose is on only while its category is granted, and every other purpose is off;
 * every consent change updates them, with no reload. Zaraz has to have Consent
 * Management switched on, and every tool needs a purpose: Zaraz runs a tool without
 * one regardless of consent.
 *
 * @example
 * initCookieYes({ mode: "cookie-only", integrations: [...cloudflareZaraz({ purposes: { analytics: ["AbCd"] } })] });
 */
export function cloudflareZaraz(config: CloudflareZarazConfig): Integration[] {
  const listed = Object.values(config.purposes).flat();
  const twice = listed.filter((id, i) => listed.indexOf(id) !== i);
  if (twice.length) {
    console.error(
      `[cookieyes] cloudflareZaraz: purpose ${[...new Set(twice)].join(", ")} is listed under more ` +
        "than one category, so it is on only when all of them are granted. List each purpose once.",
    );
  }
  const google = config.googleConsentMode ? Object.keys(googleMapping(config.googleSignals)) : [];
  const categories = [...new Set([...Object.keys(config.purposes), ...google])];
  return categories.map(
    (category): Integration => ({
      id: `cloudflare-zaraz-${category}`,
      category,
      version: 1,
      load: "immediately",
      onRevoke: "silence",
      setup: (ctx) => {
        bridge.config = config;
        bridge.categories.set(category, ctx);
        if (ctx.granted()) bridge.granted.add(category);
        start();
        return {
          silence: () => withdraw(category, ctx),
          resume: () => {
            bridge.granted.add(category);
            schedule();
          },
        };
      },
    }),
  );
}

const ZARAZ_JS = "/cdn-cgi/zaraz/i.js";
const SCRIPT_ID = "cky-cloudflare-zaraz";
/** The Google signals Zaraz passes on to Google's tools. */
const ZARAZ_SIGNALS: GoogleConsentSignal[] = [
  "ad_storage",
  "ad_user_data",
  "ad_personalization",
  "analytics_storage",
];
const MAX_TRIES = 3;
const MAX_PUT_BACKS = 3;

type ZarazPurpose = {
  id?: string | undefined;
  /** Plain, or per language when the site translates its purposes. */
  name?: string | Record<string, string> | undefined;
};
type ZarazConsent = {
  APIReady?: boolean | undefined;
  purposes?: Record<string, ZarazPurpose> | undefined;
  modal?: boolean | undefined;
  set: (choices: Record<string, boolean>) => void;
  getAll: () => Record<string, boolean>;
  sendQueuedEvents?: (() => void) | undefined;
};
type WindowWithZaraz = Window &
  typeof globalThis & {
    zaraz?: {
      consent?: ZarazConsent | undefined;
      set?: (key: string, value: unknown) => void;
      track?: (name: string) => unknown;
    };
  };

/** One bridge per page: the categories' consent, shared by their integrations. */
const bridge = {
  config: undefined as CloudflareZarazConfig | undefined,
  categories: new Map<string, SetupCtx>(),
  /** Categories granted on this page, so only a real withdrawal reloads. */
  granted: new Set<string>(),
  started: false,
  scheduled: false,
  /** A retry is waiting; it applies the latest choice when it runs. */
  retrying: false,
  /** The last update Zaraz took, so the same update is not sent twice. */
  written: "",
  /** The purposes in that update. */
  choices: {} as Record<string, boolean>,
  /** Zaraz took the first update on this page. */
  ready: false,
  putBacks: 0,
  warned: new Set<string>(),
};

function start(): void {
  schedule();
  if (bridge.started || typeof document === "undefined") return;
  bridge.started = true;
  document.addEventListener("zarazConsentAPIReady", () => schedule());
  // Checked on a microtask: if Zaraz fires this inside our own write, the write has
  // finished by then, so it is not mistaken for an outside change.
  document.addEventListener("zarazConsentChoicesUpdated", () => queueMicrotask(putBack));
  warnIfMissing();
}

/** Several categories change together, so they share one update. */
function schedule(): void {
  if (bridge.scheduled) return;
  bridge.scheduled = true;
  queueMicrotask(() => {
    bridge.scheduled = false;
    sync();
  });
}

function sync(tries = 1): void {
  if (tries === 1 && bridge.retrying) return;
  bridge.retrying = false;
  const config = bridge.config;
  if (typeof window === "undefined" || !config) return;
  const granted = (category: string) => bridge.categories.get(category)?.granted() === true;
  if (config.loadMode === "after-consent" && Object.keys(config.purposes).some(granted))
    loadZaraz(config);

  const w = window as WindowWithZaraz;
  const consent = w.zaraz?.consent;
  if (!consent?.APIReady) return;
  // Cloudflare documents that each purpose has an ID and a name, not how the list is
  // keyed, so the ID is read from the purpose when it has one.
  const purposes = new Map(
    Object.entries(consent.purposes ?? {}).map(([key, p]) => [p.id ?? key, p]),
  );
  const known = [...purposes.keys()];
  const mapped: Record<string, boolean> = {};
  for (const [category, ids] of Object.entries(config.purposes)) {
    // A purpose listed under several categories needs all of them.
    for (const id of ids) mapped[id] = (mapped[id] ?? true) && granted(category);
  }
  // Every purpose Zaraz knows gets a value, so an unlisted one is switched off.
  const choices: Record<string, boolean> = {};
  for (const id of known) choices[id] = mapped[id] ?? false;
  const google = config.googleConsentMode ? googleConsent(granted) : undefined;
  const update = JSON.stringify([choices, google]);
  if (update === bridge.written) return;
  try {
    consent.set(choices);
    if (google) w.zaraz?.set?.("google_consent_update", google);
    bridge.written = update;
  } catch (error) {
    if (tries < MAX_TRIES) {
      bridge.retrying = true;
      setTimeout(() => sync(tries + 1), 250 * tries);
      return;
    }
    report(`Cloudflare Zaraz refused the consent update: ${String(error)}`);
    return;
  }
  const turnedOn = known.some((id) => choices[id] && !bridge.choices[id]);
  bridge.choices = choices;
  if (consent.modal) {
    // CookieYes is the visitor's one consent pop-up.
    consent.modal = false;
    warnOnce("modal", "Zaraz's own consent pop-up was set to show. Turn it off in Zaraz.");
  }
  checkMapping(config, purposes);
  if (turnedOn && config.replayQueuedEvents) consent.sendQueuedEvents?.();
  if (!bridge.ready) {
    bridge.ready = true;
    if (config.sendPageview) w.zaraz?.track?.("Pageview");
    config.onReady?.();
  }
}

/**
 * Zaraz's own pop-up or another script changed a purpose, so CookieYes's choice is
 * put back. At most three times a page: a script that keeps changing it would
 * otherwise never stop the two.
 */
function putBack(): void {
  const consent = (window as WindowWithZaraz).zaraz?.consent;
  if (!bridge.ready || !consent || bridge.putBacks > MAX_PUT_BACKS) return;
  const now = consent.getAll();
  if (Object.keys(bridge.choices).every((id) => now[id] === bridge.choices[id])) return;
  bridge.putBacks++;
  if (bridge.putBacks > MAX_PUT_BACKS) {
    report("Another script keeps changing Zaraz's consent, so the bridge stopped putting it back.");
    return;
  }
  bridge.written = "";
  schedule();
}

function report(message: string): void {
  const error = new Error(message);
  if (bridge.config?.onError) bridge.config.onError(error);
  else console.error(`[cookieyes] cloudflareZaraz: ${message}`);
}

/**
 * A category is not granted: withdrawn, never granted (the engine also calls this
 * at start, to keep tools quiet before the first choice), or torn down while
 * still granted.
 */
function withdraw(category: string, ctx: SetupCtx): void {
  if (ctx.granted()) {
    // Teardown: the category stops counting as granted, so its purposes go off.
    bridge.categories.delete(category);
    schedule();
    return;
  }
  for (const name of bridge.config?.cookies?.[category] ?? []) deleteCookie(name);
  const withdrawn = bridge.granted.delete(category);
  // Only a real withdrawal reloads: a reload at start would repeat on every page.
  if (withdrawn && bridge.config?.reloadOnRevoke) {
    sync();
    window.location.reload();
    return;
  }
  schedule();
}

/** The categories that set each Google signal: the default categories, then the site's own. */
function googleMapping(
  custom: Record<string, GoogleConsentSignal[]> | undefined,
): Record<string, GoogleConsentSignal[]> {
  const mapping: Record<string, GoogleConsentSignal[]> = {};
  for (const def of DEFAULT_CATEGORIES) if (def.gcm) mapping[def.id] = def.gcm;
  return { ...mapping, ...custom };
}

/** A signal is granted when any granted category maps to it, as in core's own Consent Mode. */
function googleConsent(granted: (category: string) => boolean): Record<string, string> {
  const mapping = googleMapping(bridge.config?.googleSignals);
  const signals: Record<string, string> = {};
  for (const signal of ZARAZ_SIGNALS) {
    const on = Object.entries(mapping).some(
      ([category, s]) => s.includes(signal) && granted(category),
    );
    signals[signal] = on ? "granted" : "denied";
  }
  return signals;
}

function loadZaraz(config: CloudflareZarazConfig): void {
  if (document.getElementById(SCRIPT_ID)) return;
  if ((window as WindowWithZaraz).zaraz) {
    warnOnce(
      "injected",
      'Zaraz is already on the page, so it started before consent. Turn off "Auto-inject script" in Zaraz.',
    );
    return;
  }
  const script = document.createElement("script");
  script.id = SCRIPT_ID;
  script.src = config.scriptUrl ?? ZARAZ_JS;
  script.referrerPolicy = "origin";
  devTrackScript(script);
  document.head.appendChild(script);
}

/** Dev-only: a mapping that cannot do what the site expects. */
function checkMapping(config: CloudflareZarazConfig, purposes: Map<string, ZarazPurpose>): void {
  if (process.env.NODE_ENV === "production") return;
  const known = [...purposes.keys()];
  const mapped = Object.values(config.purposes).flat();
  const list = known.map((id) => `${id} (${nameOf(purposes.get(id))})`).join(", ");
  for (const id of new Set(mapped)) {
    if (!known.includes(id)) {
      warnOnce(
        `unknown:${id}`,
        `"${id}" is not a Zaraz purpose ID, so it gets no grant. Zaraz's purposes: ${list}.`,
      );
    }
  }
  for (const id of known) {
    if (!mapped.includes(id)) {
      warnOnce(
        `unmapped:${id}`,
        `Zaraz purpose ${id} (${nameOf(purposes.get(id))}) is in no category, so its tools never run.`,
      );
    }
  }
}

function nameOf(purpose: ZarazPurpose | undefined): string {
  const name = purpose?.name;
  if (typeof name === "string") return name;
  return (name && Object.values(name)[0]) ?? "no name";
}

/** Dev-only: after a few seconds, say why Zaraz's consent API never arrived. */
function warnIfMissing(): void {
  if (process.env.NODE_ENV === "production") return;
  setTimeout(() => {
    const zaraz = (window as WindowWithZaraz).zaraz;
    if (!zaraz && bridge.config?.loadMode !== "after-consent") {
      warnOnce(
        "missing",
        "Zaraz is not on this page. Check that the site goes through Cloudflare with Zaraz on, or load it by hand.",
      );
    } else if (zaraz && !zaraz.consent?.APIReady) {
      warnOnce(
        "no-consent-api",
        "Zaraz's consent API is not ready. Switch on Consent Management in Zaraz's settings.",
      );
    }
  }, 5000);
}

function warnOnce(key: string, message: string): void {
  if (process.env.NODE_ENV !== "production" && !bridge.warned.has(key)) {
    bridge.warned.add(key);
    console.warn(`[cookieyes] cloudflareZaraz: ${message}`);
  }
}
