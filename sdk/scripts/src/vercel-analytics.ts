import type { Integration, SetupCtx } from "@cookieyes/core";

/** Declared locally so the guard survives as a literal; see core's `deprecations.ts`. */
declare const process: { env: { NODE_ENV?: string } };

/** Options for {@link vercelAnalytics}. */
export type VercelAnalyticsConfig = {
  /** Consent category that gates it. Default `"analytics"`. */
  category?: string | undefined;
};

/**
 * Vercel Web Analytics, consent-gated. You keep loading it with Vercel's own
 * `@vercel/analytics`; this integration only tells {@link vercelBeforeSend}
 * whether the visitor has granted the category.
 *
 * Render Vercel's `<Analytics />` (or call its `inject()`) only once the category
 * is granted, and pass {@link vercelBeforeSend} as its `beforeSend`. Vercel's
 * script cannot be unloaded, so after a withdrawal `vercelBeforeSend` is what
 * stops it: every later page view and event is dropped, without a reload.
 *
 * Vercel's script runs once per page, so there is no `id` option.
 *
 * @example
 * initCookieYes({ mode: "cookie-only", integrations: [vercelAnalytics()] });
 */
export function vercelAnalytics(config: VercelAnalyticsConfig = {}): Integration {
  added = true;
  return {
    id: "vercel-analytics",
    category: config.category ?? "analytics",
    version: 1,
    load: "afterConsent",
    onRevoke: "silence",
    setup: (ctx) => {
      live = ctx;
      return {
        // A runner stopped by a restart can be torn down after the new one has
        // set up, so it clears only what its own setup put there.
        silence: () => {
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
 * Pass as Vercel's `beforeSend`. Returns the event unchanged while the visitor
 * has granted the category of {@link vercelAnalytics}, and `null` otherwise, so
 * Vercel drops it. To change events as well, call it first:
 * `(event) => vercelBeforeSend(event) && redact(event)`.
 *
 * @example
 * <Analytics beforeSend={vercelBeforeSend} />
 */
export function vercelBeforeSend<E>(event: E): E | null {
  // Read at send time: setup runs a microtask after the grant, and consent may
  // already be gone by then.
  if (live?.granted()) return event;
  if (process.env.NODE_ENV !== "production" && !added && !warned) {
    warned = true;
    console.warn(
      "[cookieyes] Vercel Analytics event dropped: add vercelAnalytics() to your integrations, " +
        "or vercelBeforeSend drops every event.",
    );
  }
  return null;
}

/** The running integration's setup context, while its category is granted. */
let live: SetupCtx | undefined;
/** Tells a missing `vercelAnalytics()` apart from a missing grant, for the warning. */
let added = false;
let warned = false;
