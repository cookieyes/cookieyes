import type { Integration, SetupCtx, SilenceControl } from "@cookieyes/core";
import { deleteCookie } from "./cookies.js";
import { devTrackScript } from "./dev-queue.js";

/** Declared locally so the guard survives as a literal; see core's `deprecations.ts`. */
declare const process: { env: { NODE_ENV?: string } };

/** Options for {@link crisp}. */
export type CrispConfig = {
  /** Your website id: the `CRISP_WEBSITE_ID` value in the chatbox code from Crisp's settings. */
  websiteId: string;
  /**
   * `"after-consent"` (default) loads Crisp as soon as the category is granted.
   * `"on-open"` waits for the first {@link crispOpen} call, so a visitor who never
   * opens the chat sends nothing to Crisp; a returning visitor with a Crisp session
   * gets it straight away.
   */
  loadMode?: "after-consent" | "on-open" | undefined;
  /** Chatbox language, for example `"fr"`. Default: the visitor's browser language. */
  locale?: string | undefined;
  /** Domain for Crisp's session cookie, for example `"example.com"`. Default: the widest parent domain. */
  cookieDomain?: string | undefined;
  /** Lifetime of Crisp's session cookie, in seconds. Default: Crisp's own, six months. */
  cookieExpire?: number | undefined;
  /** Merge the visitor's conversations across devices when they log in. Default `false`. */
  sessionMerge?: boolean | undefined;
  /** Crisp's safe mode: its errors stay out of the console. Default `false`. */
  safeMode?: boolean | undefined;
  /** Keep the chatbox from being minimised. Default `false`. */
  lockMaximized?: boolean | undefined;
  /** Always open the chatbox full screen. Default `false`. */
  lockFullView?: boolean | undefined;
  /** Never open the chatbox full screen. Default `false`. */
  disableFullView?: boolean | undefined;
  /**
   * Reload the page when consent is withdrawn. Default `false`. Crisp cannot be
   * unloaded: without a reload its connection stays open and reports page changes
   * until the next page load.
   */
  reloadOnRevoke?: boolean | undefined;
  /** Where to load Crisp from. Default Crisp's own `l.js`. */
  scriptUrl?: string | undefined;
  /** Consent category that gates it. Default `"functional"`. */
  category?: string | undefined;
};

/**
 * Who the visitor is, for {@link crispIdentify}. Every value is personal data:
 * only pass what the visitor gave you on this site, such as a logged-in user's
 * details.
 */
export type CrispUser = {
  email?: string | undefined;
  /** HMAC-SHA256 of the email, signed on your server with the key from Crisp's identity verification. */
  emailSignature?: string | undefined;
  nickname?: string | undefined;
  phone?: string | undefined;
  /**
   * A secret, random token that keeps one conversation across devices, as
   * `CRISP_TOKEN_ID`. Never an email address, a hash of one or a plain user id.
   */
  tokenId?: string | undefined;
  /** Custom data shown to your agents. */
  data?: Record<string, string | number | boolean> | undefined;
  segments?: string[] | undefined;
};

/**
 * Crisp chat widget (`$crisp`), consent-gated.
 *
 * Nothing loads until the category is granted (`load: "afterConsent"`): no
 * script, no `$crisp`, no cookie. With `loadMode: "on-open"` nothing loads even
 * then until {@link crispOpen} is called.
 *
 * Crisp has no way to unload its widget. On withdrawal (`onRevoke: "silence"`) we
 * close and hide the chat, swap `window.$crisp` for an empty queue so no call
 * reaches Crisp, and delete Crisp's cookies and storage on this site. Crisp's
 * connection stays open until the next page load and reports page changes;
 * `reloadOnRevoke: true` reloads at once. A withdrawal while Crisp is still
 * starting is applied again when Crisp is ready. A re-grant on the same page
 * shows the same chat again; it never loads a second copy.
 *
 * Open the chat with {@link crispOpen}, and pass who the visitor is with
 * {@link crispIdentify}: they do nothing without consent.
 *
 * @example
 * initCookieYes({ mode: "cookie-only", integrations: [crisp({ websiteId: "…" })] });
 */
