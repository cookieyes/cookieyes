# @cookieyes/astro

## 0.1.3

### Patch Changes

- Updated dependencies [9824586]
- Updated dependencies [72b6302]
- Updated dependencies [c7afc72]
  - @cookieyes/scripts@0.8.0

## 0.1.2

### Patch Changes

- Updated dependencies [d80916b]
- Updated dependencies [d883f7d]
- Updated dependencies [4405b55]
- Updated dependencies [977ae94]
- Updated dependencies [40ae1a1]
  - @cookieyes/scripts@0.7.0

## 0.1.1

### Patch Changes

- Updated dependencies [a87abfa]
- Updated dependencies [e098796]
  - @cookieyes/scripts@0.6.0

## 0.1.0

### Minor Changes

- 97a8b23: Astro 6 and 7 sites can now add the CookieYes consent banner with one integration, and a static page decides before first paint whether to show it, so a returning visitor never sees it flash.

  **New: `@cookieyes/astro`.** Run `npx astro add @cookieyes/astro` (or add `cookieyes()` to `integrations`) and put `<CookieYesRoot />` from `@cookieyes/astro/components` in your layout. The options are the same as `initCookieYes` everywhere else. Options that hold functions, such as integrations and callbacks, go in `src/cookieyes.client.ts`, which is found automatically; a function left in `astro.config.mjs` gets a warning in development. There is no CSS to import, and `networkBlocker` rules work without a `registerNetworkBlocker()` call. `CookieBanner`, `CookiePreferences`, `CookieOptOut`, `RecallButton`, `ReloadNotice`, `GatedScript` and `GatedFrame` are available for a custom set, with `class` and `classNames`. `@cookieyes/astro/client` has `getConsent`, `getConsentCategory`, `getConsentActions`, `onConsentChange`, `openPreferences`, `openOptOut` and `getCookieYes`, which wait for the runtime, so they work from an island that loads first, plus `registerStopHandler` and `blockIframes` as in the other adapters. `youTubeEmbedUrl` is exported from `@cookieyes/astro/components`.

  **Static and on-request pages.** On a prerendered page the banner is in the HTML, hidden, and a small inline script reads the consent cookie before first paint with core's own parser: a first-time visitor sees the banner at once, a returning visitor never does, and no request is made. On a page rendered on request the integration reads the consent cookie, the Vercel and Cloudflare geo headers and `Sec-GPC`, as `@cookieyes/nextjs` does, into a typed `Astro.locals.cookieyes`, so a visitor who already chose gets no banner markup and a California visitor gets the CCPA banner from the first byte. `getServerConsent(Astro)` and `getServerRegion(Astro)` are in `@cookieyes/astro/server`. With `<ClientRouter />` the banner, open dialogs and the recall button survive navigation, and gated scripts and frames on the new page follow current consent.

  **Styles and CSP.** The critical CSS is inlined after `<meta charset>` (`CRITICAL_CSS_HASH` has the same value as in the other adapters), the full stylesheet is served from `/cookieyes/styles.css`, and with `googleConsentMode` Google Consent Mode's deny-by-default goes at the top of `<head>`, before any Google tag. With Astro's `security.csp` on, the hashes of these inline tags are added to the policy for you; for a policy you set yourself, `astro build` prints them.

- 4079c61: React, Next.js, Vue, Nuxt, Svelte and SvelteKit apps can now embed a Google map with one component that contacts Google only after the visitor allows it. Astro sites get the address helper.

  **New: `<GoogleMapsEmbed>`.** Give it the address copied from Google Maps ("Share, Embed a map") as `src`, or describe the map with `map={{ mode: "place", q: "...", key }}` for the Maps Embed API, plus a `title`. It loads the map once the `functional` category is granted and removes it again if the visitor withdraws. `category` changes the default. Nuxt registers the component automatically.

  ```tsx
  <GoogleMapsEmbed
    src="https://www.google.com/maps/embed?pb=..."
    title="Map of our office"
  />
  ```

  **A placeholder that looks like the embed.** Until consent, the box shows a map pin, a sentence naming Google Maps and the category, a button that allows that category for the whole site, and a link to Google's privacy policy. Nothing is fetched from Google for it. `poster` shows an image you host behind the text.

  **One 4:3 box.** The placeholder and the map share it, so nothing moves when they swap. It is full width; give it another size with a class of your own. The SDK writes no inline styles, so this works under a strict `style-src` policy.

  **New: `googleMapsEmbedUrl()`** is also exported from `@cookieyes/react`, `@cookieyes/nextjs`, `@cookieyes/vue`, `@cookieyes/svelte` and `@cookieyes/sveltekit`, auto-imported in Nuxt, and exported from `@cookieyes/astro/components`, for a `<GatedFrame>` or an iframe you mark for `blockIframes()`.

  The shared stylesheet now holds the placeholder styles for every embed of this kind, which is why every package that ships it is listed: `styles.css` goes from 4.03 KB to 4.05 KB gzipped.

### Patch Changes

- b8ec883: `<GatedFrame />` on Astro now loads only `http:`, `https:` and `about:blank` URLs, so a `javascript:` URL passed to `src` can no longer run in your site's origin once the category is granted.

  **Fixed: unchecked iframe `src`.** The browser builds the iframe from attributes the server wrote into the page, and it used to assign `src` as it found it. It now resolves `src` against the page and refuses any other scheme: the placeholder stays, and a development build warns in the console. A relative `src` still works. React's `GatedFrame` refuses `javascript:` URLs the same way.

- Updated dependencies [1941208]
- Updated dependencies [ba0ecf5]
- Updated dependencies [4079c61]
- Updated dependencies [19dbc91]
- Updated dependencies [d288739]
- Updated dependencies [a881714]
  - @cookieyes/core@0.15.0
  - @cookieyes/ui@0.3.0
  - @cookieyes/vanilla@0.3.0
  - @cookieyes/scripts@0.5.1
