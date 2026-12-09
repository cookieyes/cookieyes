import type { Integration, SetupCtx } from "@cookieyes/core";

/** Declared locally so the guard survives as a literal; see core's `deprecations.ts`. */
declare const process: { env: { NODE_ENV?: string } };

/** Options for {@link vercelSpeedInsights}. */
export type VercelSpeedInsightsConfig = {
  /** Consent category that gates it. Default `"performance"`. */
  category?: string | undefined;
};

/**
 * Vercel Speed Insights, consent-gated. You keep loading it with Vercel's own
 * `@vercel/speed-insights`; this integration only tells
 * {@link speedInsightsBeforeSend} whether the visitor has granted the category.
 *
 * Render Vercel's `<SpeedInsights />` (or call its `injectSpeedInsights()`) only
 * once the category is granted, and pass {@link speedInsightsBeforeSend} as its
 * `beforeSend`. Vercel's script cannot be unloaded, so after a withdrawal
 * `speedInsightsBeforeSend` is what stops it: every later report is dropped until
 * the next full page load, even if the visitor accepts again.
 *
 * Vercel's script runs once per page, so there is no `id` option.
 *
 * @example
 * initCookieYes({ mode: "cookie-only", integrations: [vercelSpeedInsights()] });
 */
export function vercelSpeedInsights(config: VercelSpeedInsightsConfig = {}): Integration {
  added = true;
  return {
    id: "vercel-speed-insights",
    category: config.category ?? "performance",
    version: 1,
    load: "afterConsent",
    onRevoke: "silence",
    setup: (ctx) => {
      live = ctx;
      return {
        silence: () => {
          // The engine also silences when the SDK is restarted with consent still
          // granted; only a real withdrawal closes the gate for the page.
          if (!ctx.granted()) withdrawn = true;
          // A runner stopped by a restart can be torn down after the new one has
          // set up, so it clears only what its own setup put there.
          if (live === ctx) live = undefined;
        },
        resume: () => {
          live = ctx;
        },
      };
    },
  };
}

/**
 * Pass as the `beforeSend` of Vercel's Speed Insights. Returns the report
 * unchanged while the visitor has granted the category of
 * {@link vercelSpeedInsights}, and `null` otherwise, so Vercel drops it. After a
 * withdrawal it returns `null` until the next full page load. To change reports
 * as well, call it first: `(data) => speedInsightsBeforeSend(data) && redact(data)`.
 *
 * @example
 * <SpeedInsights beforeSend={speedInsightsBeforeSend} />
 */
export function speedInsightsBeforeSend<E>(data: E): E | null {
  // Read at send time: setup runs a microtask after the grant, and consent may
  // already be gone by then.
  if (!withdrawn && live?.granted()) return data;
  if (process.env.NODE_ENV !== "production" && !added && !warned) {
    warned = true;
    console.warn(
      "[cookieyes] Vercel Speed Insights report dropped: add vercelSpeedInsights() to your " +
        "integrations, or speedInsightsBeforeSend drops every report.",
    );
  }
  return null;
}

/** The running integration's setup context, while its category is granted. */
let live: SetupCtx | undefined;
/**
 * Set by a withdrawal and cleared only by a page load. Vercel's script keeps
 * what it measured while the gate was closed and sends it once the gate opens,
 * so reopening on the same page would report time without consent.
 */
let withdrawn = false;
/** Tells a missing `vercelSpeedInsights()` apart from a missing grant, for the warning. */
let added = false;
let warned = false;
