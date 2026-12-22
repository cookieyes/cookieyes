# @cookieyes/nextjs

## 0.10.3

### Patch Changes

- Updated dependencies [9824586]
- Updated dependencies [72b6302]
- Updated dependencies [c7afc72]
  - @cookieyes/scripts@0.8.0

## 0.10.2

### Patch Changes

- Updated dependencies [d80916b]
- Updated dependencies [d883f7d]
- Updated dependencies [4405b55]
- Updated dependencies [977ae94]
- Updated dependencies [40ae1a1]
  - @cookieyes/scripts@0.7.0

## 0.10.1

### Patch Changes

- Updated dependencies [a87abfa]
- Updated dependencies [e098796]
  - @cookieyes/scripts@0.6.0

## 0.10.0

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
  - @cookieyes/react@0.16.0
  - @cookieyes/scripts@0.5.1

## 0.9.0

### Minor Changes

- 106f75a: The SDK is now licensed under the Apache License 2.0. You can still use, change, bundle and sell it in open or closed source products, as before.

  **What changes for you.** Keep the `LICENSE` file with any copy you redistribute, and mark the files you change. Apache 2.0 also gives you an explicit patent licence from every contributor, and it does not grant use of the CookieYes name or logo.

  **Earlier versions stay MIT.** Every version published before this one remains under the MIT licence.

### Patch Changes

- bb46020: The READMEs no longer say the "Powered by CookieYes" link may not be removed. The licence sets no such condition, and there is no free or paid tier in the SDK. The link still shows by default.

  Documentation only; no behaviour change.

- Updated dependencies [bb46020]
- Updated dependencies [106f75a]
  - @cookieyes/react@0.15.0
  - @cookieyes/core@0.14.0
  - @cookieyes/scripts@0.5.0

## 0.8.7

### Patch Changes

- Updated dependencies [5aa1f9a]
- Updated dependencies [4c587b8]
- Updated dependencies [4fba396]
- Updated dependencies [3748ed4]
  - @cookieyes/scripts@0.4.0

## 0.8.6

### Patch Changes

- @cookieyes/react@0.14.1

## 0.8.5

### Patch Changes

- Updated dependencies [0708d84]
- Updated dependencies [2aee204]
- Updated dependencies [0965b85]
- Updated dependencies [5e27cb2]
  - @cookieyes/core@0.13.0
  - @cookieyes/react@0.14.0
  - @cookieyes/scripts@0.3.1

## 0.8.4

### Patch Changes

- Updated dependencies [5a09e7a]
- Updated dependencies [4d1deaa]
  - @cookieyes/scripts@0.3.0

## 0.8.3

### Patch Changes

- Updated dependencies [1e7e84a]
  - @cookieyes/core@0.12.0
  - @cookieyes/react@0.13.3
  - @cookieyes/scripts@0.2.9

## 0.8.2

### Patch Changes

- Updated dependencies [6378e32]
  - @cookieyes/core@0.11.2
  - @cookieyes/react@0.13.2
  - @cookieyes/scripts@0.2.8

## 0.8.1

### Patch Changes

- ab99460: TypeScript projects that load the SDK with `require` now get type declarations that match the CommonJS build.

  **What was wrong.** Every package shipped one `.d.ts` file for both `import` and `require`. The packages are `"type": "module"`, so TypeScript read that file as ESM even when it resolved the CommonJS build. Under `"moduleResolution": "node16"` or `"nodenext"` in a CommonJS project, that meant type errors or types that described the wrong module format.

  **What changed.** Each entry point now also ships a `.d.cts` declaration file, and every `exports` entry names its own `types` for `import` and for `require`. Projects using `import`, or a bundler, resolve exactly the same files as before. The JavaScript is unchanged.

  Measured with `pnpm size`: client JavaScript is unchanged.

- eba2cd3: The packages are smaller to install, and debugging into them works as before.

  **What changed.** Every sourcemap used to carry its own copy of the original source, once for the ESM build and again for the CommonJS build. The source now ships once, as the package's `src/` folder (tests excluded), and the sourcemaps point at it. Stack traces and debuggers show the same files and lines as before. Nothing resolves `src/` through `exports`, so imports are unchanged.

  Measured with `pnpm size`, together with the CommonJS type declarations in this release: client JavaScript is unchanged. The packed tarball of `@cookieyes/core` is now 140.52 KB (483.49 KB unpacked), `@cookieyes/react` 147.37 KB (501.13 KB) and `@cookieyes/nextjs` 32.28 KB (155.17 KB). A full install of `@cookieyes/nextjs` with its dependencies is 370.69 KB.

