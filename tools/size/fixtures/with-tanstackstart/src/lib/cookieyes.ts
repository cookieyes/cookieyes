/*
 * @cookieyes/tanstackstart as its README's quick start sets it up: this config module, the root
 * route's loader, <CookieYesStyles /> in the head, <CookieYesRoot /> around the outlet and the
 * stylesheet route. The rest is the empty TanStack Start app every TanStack Start fixture shares,
 * so the figure is the integration's cost over an empty TanStack Start app.
 */

import type { CookieYesConfig } from "@cookieyes/tanstackstart";

export const config: CookieYesConfig = { mode: "cookie-only", regulation: "GDPR" };
