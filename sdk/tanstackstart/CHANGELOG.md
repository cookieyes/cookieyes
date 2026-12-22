# @cookieyes/tanstackstart

## 0.1.1

### Patch Changes

- Updated dependencies [9824586]
- Updated dependencies [72b6302]
- Updated dependencies [c7afc72]
  - @cookieyes/scripts@0.8.0

## 0.1.0

### Minor Changes

- 9865a3d: TanStack Start apps can now add the CookieYes consent banner with `@cookieyes/tanstackstart`, with the banner in the server HTML and no flash for a returning visitor.

  **New: `@cookieyes/tanstackstart`.** In `src/routes/__root.tsx`, add `loader: () => loadConsent(config)` to the root route, render `<CookieYesStyles />` after `<HeadContent />`, and wrap the outlet in `<CookieYesRoot config={config} state={consent}>`. The options are the same as `initCookieYes` everywhere else, and the components and hooks of `@cookieyes/react` are exported from this package too. A styles route of one re-export of `@cookieyes/tanstackstart/styles-route` serves the full stylesheet; there is no CSS to import and no Vite plugin.

  **Server rendering.** During server rendering the loader reads the consent cookie and the Vercel and Cloudflare geo headers, as `@cookieyes/nextjs` does, so a visitor who already chose gets no banner markup and a California visitor gets the CCPA banner from the first byte. Client navigations make no extra request, and prerendered pages and the SPA shell never carry one visitor's choice or region. `<GoogleConsentMode />` adds Google Consent Mode's deny-by-default in the head, and a nonce set through the router is put on every inline tag.

  **Server helpers.** `getServerConsent()` and `getServerRegion()` from `@cookieyes/tanstackstart/server` read the current request from a loader, `beforeLoad`, a server function, a server route or middleware. The entry is server-only, so importing it into browser code fails the build. Requires TanStack Start and TanStack Router 1.169 or later and React 18 or 19.

### Patch Changes

- Updated dependencies [d80916b]
- Updated dependencies [d883f7d]
- Updated dependencies [4405b55]
- Updated dependencies [977ae94]
- Updated dependencies [40ae1a1]
  - @cookieyes/scripts@0.7.0