- Updated dependencies [ab99460]
- Updated dependencies [eba2cd3]
  - @cookieyes/core@0.11.1
  - @cookieyes/react@0.13.1
  - @cookieyes/scripts@0.2.7

## 0.8.0

### Minor Changes

- 085d370: The SDK now reports what it is doing in development, so the new `@cookieyes/devtools` panel can show it. Production builds are unchanged.

  **What is reported.** Consent saves, integration status changes, requests the network blocker stops, Google Consent Mode updates, the region decision, and every script or iframe the SDK manages (`registerScript`, `GatedScript`, `GatedFrame` and the `@cookieyes/scripts` integrations). The reports go onto a global array that the panel reads, the same way a page reads `window.dataLayer`. Every report is guarded by `process.env.NODE_ENV`, so a production build removes it.

  **New: force a region in development.** `resolveRegion()` takes an optional third argument, a region code to use instead of detection, and `RegionDecision.source` can now be `"forced"`. Without the argument it behaves exactly as before. `CookieYesProvider` accepts a `forcedRegion` prop, and `@cookieyes/nextjs/server` adds `getServerRegion()`. It returns the region from the request's geo headers, the header that supplied it, the GPC signal and any devtools override, so a server-rendered banner follows a forced region. Production builds ignore overrides.

### Patch Changes

- Updated dependencies [085d370]
- Updated dependencies [8d7036c]
  - @cookieyes/core@0.11.0
  - @cookieyes/react@0.13.0
  - @cookieyes/scripts@0.2.6

## 0.7.0

### Minor Changes

- 60ed1c0: Block YouTube videos, maps and other iframes until consent, on any site.

  Put the iframe's address in `data-cy-src` instead of `src`, and its category in `data-cy-category`, then start the blocker once:

  ```ts
  import { blockIframes } from "@cookieyes/core/iframes";

  blockIframes(consentManager, consentStore);
  ```

  The browser loads nothing from `data-cy-src`, so the provider receives no request before consent. Each iframe loads once its category is granted and is emptied again if consent is withdrawn. Iframes added later are handled too.

  While blocked, an iframe shows a placeholder at its own size: who hosts the content, the category it needs, a button that allows that category, and the provider's privacy policy. YouTube and Vimeo are recognised; `data-cy-provider` and `data-cy-privacy-url` name any other provider. The placeholder text ships in all five languages as `embedPlaceholder`.

  In a React or Next.js app, `blockIframes` is exported from `@cookieyes/react` and `@cookieyes/nextjs` for HTML the app does not render itself, such as CMS or Markdown content: `blockIframes(cy.manager, cy)` with `cy` from `getCookieYes()`. `blockIframes` is a separate entry, so apps that do not use it download nothing extra.

  `GatedFrame` now names the category by its label, translated, instead of its id, and a development build warns when its `category` is not configured.

### Patch Changes

- Updated dependencies [60ed1c0]
  - @cookieyes/core@0.10.0
  - @cookieyes/react@0.12.0
  - @cookieyes/scripts@0.2.5

## 0.6.3

### Patch Changes