export function crisp(config: CrispConfig): Integration {
  const websiteId = config.websiteId.trim();
  return {
    id: "crisp",
    category: config.category ?? "functional",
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
        if (!websiteId) {
          console.error("[cookieyes] crisp: websiteId is empty, so Crisp will not load.");
          // Nothing loaded, so a withdrawal has nothing to clean up or reload.
          resolve({ silence: () => {}, resume: () => {} });
          return;
        }
        const start = () => inject(websiteId, config);
        const existing = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null;
        if (!existing && config.loadMode === "on-open" && !hasSession()) {
          // Nothing to wait for: crispOpen() loads Crisp on the first click.
          consented = true;
          loadOnOpen = start;
          resolve(control);
          return;
        }
        // A runner stopped just before silences the same widget once its own
        // setup settles. Settle after that, then undo it if this runner is granted.
        let settled = false;
        const settle = () =>
          setTimeout(() => {
            settled = true;
            if (ctx.granted()) resume();
            resolve(control);
          }, 0);
        if (existing?.dataset.ckyLoaded === "true") {
          // A restart, or a re-grant after a runner restart: Crisp still runs on
          // this page, so never load a second copy.
          settle();
          return;
        }
        consented = true;
        const script = existing ?? start();
        ctx.onConsentChange(() => {
          if (settled) return;
          if (ctx.granted()) resume();
          else {
            // At once: Crisp's loader reads the token as soon as it runs.
            consented = false;
            stop();
          }
        });
        // Setup runs a moment after the grant, so consent may already be gone.
        if (!ctx.granted()) consented = false;
        script.addEventListener("load", settle, { once: true });
        script.addEventListener(
          "error",
          () => {
            // Crisp is not on the page, so crispOpen() must say so until a retry.
            consented = false;
            reject(new Error("Crisp (l.js) failed to load"));
          },
          { once: true },
        );
      }),
  };
}

/**
 * Open the chat. Returns `true` when the visitor has granted Crisp's category, and
 * the chat opens, at once or as soon as Crisp has loaded. Returns `false` without
 * consent and loads nothing: show your own contact link, or open the preferences
 * dialog so the visitor can allow the chat.
 */
export function crispOpen(): boolean {
  if (typeof window === "undefined" || !consented) {
    warnDropped();
    return false;
  }
  if (!(window as WindowWithCrisp).$crisp) loadOnOpen?.();
  const crisp = (window as WindowWithCrisp).$crisp;
  crisp?.push(["do", "chat:show"]);
  crisp?.push(["do", "chat:open"]);
  return true;
}

/** Close the chat window. Does nothing without consent. */
export function crispClose(): void {
  live()?.push(["do", "chat:close"]);
}

/** Show the chat button. Does nothing without consent. */
export function crispShow(): void {
  const crisp = live();
  if (!crisp) warnDropped();
  crisp?.push(["do", "chat:show"]);
}

/** Hide the chat button and window. Does nothing without consent. */
export function crispHide(): void {
  live()?.push(["do", "chat:hide"]);
}

/**
 * Tell Crisp who the visitor is, for example after a login:
 * `crispIdentify({ email, nickname, tokenId })`. Before consent the latest values
 * are kept in memory only, and passed to Crisp once it is ready. Call
 * {@link crispReset} on logout. These values are personal data: see {@link CrispUser}.
 */
export function crispIdentify(user: CrispUser): void {
  identity = { ...identity, ...user };
  if (user.tokenId?.includes("@")) warnToken();
  const crisp = live();
  if (!crisp) return;
  // Crisp reads the token only when a session starts.
  if (user.tokenId !== undefined) (window as WindowWithCrisp).CRISP_TOKEN_ID = user.tokenId;
  if (!ready) return; // passed on by sendHeld()
  apply(crisp, user);
  if (user.tokenId !== undefined) crisp.push(["do", "session:reset"]);
}

/**
 * Forget the visitor, on every logout: clears the token and the details kept in
 * memory, and starts a new Crisp session, so the next person on this device does
 * not see the conversation.
 */
export function crispReset(): void {
  identity = undefined;
  held = [];
  if (typeof window === "undefined") return;
  delete (window as WindowWithCrisp).CRISP_TOKEN_ID;
  if (ready) live()?.push(["do", "session:reset"]);
}

/**
 * Add an event to the visitor's Crisp timeline, for example
 * `crispEvent("Upgraded", { plan: "pro" })`. Does nothing before the visitor
 * accepts or after a withdrawal; the event is dropped, not sent later. While Crisp
 * is starting, the event waits until it is ready.
 */
export function crispEvent(
  name: string,
  data: Record<string, string | number | boolean> = {},
  color?: string,
): void {
  const crisp = live();
  if (!crisp) {
    warnDropped();
    return;
  }
  const command = ["set", "session:event", [[color ? [name, data, color] : [name, data]]]];
  if (ready) crisp.push(command);
  else held.push(command);
}

const SCRIPT_ID = "cky-crisp";
const LOADER_JS = "https://client.crisp.chat/l.js";

type DollarCrisp = unknown[] & { push: (command: unknown[]) => unknown };
type WindowWithCrisp = Window &
  typeof globalThis & {
    $crisp?: DollarCrisp | undefined;
    CRISP_WEBSITE_ID?: string | undefined;
    CRISP_TOKEN_ID?: string | undefined;
    CRISP_RUNTIME_CONFIG?: Record<string, unknown> | undefined;
    CRISP_COOKIE_DOMAIN?: string | undefined;
    CRISP_COOKIE_EXPIRE?: number | undefined;
    CRISP_READY_TRIGGER?: (() => void) | undefined;
  };

