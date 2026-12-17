import {
  type CookieYesConfig,
  readServerConsent,
  regionFromHeaders,
  resolveRegion,
} from "@cookieyes/core";
import type { CookieYesRequestState } from "./request-state.js";

export type { CookieYesRequestState } from "./request-state.js";

/** A region code as the geo headers and the DevTools panel write it: "DE", "US-CA". */
const REGION_CODE = /^[A-Za-z]{2}(?:-[A-Za-z0-9]{1,3})?$/;

/** A plausible country or subdivision code in one geo header: 1 to 3 letters or digits. */
const GEO_CODE = /^[A-Za-z0-9]{1,3}$/;

/** The geo headers core's `regionFromHeaders` reads, in the order it tries them. */
const GEO_HEADER_NAMES = [
  "x-vercel-ip-country",
  "x-vercel-ip-country-region",
  "cf-ipcountry",
] as const;

/**
 * @internal The request's geo headers with every malformed value dropped. Off Vercel or Cloudflare
 * a visitor can send these headers, so only a 1 to 3 character letter or digit code is kept. Both
 * the request state and `getServerRegion` read the region from this one view, so they agree.
 */
export function _trustedGeoHeaders(headers: Headers): Headers {
  const clean = new Headers();
  for (const name of GEO_HEADER_NAMES) {
    const value = headers.get(name);
    if (value && GEO_CODE.test(value)) clean.set(name, value);
  }
  return clean;
}

function readForcedRegion(cookieHeader: string): string | undefined {
  const match = /(?:^|;\s*)__cyd_region=([^;]*)/.exec(cookieHeader);
  if (!match?.[1]) return undefined;
  let value: string;
  try {
    value = decodeURIComponent(match[1]);
  } catch {
    // A malformed cookie value is ignored rather than failing the request.
    return undefined;
  }
  return REGION_CODE.test(value) ? value : undefined;
}

/**
 * @internal Reads a request's headers the way `@cookieyes/sveltekit` does: the consent cookie, the
 * Vercel and Cloudflare geo headers (malformed values dropped) through core's `regionFromHeaders`,
 * and on the dev server the DevTools region cookie. The stored decision is read under the
 * regulation the provider will resolve for this visitor, so the server snapshot and the client's
 * first render agree.
 */
export function _readRequestConsent(
  headers: Headers,
  config: CookieYesConfig,
): CookieYesRequestState {
  const cookieHeader = headers.get("cookie") ?? "";
  const region = regionFromHeaders(_trustedGeoHeaders(headers));

  let forcedRegion: string | undefined;
  // Gated on Vite's compile-time `import.meta.env.DEV`, not `process.env.NODE_ENV`: the server
  // build can keep that expression as a runtime read, so a deployment started without NODE_ENV
  // would honour a visitor-set cookie. Vite replaces this flag in this package too, because the
  // Start plugin bundles it (`ssr.noExternal`); anywhere else `env` is absent and the cookie is
  // ignored.
  if (import.meta.env?.DEV) forcedRegion = readForcedRegion(cookieHeader);

  // A manual regulation (or its deprecated `overrides.regulation` alias) wins outright, as in the
  // provider; skipping resolveRegion then also avoids repeating its "both set" warning on every
  // request.
  const regulation =
    config.regulation ??
    config.overrides?.regulation ??
    (config.region
      ? resolveRegion({ ...config.region, detect: () => region }, undefined, forcedRegion)
          .regulation
      : undefined);
  const initialConsent = readServerConsent(cookieHeader, {
    regulation,
    categories: config.categories,
  });
  return { read: true, initialConsent, region, forcedRegion };
}
