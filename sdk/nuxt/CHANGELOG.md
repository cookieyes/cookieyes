# @cookieyes/nuxt

## 0.2.3

### Patch Changes

- Updated dependencies [9824586]
- Updated dependencies [72b6302]
- Updated dependencies [c7afc72]
  - @cookieyes/scripts@0.8.0

## 0.2.2

### Patch Changes

- Updated dependencies [d80916b]
- Updated dependencies [d883f7d]
- Updated dependencies [4405b55]
- Updated dependencies [977ae94]
- Updated dependencies [40ae1a1]
  - @cookieyes/scripts@0.7.0

## 0.2.1

### Patch Changes

- Updated dependencies [a87abfa]
- Updated dependencies [e098796]
  - @cookieyes/scripts@0.6.0

## 0.2.0

### Minor Changes

- adf4c8e: `GatedFrame` now removes its embed as soon as the visitor withdraws the category, without a page reload.

  **What changes for you.** Before, an embed that had loaded stayed on the page until the next page load, even after the visitor withdrew consent. Now the placeholder comes back when the withdrawal is saved, and the iframe loads again from the start if the visitor accepts again. This matches `blockIframes()` in `@cookieyes/core`. Because the swap can now happen in the middle of a visit, give the placeholder the same size as the iframe, or the page jumps.

  **What stays in the browser.** Cookies and other data the embed already stored are not deleted. They belong to the embed's site, and your page cannot remove them.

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

- a881714: React, Next.js, Vue, Nuxt, Svelte and SvelteKit apps can now embed a YouTube video with one component that contacts YouTube only after the visitor allows it.

  **New: `<YouTubeEmbed>`.** Give it a `videoId` (a video or a Short) or a `playlistId`, and a `title`. It loads the player from the privacy-enhanced `youtube-nocookie.com` once the `advertisement` category is granted, and removes it again if the visitor withdraws. `category`, `params` and `domain` change those defaults. Nuxt registers the component automatically.

  ```tsx
  <YouTubeEmbed videoId="jNQXAC9IVRw" title="Me at the zoo" />
  ```

  **A placeholder that looks like a video.** Until consent, the box shows a play icon, a sentence naming YouTube and the category, a button that allows that category for the whole site, and a link to Google's privacy policy. Nothing is fetched from YouTube for it, not even a thumbnail. `poster` shows an image you host behind the text.

  **One 16:9 box.** The placeholder and the player share it, so nothing moves when they swap. It is full width; give it another size with a class of your own. The SDK writes no inline styles, so this works under a strict `style-src` policy.

  **New: `youTubeEmbedUrl()`** is also exported from each of these packages, for an iframe you mark for `blockIframes()`.

  The shared stylesheet gains the styles for this embed, which is why every package that ships it is listed: `styles.css` goes from 3.82 KB to 4.03 KB gzipped.

### Patch Changes

- Updated dependencies [1941208]
- Updated dependencies [ba0ecf5]
- Updated dependencies [adf4c8e]
- Updated dependencies [4079c61]
- Updated dependencies [19dbc91]
- Updated dependencies [a881714]
  - @cookieyes/core@0.15.0
  - @cookieyes/vue@0.2.0
  - @cookieyes/scripts@0.5.1

## 0.1.0

### Minor Changes

- 46c21a1: Nuxt 4 apps can now add the CookieYes consent banner with one module, with the banner in the server HTML and no flash for a returning visitor.

  **New: `@cookieyes/nuxt`.** Add it to `modules` (or run `npx nuxi module add @cookieyes/nuxt`), set your options under `cookieyes` in `nuxt.config.ts`, and put `<CookieYesRoot />` in `app.vue`. The options are the same as `initCookieYes` everywhere else; options that hold functions, such as integrations and callbacks, go under the same key in `app.config.ts`, because runtime config is JSON and drops functions. The components and composables of `@cookieyes/vue` are auto-imported, and `networkBlocker` rules work without a `registerNetworkBlocker()` call.

  **Server rendering.** On every request the module reads the consent cookie and the Vercel and Cloudflare geo headers, as `@cookieyes/nextjs` does, so a visitor who already chose gets no banner markup and a California visitor gets the CCPA banner from the first byte. It also inlines the critical CSS (publishing `CRITICAL_CSS_HASH` for a strict `style-src`), serves the full stylesheet from `/cookieyes/styles.css`, and with `googleConsentMode` adds Google Consent Mode's deny-by-default at the top of `<head>`, before any Google tag. `ssr: false`, `nuxt generate` and routes cached with `swr`, `isr`, `cache` or `prerender` rules work too: their HTML is shared between visitors, so it never carries one visitor's choice or region, and the browser decides.

### Patch Changes

- Updated dependencies [514d3b9]
  - @cookieyes/vue@0.1.0