/** Crisp's chatbox code, with the settings it reads on load, and our own tag so the load can be awaited. */
function inject(websiteId: string, config: CrispConfig): HTMLScriptElement {
  const w = window as WindowWithCrisp;
  if (w.$crisp || document.querySelector('script[src*="crisp.chat/l.js"]')) warnDuplicate();
  if (!w.$crisp) ownQueue = w.$crisp = [] as unknown as DollarCrisp;
  const crisp = w.$crisp;
  w.CRISP_WEBSITE_ID = websiteId;
  const runtime: Record<string, unknown> = {};
  if (config.locale) runtime.locale = config.locale;
  if (config.sessionMerge) runtime.session_merge = true;
  if (config.lockMaximized) runtime.lock_maximized = true;
  if (config.lockFullView) runtime.lock_full_view = true;
  if (config.disableFullView) runtime.disable_full_view = true;
  if (Object.keys(runtime).length)
    w.CRISP_RUNTIME_CONFIG = { ...w.CRISP_RUNTIME_CONFIG, ...runtime };
  // Crisp's documentation asks for these on every page, or a page without them resets them.
  if (config.cookieDomain) w.CRISP_COOKIE_DOMAIN = config.cookieDomain;
  if (config.cookieExpire) w.CRISP_COOKIE_EXPIRE = config.cookieExpire;
  // Safe mode must come before any other call.
  if (config.safeMode) crisp.push(["safe", true]);
  if (identity?.tokenId !== undefined) w.CRISP_TOKEN_ID = identity.tokenId;
  // Crisp's documented ready callback. The script's own load comes about two
  // seconds before Crisp writes its session cookie, so a withdrawal in between
  // is applied again here (checked in December 2026, see
  // contributing/design/vendor-runtime-behaviour.md).
  const siteTrigger = w.CRISP_READY_TRIGGER;
  w.CRISP_READY_TRIGGER = function (this: unknown) {
    ready = true;
    if (consented) sendHeld();
    else stop();
    siteTrigger?.call(this);
  };

  const script = document.createElement("script");
  script.id = SCRIPT_ID;
  script.async = true;
  script.src = config.scriptUrl ?? LOADER_JS;
  script.addEventListener(
    "load",
    () => {
      script.dataset.ckyLoaded = "true";
    },
    { once: true },
  );
  script.addEventListener(
    "error",
    () => {
      // Undo this attempt so a retry starts from a clean page. A `$crisp` the site already had stays.
      script.remove();
      if (w.$crisp === ownQueue) delete w.$crisp;
    },
    { once: true },
  );
  devTrackScript(script);
  document.head.appendChild(script);
  return script;
}

/** Crisp's calls for the visitor's details, in its own command names. */
function apply(crisp: DollarCrisp, user: CrispUser): void {
  if (user.email !== undefined) {
    crisp.push([
      "set",
      "user:email",
      user.emailSignature ? [user.email, user.emailSignature] : [user.email],
    ]);
  }
  if (user.nickname !== undefined) crisp.push(["set", "user:nickname", [user.nickname]]);
  if (user.phone !== undefined) crisp.push(["set", "user:phone", [user.phone]]);
  if (user.data) crisp.push(["set", "session:data", [Object.entries(user.data)]]);
  if (user.segments) crisp.push(["set", "session:segments", [user.segments]]);
}

/**
 * Crisp is ready and the visitor still consents: pass on their details and the
 * events made while Crisp was starting. Crisp sends whatever is queued when it
 * starts, so holding them until now keeps a withdrawal during start-up from
 * sending any of them.
 */
function sendHeld(): void {
  const crisp = (window as WindowWithCrisp).$crisp;
  if (!crisp) return;
  if (identity) apply(crisp, identity);
  for (const command of held) crisp.push(command);
  held = [];
}

/** A Crisp session cookie from an earlier visit. */
function hasSession(): boolean {
  return document.cookie
    .split("; ")
    .some(
      (c) => c.startsWith("crisp-client%2Fsession%2F") || c.startsWith("crisp-client/session/"),
    );
}

/**
 * Hide the chat, swap `$crisp` for an empty queue so no call reaches Crisp, and
 * delete what Crisp stored on this site. Crisp keeps the real `$crisp`'s commands
 * queued until it is ready, so the swap waits until then.
 */
