import type { CookieYesConfig } from "@cookieyes/core";
import { createIsomorphicFn, getRouterInstance } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { _emptyRequestState, type CookieYesRequestState } from "./request-state.js";
import { _readRequestConsent } from "./server-consent.js";

// The Start compiler keeps only the half for the environment it builds: the server bundle never
// carries the client branch, and the client bundle never imports the request module. It finds
// `createIsomorphicFn` by its import, so this module ships unminified (see `rollup.config.mjs`).
const readState = createIsomorphicFn()
  .server(async (config: CookieYesConfig) => {
    // A page rendered once at build time (prerendered, or the SPA shell) is served to every
    // visitor, so it must hold nobody's decision or region.
    const router = await getRouterInstance();
    if (router.isShell() || router.options.isPrerendering) return _emptyRequestState();
    return _readRequestConsent(getRequest().headers, config);
  })
  .client(() => _emptyRequestState());

/**
 * The root route's loader. During server rendering it reads the consent cookie and geo headers of
 * the current request; Start sends the result to the browser with the page, so the first client
 * render matches the server's. When the loader runs again in the browser, on a client navigation,
 * it returns an unread state without a network request, and `CookieYesRoot` keeps the state it
 * was first rendered with.
 *
 * @example
 * export const Route = createRootRoute({ loader: () => loadConsent(config) });
 */
export async function loadConsent(
  config: CookieYesConfig,
): Promise<{ consent: CookieYesRequestState }> {
  return { consent: await readState(config) };
}
