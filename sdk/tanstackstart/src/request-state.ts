import type { ConsentSnapshot, CookieYesConfig } from "@cookieyes/core";

/**
 * What the server learned about one request. Plain data: it travels from the root route's loader
 * to the browser in Start's dehydrated loader data, so it holds no functions or class instances.
 */
export type CookieYesRequestState = {
  /**
   * False for a render with no visitor behind it, such as a prerendered page, an SPA shell or a
   * client-only (`ssr: false`) render, so nothing personal enters that HTML.
   */
  read: boolean;
  /** The visitor's stored decision, or null when they have not chosen. */
  initialConsent: ConsentSnapshot | null;
  /** Region from the Vercel or Cloudflare geo headers, for example "US-CA". */
  region: string | undefined;
  /** The DevTools region override from the `__cyd_region` cookie. Always undefined in production. */
  forcedRegion: string | undefined;
};

/** @internal The state before, or without, a request: a prerendered or client-only render. */
export function _emptyRequestState(): CookieYesRequestState {
  return { read: false, initialConsent: null, region: undefined, forcedRegion: undefined };
}

/**
 * @internal Whether a CCPA regulation can apply to some visitor, so the opt-out dialog that the
 * banner's Do Not Sell button opens has to be rendered.
 */
export function _canBeCcpa(config: CookieYesConfig): boolean {
  return (
    (config.regulation ?? config.overrides?.regulation) === "CCPA" ||
    config.region?.strictest === "CCPA" ||
    Object.values(config.region?.map ?? {}).includes("CCPA")
  );
}

/**
 * @internal The config for the browser's consent runtime. When the server read the request, its
 * region replaces any configured detector: the runtime picks its regulation once, at start, and
 * that regulation decides what loads and what the cookie records. It must be the one the banner
 * shows. Without this, a visitor shown the GDPR banner could run under a CCPA runtime that grants
 * everything before they choose.
 */
export function _withRequestRegion(
  config: CookieYesConfig,
  request: CookieYesRequestState,
): CookieYesConfig {
  if (!config.region || !request.read) return config;
  const region = request.region;
  return { ...config, region: { ...config.region, detect: () => region } };
}