- 8459865: The READMEs now link to the documentation site, [developers.cookieyes.com](https://developers.cookieyes.com). Their "Docs", "Configuration" and "Which API should I use?" links pointed at Markdown files on GitHub that had moved, so they no longer opened anything; they now open the matching page on the site, for the package's own framework. No code change.
- Updated dependencies [a193f0a]
- Updated dependencies [7b2e5d6]
- Updated dependencies [8459865]
  - @cookieyes/core@0.9.0
  - @cookieyes/react@0.11.0
  - @cookieyes/scripts@0.2.4

## 0.6.2

### Patch Changes

- Updated dependencies [2b49a75]
  - @cookieyes/core@0.8.0
  - @cookieyes/react@0.10.0
  - @cookieyes/scripts@0.2.3

## 0.6.1

### Patch Changes

- Updated dependencies [ab8b82e]
  - @cookieyes/core@0.7.0
  - @cookieyes/react@0.9.0
  - @cookieyes/scripts@0.2.2

## 0.6.0

### Minor Changes

- 1a28d56: Fix the stylesheet import for pnpm users: `@cookieyes/nextjs` now exports its own `styles.css` and `critical.css`.

  **The bug.** Every piece of our documentation told a Next.js consumer to write:

  ```ts
  import "@cookieyes/react/styles.css";
  ```

  That resolves under npm and Yarn Classic, which hoist `@cookieyes/react` to the app's `node_modules` root. **Under pnpm it does not.** pnpm's strict layout puts `@cookieyes/react` in the virtual store — reachable from `@cookieyes/nextjs`, not from the app — so an app that installed only `@cookieyes/nextjs` got `MODULE_NOT_FOUND`, and the fix was not obvious from the error. This is the same resolution rule that already forced `registerNetworkBlocker` to be re-exported from `@cookieyes/react`, applied to a stylesheet.

  Verified with clean installs of the same tarballs: `@cookieyes/react` present at the app root under npm, absent under pnpm.

  **The fix.** `@cookieyes/nextjs` now exports `./styles.css` and `./critical.css`:

  ```ts
  import "@cookieyes/nextjs/styles.css";
  ```

  Each is a one-line `@import` of the real sheet in `@cookieyes/react`, generated by `scripts/emit-css-proxies.mjs`. The specifier is resolved from inside `node_modules/@cookieyes/nextjs`, where the sibling is always reachable, so it works under every package manager — and there is still exactly one copy of the CSS on disk and one source of truth for its contents. Confirmed end to end: a pnpm app depending only on `@cookieyes/nextjs` now builds and serves the full 17 KB sheet.

  **`@cookieyes/react/styles.css` still works** and is unchanged. React consumers should keep using it; Next.js consumers should switch, and must switch if they use pnpm.

  **Both packages now declare `sideEffects: ["**/\*.css"]`instead of`false`.** A package that ships CSS cannot claim to be entirely side-effect-free: a bundler is entitled to drop a side-effect-only import from such a package, which would unstyle the banner with no error and no build failure. Every JS module in both packages is still pure, so tree-shaking is unaffected — `pnpm size` reports the same figures either way.

  The CLI's Next.js scaffold, the README, the quick-start, the installation page and the styling pages now all emit the `nextjs` path. Three doc statements were outright wrong for pnpm users and are corrected — installation.mdx previously said the path "is `@cookieyes/react/styles.css` even in a Next.js app that installed `@cookieyes/nextjs`".

- 6b774d1: Put the banner's CSS in the first response: `<CookieYesStyles />` and a `styles-route` handler.

  **The problem it removes.** The banner is server-rendered, so it is in the very first HTML — but the browser cannot paint it until the stylesheet arrives, and the stylesheet is a _second_ round trip discovered only after the HTML has been parsed. On a slow connection that round trip costs more than the whole SDK. Measured on the Lighthouse Mobile profile (150 ms RTT, 4× CPU), cold cache: an empty Next.js page paints at 192 ms; the same page with the SDK and its stylesheet as a `<link>` paints at **468 ms**, of which ~276 ms is waiting for a 4 KB file.

  **The fix.** `@cookieyes/nextjs/server` now exports `<CookieYesStyles />`. Render it once in your root layout's `<head>` and it emits:

  1. an inline `<style>` holding `critical.css` — only the rules the banner needs to paint — so the first response is enough to paint the banner styled, and
  2. a `<link>` to the full stylesheet with `media="print"`, which the browser fetches at low priority **without blocking render**. Once the SDK mounts, the client runtime switches it to `media="all"`.

  `@cookieyes/nextjs/styles-route` exports a Route Handler `GET` that serves the full stylesheet, so nothing has to be copied into `public/` and there is no build step:

  ```tsx
  // app/layout.tsx
  import { CookieYesStyles } from "@cookieyes/nextjs/server";
  <head>
    <CookieYesStyles />
  </head>;
  ```

  ```ts
  // app/cookieyes/styles.css/route.ts
  export { GET } from "@cookieyes/nextjs/styles-route";
  ```

  Then remove `import "@cookieyes/nextjs/styles.css"` — leaving it puts the sheet back on the critical path.

  **Measured** (same profile, same machine, 20 iterations): first paint **468 → 224 ms**, banner styled **451 → 183 ms** — within 32 ms of the empty page, and within 32 ms of a competitor that ships no stylesheet at all. Neutral on fast desktop, where there is no round trip to save. Bundle bytes are unchanged; this moves _when_ the browser may paint, not how much it downloads.

  **Opt-in, and the default is untouched.** Nothing changes unless you render the component. The one inline element it adds is static, so a strict `style-src` admits it with a single hash rather than `'unsafe-inline'`: the value is exported as `CRITICAL_CSS_HASH` (`'sha256-…'`), published with every release that changes the stylesheet, and pins exactly that byte sequence and nothing else. If you use nonces instead, pass `<CookieYesStyles nonce={nonce} />`. There is deliberately **no inline `<script>`** — the `print → all` switch runs from the SDK bundle your policy already admits — so `script-src` needs nothing. Without a CSP there is nothing to configure.

  **How the bytes get in.** The CSS is injected at build time by a sentinel-replacement plugin, the same way `CORE_VERSION` is, from `@cookieyes/react`'s _built_ output — the minified bytes a consumer actually ships. A Server Component cannot import a `.css` file (Turbopack rejects it as a non-ECMAScript asset), and a filesystem read fails under pnpm's layout and on Edge runtimes; a build-time string works everywhere. Tests assert the inlined string is byte-identical to `@cookieyes/react/critical.css` and that the exported hash is the hash of those bytes — one stray byte would break every consumer's policy silently.

  **In `@cookieyes/react`:** `mountRuntime` now calls `_activateDeferredStylesheets()`, which flips any `link[data-cy-full]` from `media="print"` to `all`. SSR-safe, idempotent, and a no-op on pages that never rendered the component. Costs ~60 bytes gzip on the UI layers; core is untouched. Budgets pass.

### Patch Changes

- Updated dependencies [2037745]
- Updated dependencies [1a28d56]
- Updated dependencies [6b774d1]
  - @cookieyes/react@0.8.0

## 0.5.4

### Patch Changes

- dcf3a75: Re-export `registerNetworkBlocker` from `@cookieyes/react` and `@cookieyes/nextjs`, so the `networkBlocker` config key on those packages is actually usable from those packages.

  Moving the network blocker to `@cookieyes/core/network-blocker` left a hole: the docs told React and Next.js users to import registration from `@cookieyes/core`, and for most of them that import does not resolve. Under pnpm's strict layout a consumer who installed only `@cookieyes/react` has no `@cookieyes/core` in their `node_modules` root, so the documented instruction fails with `MODULE_NOT_FOUND` — while `networkBlocker` is advertised on the React package's own config type.

  It went unnoticed because `apps/web` carries `@cookieyes/core` as a devDependency, so the documentation examples typechecked in an environment no consumer has.

  Import `registerNetworkBlocker` from whichever package you installed. Only the registration function is re-exported; `installNetworkBlocker`/`uninstallNetworkBlocker` stay at the core subpath, so the config key remains the only declarative path on the adapters. Measured with `pnpm size`: no change to either layer — the blocker still reaches a bundle only if the export is used.

- Updated dependencies [5de25ea]
- Updated dependencies [794b194]
- Updated dependencies [b3605d0]
- Updated dependencies [5de25ea]
- Updated dependencies [dcf3a75]
- Updated dependencies [3f6d819]
  - @cookieyes/core@0.6.0
  - @cookieyes/react@0.7.0
  - @cookieyes/scripts@0.2.1

## 0.5.3

### Patch Changes

- Updated dependencies [99375f0]
- Updated dependencies [a709132]
- Updated dependencies [1ae4233]
  - @cookieyes/react@0.6.1

## 0.5.2

### Patch Changes

- ae888a9: Give every documentation link a working destination.

  Three deprecation warnings previously gave a reader nowhere useful to go: the `mode: "offline"` rename and the `builtInIntegrations` warning carried no link at all, and the builder deprecation pointed at a raw Markdown file in the GitHub repository. All three now link to the [migration guide](https://github.com/cookieyes/cookieyes/blob/main/apps/web/content/docs/migration.mdx).

  The package READMEs linked to a repository copy of the "Which API should I use?" decision tree that had drifted out of date — it still told Next.js users to read server-side consent with `parseCookie()` from `@cookieyes/core`, when the correct API is `getServerConsent()` from `@cookieyes/nextjs/server`. Every README now links to the maintained copy, and the older repository copy is a pointer rather than a second source of truth.

  Links point at the documentation sources in this repository. They will move to the documentation site once it is published.

  Documentation links only; no behaviour or API changes.

- Updated dependencies [e2baba4]
- Updated dependencies [e2baba4]
- Updated dependencies [ae888a9]
- Updated dependencies [e2baba4]
- Updated dependencies [e2baba4]
- Updated dependencies [e2baba4]
- Updated dependencies [af924c0]
- Updated dependencies [e2baba4]
- Updated dependencies [e2baba4]
- Updated dependencies [e2baba4]
- Updated dependencies [e2baba4]
- Updated dependencies [e2baba4]
- Updated dependencies [e2baba4]
- Updated dependencies [a9282dd]
- Updated dependencies [e2baba4]
- Updated dependencies [e2baba4]
  - @cookieyes/react@0.6.0
  - @cookieyes/core@0.5.0
  - @cookieyes/scripts@0.2.0

## 0.5.1

### Patch Changes

- Repoint at `@cookieyes/scripts@0.1.1`. 0.5.0 depended on `@cookieyes/scripts@0.1.0`,
  which was published with an unresolvable `workspace:*` dependency — so
  `npm install @cookieyes/nextjs@0.5.0` failed with `EUNSUPPORTEDPROTOCOL`. No code
  change in this package.

## 0.5.0

### Minor Changes

- f4e54aa: Add optional region-based regulation (geo-detection).

  - New `region` config: `detect` (return the visitor's region synchronously), `map` (region → regulation, you own it), `honorGpc` (default true), and `strictest` (default `GDPR`).
  - Resolution rules: which banner shows is geo only — a detected region maps to your regulation; unknown/failed detection falls back to the strictest (a required banner is never skipped); a manual `regulation` always wins (with a dev warning).
  - GPC: the browser's "do not sell" signal never changes which banner shows. On a CCPA banner it starts the visitor opted out — non-required categories denied, so gated scripts/iframes don't run — until they explicitly choose otherwise. Applied client-side; set `honorGpc: false` to ignore it.
  - New `<CookieYesProvider region={…}>` (React/Next.js): supplies the regulation per request through context, so a Server Component tree renders the correct banner on the server for each visitor (no post-hydration correction). Optional and additive — without it, the hooks read the runtime as before. Pass the same `region` config you give `initCookieYes`.
  - New `useRegion()` hook (React) and `consentStore.getRegion()` (core) expose the decision: `region`, `regulation`, `source` (`"manual" | "detected" | "strictest"`), `confidence`. `useRegion()`/`useRegulation()` read the provider when present. `useRegulation()` is unchanged in shape.
  - `region.debug: true` logs the resolved decision to the console at setup — a quick check without writing component code.
  - Self-hosted: the detected `region` is included on the consent-log payload.
  - New `regionFromHeaders(headers, { header? })` reads the visitor's region from request headers on the server (defaults to the Vercel/Cloudflare headers, or a custom one) — feed it to `region.detect`. Works with Next.js `headers()` or any framework.

  Fully optional and off by default — omit `region` and nothing changes.

- 73bd445: Add consent-gated third-party integrations.

  - New **`@cookieyes/scripts`** package with ready-made presets — Segment, Meta Pixel, and Google (GA4, Ads, and Tag Manager via Consent Mode) — plus a `customScript` helper for any other tag. Pass them to the `integrations` config: `initCookieYes({ integrations: [segment({ writeKey })] })`. Google products share one `gtag.js`/dataLayer, so `ga4()` + `googleAds()` compose without loading the library twice.
  - For Google, **`@cookieyes/nextjs/server`** exports `<GoogleConsentMode />` — the deny-by-default snippet for the page `<head>` (also available as `googleConsentModeSnippet()` / `bootstrapGoogleConsentMode()` for non-Next apps), so a returning visitor's saved choice applies from first paint.
  - New generic integration engine in core. Each integration declares two things: `load` (`"immediately"` | `"afterConsent"`) and `onRevoke` (`"keep"` | `"remove"` | `"silence"`). The runtime loads it once its category is granted (or immediately for Google Consent Mode), and removes or silences it on withdrawal — reconciling on every consent change.
  - **Breaking rename.** The old `integrations` field — built-in vendor stop-handlers such as `{ vendor: "meta" }` — is **renamed to `builtInIntegrations`**, because the `integrations` name now takes the new presets. **Existing `integrations: [{ vendor: … }]` code will no longer work** as written — move those entries to `builtInIntegrations`. That field keeps working but is deprecated (logs a warning) and will be removed in a future release. If an old `{ vendor }` entry is left in `integrations`, the SDK skips it with a targeted warning pointing to `builtInIntegrations`, rather than failing silently.
  - The SDK warns if the same vendor is configured in both `integrations` and `builtInIntegrations`, which would load it twice (e.g. a double-counted Meta pixel).

- b436f2c: Returning visitors no longer see the banner flash before it disappears

  The server had no way to know whether a visitor had already chosen, so it sent banner markup to
  everyone and the client removed it after hydration. A returning visitor watched the banner appear
  and then vanish, which reads as a bug rather than as a remembered choice.

  Three additions let the server know:

  **`readServerConsent(cookieHeader, options?)`** — new in `@cookieyes/core`. Reads a stored decision
  from a request's `Cookie` header with no `document` and no browser APIs, so it works in any SSR
  framework:

  ```ts
  const initialConsent = readServerConsent(
    request.headers.get("cookie") ?? "",
    config,
  );
  ```

  **`<CookieYesProvider initialConsent={…}>`** — new prop in `@cookieyes/react`. Given a decision, the
  banner is never rendered: absent from the HTML rather than present-then-removed, so there is nothing
  to flash.

  **`getServerConsent(options?)`** — new in `@cookieyes/nextjs`, from the `@cookieyes/nextjs/server`
  subpath. Reads `cookies()` for you in the App Router:

  ```tsx
  import { CookieYesProvider } from "@cookieyes/nextjs";
  import { getServerConsent } from "@cookieyes/nextjs/server";

  export default async function RootLayout({ children }) {
    const initialConsent = await getServerConsent({ regulation: "GDPR" });
    return (
      <CookieYesProvider regulation="GDPR" initialConsent={initialConsent}>
        {children}
      </CookieYesProvider>
    );
  }
  ```

  It lives on a separate subpath because it imports `next/headers` and must stay server-only — the
  main `@cookieyes/nextjs` entry is `"use client"`.

  `readServerConsent` returns `null` — meaning "show the banner" — for a first-time visitor, a cookie
  recording no choice yet, a corrupt cookie, or one written against a different category taxonomy. That
  last rule mirrors the client's exactly, including the exception that honours a legacy cookie with no
  taxonomy stamp on the built-in five categories, so an upgrade never re-prompts existing visitors. If
  the two ever disagreed, the banner would flash again.

  `initialConsent` is a provider prop rather than an `initCookieYes` option deliberately: the consent
  runtime is a module-level singleton shared across concurrent server requests, so per-visitor state
  stored there would leak between visitors. React context is per-request.

  Purely additive — omitting `initialConsent` leaves rendering byte-for-byte as it was.

### Patch Changes

- Updated dependencies [80658c4]
- Updated dependencies [80658c4]
- Updated dependencies [95c56c9]
- Updated dependencies [e25dc2f]
- Updated dependencies [53e5d9d]
- Updated dependencies [f4e54aa]
- Updated dependencies [53e5d9d]
- Updated dependencies [73bd445]
- Updated dependencies [b436f2c]
  - @cookieyes/react@0.5.0
  - @cookieyes/core@0.4.0
  - @cookieyes/scripts@0.1.0

## 0.4.0

### Minor Changes

- 0989acc: Add a consent event API for reacting to consent changes.

  - Core: `consentStore.on("save" | "change", listener, { category? })` returning an unsubscribe function.
  - React / Next.js: the `useOnConsentChange(type, listener, options?)` hook (cleans up on unmount, no-op during SSR).

  `change` fires only when a category actually differs; `save` fires on every save. Listeners fire once immediately with the current state (`isInitial: true`), and one throwing listener never blocks the others. Existing `subscribe`/`subscribeToConsentChanges`/`onConsentUpdate` continue to work unchanged.

- 1a7ee5d: Translations for custom UIs, with live language switching.

  - `useTranslations()` now re-renders when the language changes (previously fixed at setup).
  - New `useLanguage()` hook: read the active language, its reading direction (`ltr`/`rtl`), the loaded languages, and switch language live with `setLanguage(tag)` — no page reload.
  - Framework-less: `consentStore` now carries `translations`, `getLanguageInfo()`, `setLanguage()`, `getCategoryText()`, and `categories` (the resolved taxonomy in effect), and `subscribe` fires on a language switch — so a vanilla custom UI can switch language and follow whatever taxonomy is configured.
  - Languages in `i18n.messages` can be **partial**; any missing text falls back to English.
  - Custom categories are translatable through the same `i18n.messages`, keyed by category id; a translation overrides the category's config label per language.
  - New `i18n.loadLanguage(tag)` to load a language on demand (import it or fetch from your own URL) instead of bundling every language upfront.
  - Core helpers `mergeTranslations`, `getTextDirection`, `pickLanguage` are exported for non-React use.

  The starting language is resolved per page load (explicit `locale` → browser → English); the visitor's choice isn't persisted by the SDK.

- 498b067: Make the components easy to restyle.

  - Every component labels its pieces with `data-cy-part` (and toggles with `data-cy-state="on" | "off"`) for precise CSS targeting. The names are also exported as the typed `CY_PART` / `CY_STATE` constants.
  - The styled presets (`CookieBanner`, `CookiePreferences`, `CookieOptOut`) now accept `className` / `style`, merged onto their visible card on top of the defaults.
  - Control primitives accept `asChild` — render your own element and the SDK wires its behaviour (click action, `data-cy-part`, ref) onto it, composing with your own handlers/classes.

  Purely additive — existing setups render identically.

### Patch Changes

- Updated dependencies [0989acc]
- Updated dependencies [1a7ee5d]
- Updated dependencies [498b067]
  - @cookieyes/core@0.3.0
  - @cookieyes/react@0.4.0

## 0.3.0

### Minor Changes

- 18bec21: Make consent categories configurable, and broadcast Google Consent Mode v2 automatically.

  **Configurable categories.** Define your own taxonomy instead of the built-in
  five via `categories` (core config / `getOrCreateConsentRuntime`) or
  `.categories([...])` (React builder). Each `CategoryDef` has a stable `id`, an
  explicit `required` flag (the always-on category is marked here, never inferred
  from the name `necessary`, so you can rename it freely), optional
  `label`/`description`, and an optional `gcm` mapping. Omit `categories` entirely
  and you get the built-in five, unchanged. Invalid config (empty, duplicate ids,
  ids containing `,`/`:` or colliding with reserved cookie keys, or no `required`
  category) logs a warning and safely falls back to the five. The preferences UI
  now renders whatever taxonomy is in effect.

  **Upgrade-safe taxonomy changes.** Consent records are stamped with a taxonomy
  signature (`taxonomyHash` on the snapshot, `tax:` in the cookie). A returning
  visitor's consent is reused while the signature is unchanged; if you change the
  taxonomy the SDK **re-requests** consent rather than silently applying a
  mismatched record. Legacy cookies with no stamp are honoured as the built-in
  five, so upgrading the SDK never resets existing visitors.

  **Google Consent Mode v2 broadcast.** When a `dataLayer` is present, the SDK now
  broadcasts all seven Consent Mode signals — on load and on every consent change,
  for every visitor — derived from each category's `gcm` mapping. Google Analytics
  4 and Google Tag Manager are governed by this automatically and **no longer need
  an `integrations` entry** — the `ga4` and `gtm` built-in integrations have been
  removed (use the automatic broadcast; set your deny-by-default state in your
  gtag snippet as before). `meta` and the reload-only vendors are unchanged.

  New exports: `resolveCategories`, `DEFAULT_CATEGORIES`, `broadcastGoogleConsent`,
  `computeGoogleConsent`, types `CategoryDef` / `ResolvedCategories` /
  `GoogleConsentSignal` (core, re-exported from React), and the `useCategories()`
  hook (React). The core README documents configurable categories and Consent Mode
  v2 mapping.

- 8de8b3c: Stop tracking safely when consent is withdrawn — without reloading the page.

  Revoking consent no longer needs a full page reload to take effect (and
  `reloadOnRevoke` stays off by default). Instead:

  - **`integrations`** — call a vendor's own documented stop API on revoke and
    resume it on re-accept. Built in: `meta` (`fbq('consent','revoke'|'grant')`)
    stops cleanly; `tiktok`, `linkedin`, `hotjar`, and `segment` have no
    confidently-documented runtime stop and are modelled as reload-only (see the
    vendor audit in the core README). (Google Analytics/Tag Manager are governed
    by the automatic Google Consent Mode v2 broadcast — no integration entry.)
  - **`customStopHandlers`** — register stop instructions for your own scripts;
    a script with no clean stop is marked `needsReload` so revoking it prompts a
    reload instead of silently continuing to track.
  - **`navigator.sendBeacon`** is now intercepted by the network blocker, in
    addition to `fetch`/`XMLHttpRequest` — this is how GA4/Meta fire exit/unload
    tracking, which was previously missed.
  - **`<ReloadNotice />`** (React) — a dismissible, `role="alert"` prompt shown
    only when a revoked tool can be fully stopped only by reloading. It never
    reloads on its own; wording is translatable (`reloadNotice.*`). Read the
    state directly with `useReloadNotice()` for a custom notice.

  All additive — existing integrations keep working unchanged.

- 8fdea17: Standardize the configuration API across packages with a single canonical
  `CookieYesConfig` object and one setup function, `initCookieYes(config)`.

  - **`initCookieYes(config)`** is the new setup entry point in `@cookieyes/core`,
    `@cookieyes/react`, and `@cookieyes/nextjs`. A config object is copy-pasteable
    between packages with zero edits.
  - **`CookieYesConfig`** (exported from core, re-exported everywhere) is a flat,
    strictly-typed discriminated union on `mode` — backend keys under
    `mode: "offline"` are now a compile-time error.
  - **`regulation`** is a top-level key everywhere. The nested
    `overrides.regulation` still works (deprecated) and maps to it.
  - **`apiUrl`** replaces `backendURL` as the canonical self-hosted key;
    `backendURL` still works (deprecated) and maps to it.
  - The **`createCookieYes()` builder is deprecated** in favour of
    `initCookieYes`. It keeps working and emits a one-time console warning; it
    will be removed after three release cycles.
  - Non-breaking: the builder, `overrides.regulation`, and `backendURL` all keep
    working through the deprecation window. `ConsentRuntimeOptions` is retained as
    a deprecated alias of `CookieYesConfig`.
  - The `@cookieyes/cli` `init` command now scaffolds `initCookieYes({...})` and
    top-level `regulation`, so fresh projects don't hit the deprecation warnings.

### Patch Changes

- e43f502: Gate consent-driven content on committed decisions, not live toggles.

  Scripts, embeds, and the network blocker now react only to a saved decision
  (Accept All / Reject All / Save Preferences), not to an in-progress switch in
  the open preferences dialog — so nothing loads before the visitor actually
  consents. Once loaded, gated content stays until the next page load rather than
  being torn down live on revoke (matching hosted CookieYes).

  - `useConsentCategory` and the store's `has()` now read committed consent; the
    new `committedConsents` (store) / `committedCategories` (manager) expose it.
    `consents` / `categories` stay live to drive the dialog checkboxes.
  - `GatedFrame` latches once shown; an injected `GatedScript` is no longer removed
    on revoke — re-blocking applies on the next page load.

- 364051f: Overhaul all five package READMEs onto one consistent house template (DEVP-3).

  - **Consistent structure** across core/react/nextjs/translations/cli: hero + tagline, live
    shields.io badges, key features, prerequisites, numbered quick start (all four package
    managers), inline API reference, troubleshooting, and a shared community/support/contributing/
    security footer.
  - **CLI README rewritten** to best-in-class depth: why-vs-manual, the `init` command, global
    flags, a step-by-step expected-output transcript, what-happens-next, and a "no telemetry" note.
  - **Troubleshooting** added to every package (top-3 failure modes each).
  - **Accuracy fixes:** attribution note moved near the top of react/nextjs; pnpm/yarn/bun install
    added to translations; core links to the react/nextjs adapters; regulation coverage stated as
    GDPR + CCPA (the engine does not implement LGPD/TCF); `mode: "offline"` explained in plain
    English. All setup examples use the canonical `initCookieYes(config)` API.
  - **CLI:** the post-`init` docs link now points to the GitHub README until the docs site is live.

  Docs and README-facing strings only; no behavioral logic changed.

- 2971d7d: Document one recommended way to read consent per platform — `useConsent()`
  for React, `consentStore.subscribe` for core/non-React — and move the other
  seven near-equivalent APIs into a clearly labeled "Low-level / advanced API"
  section in each README, each documented with the specific situation it's for.

  Adds a shared decision tree (`docs/which-api-should-i-use.md`) referenced by
  every package's README instead of being copy-pasted, plus short in-editor
  JSDoc pointers on the low-level exports toward the recommended primary API.

  No behavior change — all existing APIs continue to work exactly as before.
  This is a documentation and guidance change only.

- Updated dependencies [19fe0ac]
- Updated dependencies [18bec21]
- Updated dependencies [8a9ea78]
- Updated dependencies [e43f502]
- Updated dependencies [364051f]
- Updated dependencies [10c922e]
- Updated dependencies [8de8b3c]
- Updated dependencies [2971d7d]
- Updated dependencies [8fdea17]
  - @cookieyes/react@0.3.0
  - @cookieyes/core@0.2.0

## 0.2.0

### Minor Changes

- 8a0a8b0: Faster, smaller-footprint, deterministic banner + first-party minified bundles.

  - **Server-rendered banner (first-byte paint):** `<CookieBanner />` is now present in
    server-rendered HTML and on every load instead of waiting for client hydration. The
    runtime's server snapshot is regulation-aware so GDPR/CCPA markup hydrates without
    mismatch.
  - **Smaller measured footprint:** the full-screen positioning wrapper is now
    `display: contents` (generates no box); fixed positioning and the canonical
    `data-cky-banner` + `role="dialog"` move onto the visible `.cy-banner` card, so the
    banner's reported bounding box equals what the user sees. `Banner.Root` no longer emits
    a default `role` (pass it via props if needed).
  - **Stable selector contract:** `[data-cky-banner]`, `.cy-banner`, `.cy-banner-wrap` are
    now documented, regression-tested public selectors.
  - **Zero layout shift / no load-time network:** the banner uses fixed positioning with a
    transform-only entry animation (CLS 0); offline mode makes no network request on load
    and self-hosted mode only POSTs consent on the user's accept/reject/save.
  - **Build:** migrated from `tsup` to **Rollup**, emitting minified first-party ESM + CJS +
    type declarations with no external runtime URLs. Public APIs and the visual design are
    unchanged.

### Patch Changes

- Updated dependencies [8a0a8b0]
  - @cookieyes/react@0.2.0
  - @cookieyes/core@0.1.1