function stop(): void {
  const w = window as WindowWithCrisp;
  const crisp = paused ?? w.$crisp;
  crisp?.push(["do", "chat:close"]);
  crisp?.push(["do", "chat:hide"]);
  hidden = true;
  held = [];
  // Crisp reads the token when its session starts, which may still be ahead.
  if (!ready) delete w.CRISP_TOKEN_ID;
  if (ready && w.$crisp && !paused) {
    paused = w.$crisp;
    w.$crisp = Object.assign([], { push: () => 0 }) as unknown as DollarCrisp;
  }
  clearStored();
  // Crisp can still write a cookie after this, such as its socket cookie when the
  // chat window was opening at the time, so it is deleted again before the next
  // page (checked in December 2026).
  if (!watching) {
    watching = true;
    window.addEventListener("visibilitychange", clearWhileWithdrawn);
    window.addEventListener("pagehide", clearWhileWithdrawn);
  }
}

/** Delete what Crisp stored on this site. */
function clearStored(): void {
  for (const name of document.cookie.split("; ").map((c) => c.split("=")[0] ?? "")) {
    if (name.startsWith("crisp-client")) deleteCookie(name);
  }
  try {
    for (const store of [localStorage, sessionStorage]) {
      for (const key of Object.keys(store))
        if (key.startsWith("crisp-client")) store.removeItem(key);
    }
  } catch {
    // Storage can throw (private mode / disabled): non-fatal.
  }
}

function clearWhileWithdrawn(): void {
  if (!consented) clearStored();
}

/** Withdrawal, and also teardown while still granted. */
function silence(ctx: SetupCtx, reloadOnRevoke: boolean): void {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  consented = false;
  // A restart with consent still granted keeps the chat for the next runner.
  if (ctx.granted()) return;
  stop();
  if (reloadOnRevoke) window.location.reload();
}

/** Re-grant: the real `$crisp` back on the page, and the chat shown again if a withdrawal hid it. */
function resume(): void {
  if (typeof window === "undefined") return;
  consented = true;
  const w = window as WindowWithCrisp;
  if (paused) {
    w.$crisp = paused;
    paused = undefined;
  }
  if (!ready && identity?.tokenId !== undefined) w.CRISP_TOKEN_ID = identity.tokenId;
  // The site may have hidden the chat itself, for its own button.
  if (hidden) w.$crisp?.push(["do", "chat:show"]);
  hidden = false;
}

/** Granted and not withdrawn since; the helpers send only then. */
let consented = false;
/** Set by Crisp's ready callback. */
let ready = false;
/** The real `$crisp` while the empty queue is on the page. */
let paused: DollarCrisp | undefined;
/** The queue {@link inject} created, so a failed load removes only ours. */
let ownQueue: DollarCrisp | undefined;
/** In `loadMode: "on-open"`, loads Crisp on the first {@link crispOpen} call. */
let loadOnOpen: (() => HTMLScriptElement) | undefined;
/** The latest details from {@link crispIdentify}, kept in memory until Crisp is ready. */
let identity: CrispUser | undefined;
/** Events made while Crisp was starting; see {@link sendHeld}. */
let held: unknown[][] = [];
/** A withdrawal hid the chat, so a re-grant shows it again. */
let hidden = false;
/** Set once the clean-up listeners are on the page. */
let watching = false;

/** The queue or the loaded `$crisp`, unless consent is missing or withdrawn. */
function live(): DollarCrisp | undefined {
  if (typeof window === "undefined" || !consented) return undefined;
  return (window as WindowWithCrisp).$crisp;
}

let warnedDropped = false;
/** Dev-only, once per page: a helper call went nowhere. */
function warnDropped(): void {
  if (process.env.NODE_ENV !== "production" && !warnedDropped) {
    warnedDropped = true;
    console.warn(
      "[cookieyes] Crisp call dropped: the visitor has not granted its category, or has " +
        "withdrawn it. Calls outside consent are not queued; crispIdentify() details are " +
        "kept in memory until Crisp is ready.",
    );
  }
}

let warnedDuplicate = false;
/** Dev-only, once per page: Crisp's own chatbox code is on the page too. */
function warnDuplicate(): void {
  if (process.env.NODE_ENV !== "production" && !warnedDuplicate) {
    warnedDuplicate = true;
    console.warn(
      "[cookieyes] crisp: Crisp's own chatbox code, or a package that loads it, is already on " +
        "the page, so Crisp loads without consent. Remove it and keep only the integration.",
    );
  }
}

let warnedToken = false;
/** Dev-only, once per page: Crisp lists an email address as an unsafe token. */
function warnToken(): void {
  if (process.env.NODE_ENV !== "production" && !warnedToken) {
    warnedToken = true;
    console.warn(
      "[cookieyes] crispIdentify: tokenId looks like an email address. Crisp needs a secret, " +
        "random token: anyone who knows an email could read that conversation.",
    );
  }
}
