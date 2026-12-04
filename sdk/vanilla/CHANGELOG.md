# @cookieyes/vanilla

## 0.3.0

### Patch Changes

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

- d288739: Adapters built on `@cookieyes/vanilla` can now choose which components the widget draws and add their own classes to its markup, which `@cookieyes/astro` uses for its per-component setup and `classNames`.

  **Internal: `_mountWidget(config, { surfaces, decorate })`.** It is not part of the public API and may change without notice. `start()` behaves exactly as before.

- a881714: React, Next.js, Vue, Nuxt, Svelte and SvelteKit apps can now embed a YouTube video with one component that contacts YouTube only after the visitor allows it.

  **New: `<YouTubeEmbed>`.** Give it a `videoId` (a video or a Short) or a `playlistId`, and a `title`. It loads the player from the privacy-enhanced `youtube-nocookie.com` once the `advertisement` category is granted, and removes it again if the visitor withdraws. `category`, `params` and `domain` change those defaults. Nuxt registers the component automatically.

  ```tsx
  <YouTubeEmbed videoId="jNQXAC9IVRw" title="Me at the zoo" />
  ```

  **A placeholder that looks like a video.** Until consent, the box shows a play icon, a sentence naming YouTube and the category, a button that allows that category for the whole site, and a link to Google's privacy policy. Nothing is fetched from YouTube for it, not even a thumbnail. `poster` shows an image you host behind the text.

  **One 16:9 box.** The placeholder and the player share it, so nothing moves when they swap. It is full width; give it another size with a class of your own. The SDK writes no inline styles, so this works under a strict `style-src` policy.

  **New: `youTubeEmbedUrl()`** is also exported from each of these packages, for an iframe you mark for `blockIframes()`.

  The shared stylesheet gains the styles for this embed, which is why every package that ships it is listed: `styles.css` goes from 3.82 KB to 4.03 KB gzipped.

- Updated dependencies [1941208]
- Updated dependencies [ba0ecf5]
- Updated dependencies [4079c61]
- Updated dependencies [19dbc91]
- Updated dependencies [a881714]
  - @cookieyes/core@0.15.0
  - @cookieyes/ui@0.3.0

## 0.2.0

### Minor Changes

- 106f75a: The SDK is now licensed under the Apache License 2.0. You can still use, change, bundle and sell it in open or closed source products, as before.

  **What changes for you.** Keep the `LICENSE` file with any copy you redistribute, and mark the files you change. Apache 2.0 also gives you an explicit patent licence from every contributor, and it does not grant use of the CookieYes name or logo.

  **Earlier versions stay MIT.** Every version published before this one remains under the MIT licence.

### Patch Changes

- Updated dependencies [106f75a]
  - @cookieyes/core@0.14.0
  - @cookieyes/ui@0.2.0

## 0.1.1

### Patch Changes

- 43cca63: The npm page of each package now opens with the CookieYes banner image, badges and section links, like the other CookieYes packages. No code changed.
- Updated dependencies [43cca63]
  - @cookieyes/ui@0.1.1

## 0.1.0

### Minor Changes

- 9f35cc9: New: `@cookieyes/vanilla`, the CookieYes banner for any web page with no framework, or a framework without an adapter yet.

  **`start(config)`** puts the banner, the preferences and opt-out dialogs, the reload notice and the recall button on the page, each when its state calls for it. It takes the same configuration as `initCookieYes`, so a configuration copies across from React unchanged, and returns the consent runtime from `@cookieyes/core`. `openPreferences()` and `openOptOut()` open the dialogs from links of your own, and `destroy()` removes every element and listener `start` added. `renderShell(config)` returns the banner as HTML, for showing it before any script runs, and `start` takes it over without a flash; given a request's `cookieHeader`, it returns nothing for a visitor who has already decided.

  **The same banner as React.** It draws `@cookieyes/ui`'s markup, so parts, `--cy-*` variables, theme settings and translations are identical, and it passes the same conformance suite as `@cookieyes/react`, in jsdom and in a real browser. Translations are always inserted as text, never as HTML.

  **This is the open-source SDK, not the CookieYes platform script.** It is configured in code, needs no account and never talks to CookieYes servers.

  **`@cookieyes/ui` and `@cookieyes/vanilla` are released together** at the same version. `ui` no longer exports its icon functions, which nothing outside it used, and `warnOnStyleCspViolations` now returns a function that removes its listener.

  Measured with `pnpm size` against an empty Next.js app: 13.14 KB gzipped for the banner and recall button. The two dialogs, 5.34 KB more, load the first time a visitor opens one.

### Patch Changes

- Updated dependencies [0708d84]
- Updated dependencies [2aee204]
- Updated dependencies [0965b85]
- Updated dependencies [5e27cb2]
- Updated dependencies [9f35cc9]
  - @cookieyes/core@0.13.0
  - @cookieyes/ui@0.1.0
