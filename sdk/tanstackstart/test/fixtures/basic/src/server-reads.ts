import { getServerConsent, getServerRegion } from "@cookieyes/tanstackstart/server";
import { createServerFn, createServerOnlyFn } from "@tanstack/react-start";

/** What each server context read from the same request, rendered on the page for the tests. */
export type Reads = {
  hasActed: boolean | null;
  analytics: boolean | null;
};

// Loaders and `beforeLoad` are isomorphic: every call to the server-only entry sits inside a Start
// wrapper, so the browser bundle keeps no reference to it and never imports it.
/** The parts of a decision the tests check, or nulls for a visitor who has not chosen. */
export const readInRouteHook = createServerOnlyFn(async (): Promise<Reads> => {
  const consent = await getServerConsent({ regulation: "GDPR" });
  return {
    hasActed: consent?.hasActed ?? null,
    analytics: consent ? consent.categories.analytics === true : null,
  };
});

export const readInServerFn = createServerFn().handler(() => readInRouteHook());

export const readRegion = createServerFn().handler(() => getServerRegion());

let analyticsCalls = 0;

/** Stands in for a call to an analytics provider. */
function sendAnalytics(): void {
  analyticsCalls += 1;
}

/** The docs example: skip the analytics call unless the visitor allowed analytics. */
export const trackPageView = createServerFn().handler(async () => {
  const consent = await getServerConsent({ regulation: "GDPR" });
  const before = analyticsCalls;
  if (consent?.categories.analytics) sendAnalytics();
  return { sent: analyticsCalls > before };
});
