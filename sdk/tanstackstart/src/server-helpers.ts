import "@tanstack/react-start/server-only";
import type { ConsentSnapshot, ServerConsentOptions } from "@cookieyes/core";
import { getRequest } from "@tanstack/react-start/server";
import { _readRequestConsent, _trustedGeoHeaders } from "./server-consent.js";

/** Which request header (name and the value it carried) gave the region. */
export type ServerDrivingSignal = { header: string; value: string };

/** What `getServerRegion` reports: the same shape as `@cookieyes/nextjs/server`'s. */
export type ServerRegionInfo = {
  /** Region read from the request's geo headers, for example "US-CA", if any. */
  region: string | undefined;
  /** The header that supplied `region`, or undefined when no known geo header was present. */
  drivingSignal: ServerDrivingSignal | undefined;
  /** Whether the request sent the `Sec-GPC: 1` signal. */
  gpc: boolean;
  /** The DevTools region override from the `__cyd_region` cookie. Always undefined outside dev. */
  forcedRegion: string | undefined;
};

const GEO_HEADERS: ReadonlyArray<{ country: string; region?: string }> = [
  { country: "x-vercel-ip-country", region: "x-vercel-ip-country-region" },
  { country: "cf-ipcountry" },
];

/**
 * The visitor's stored decision, or null when they have not chosen, read from the request Start
 * is handling, as `@cookieyes/nextjs`'s `getServerConsent()` returns it. Call it from any server
 * context: a server function, a server route handler, request or function middleware, or the
 * server half of a loader or `beforeLoad`. This module is server-only: Start's import protection
 * fails the build if browser code keeps a call to it.
 *
 * @example
 * const track = createServerFn().handler(async () => {
 *   const consent = await getServerConsent({ regulation: "GDPR" });
 *   if (consent?.categories.analytics) await sendAnalytics();
 * });
 */
export async function getServerConsent(
  options: ServerConsentOptions = {},
): Promise<ConsentSnapshot | null> {
  return _readRequestConsent(getRequest().headers, { mode: "cookie-only", ...options })
    .initialConsent;
}

/**
 * The visitor's region from the Vercel or Cloudflare geo headers of the request Start is
 * handling, with the header that gave it, as `@cookieyes/nextjs`'s `getServerRegion()` reports
 * it. Server-only, like `getServerConsent`. A header value that is not a 1 to 3 character letter
 * or digit code is ignored, since off Vercel or Cloudflare a visitor can set these headers.
 *
 * @example const { region } = await getServerRegion();
 */
export async function getServerRegion(): Promise<ServerRegionInfo> {
  const headers = getRequest().headers;
  const { region, forcedRegion } = _readRequestConsent(headers, { mode: "cookie-only" });
  // The same cleaned headers the region came from, so `region` and `drivingSignal` always agree.
  const geo = _trustedGeoHeaders(headers);
  let drivingSignal: ServerDrivingSignal | undefined;
  for (const { country, region: regionHeader } of GEO_HEADERS) {
    const countryCode = geo.get(country);
    if (!countryCode) continue;
    const regionCode = regionHeader ? geo.get(regionHeader) : null;
    drivingSignal = regionCode
      ? { header: regionHeader as string, value: regionCode }
      : { header: country, value: countryCode };
    break;
  }
  return { region, drivingSignal, gpc: headers.get("sec-gpc") === "1", forcedRegion };
}
