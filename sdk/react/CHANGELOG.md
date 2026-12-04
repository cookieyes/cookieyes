# @cookieyes/react

## 0.16.0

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
- Updated dependencies [4079c61]
- Updated dependencies [19dbc91]
- Updated dependencies [a881714]
  - @cookieyes/core@0.15.0
  - @cookieyes/ui@0.3.0

## 0.15.0

### Minor Changes

- 106f75a: The SDK is now licensed under the Apache License 2.0. You can still use, change, bundle and sell it in open or closed source products, as before.

  **What changes for you.** Keep the `LICENSE` file with any copy you redistribute, and mark the files you change. Apache 2.0 also gives you an explicit patent licence from every contributor, and it does not grant use of the CookieYes name or logo.

  **Earlier versions stay MIT.** Every version published before this one remains under the MIT licence.

### Patch Changes

- bb46020: The READMEs no longer say the "Powered by CookieYes" link may not be removed. The licence sets no such condition, and there is no free or paid tier in the SDK. The link still shows by default.

  Documentation only; no behaviour change.

- Updated dependencies [106f75a]
  - @cookieyes/core@0.14.0
  - @cookieyes/ui@0.2.0

## 0.14.1

### Patch Changes

- Updated dependencies [43cca63]
  - @cookieyes/ui@0.1.1

## 0.14.0

### Minor Changes

- 0965b85: The banner now works under a strict Content Security Policy when it is server-rendered, "Powered by" is translated, and every control in the opt-out dialog and the reload notice can be styled by part.

  **Fixed: the announcement could show on the page under a strict `style-src`.** The banner's screen-reader announcer was server-rendered with an inline `style` attribute, which a policy without `'unsafe-inline'` blocks, so its text could appear as plain text on the page. It now uses the `.cy-sr-only` class from the stylesheet, which `critical.css` includes. The server-rendered banner has no inline style attributes.

  **Fixed: "Powered by" is translated.** The visible words of the branding link were English in every language. They now come from the `poweredBy` translation, split around the brand name that the logo shows.

  **New parts.** The opt-out dialog's `checkbox`, `checkbox-label`, `cancel`, `confirmation` and `branding`, and the reload notice's `reload` button, now carry `data-cy-part`. `CookieOptOut`'s `classNames` and `styles` accept the same names.

  **Changed: two opt-out dialogs no longer share a checkbox id.** The id was the fixed `cy-ccpa-optout`; it is now generated per dialog. If your CSS or tests targeted `#cy-ccpa-optout`, use `[data-cy-part="checkbox"]` instead.

  **Removed: `data-pos` on the recall button.** No stylesheet rule or setting read it.

  Measured with `pnpm size`: the React banner and interface layers grow by 19 bytes of gzip and `styles.css` by 34, for the new part attributes, the translated branding and the `.cy-sr-only` rule.

### Patch Changes

- 5e27cb2: The banner's stylesheet, theme tokens and markup now live in one framework-free package, `@cookieyes/ui`, so every framework draws the same banner.

  **New: `@cookieyes/ui`.** It holds `styles.css` and `critical.css`, the `--cy-*` theme tokens, the `CY_PART` and `CY_STATE` styling hooks, and the markup of the banner, the preferences dialog, the opt-out dialog, the reload notice and the recall button as plain data. `renderToString` turns that markup into HTML for a server or a static page, and `renderToDom` turns it into elements in a browser. Text is always escaped or inserted as text, never as HTML. It also holds the behaviour every framework shares: the focus trap, Escape to close, returning focus to whatever opened a dialog, the delayed screen-reader announcement, applying a custom theme, and the rules for when each component shows and how the opt-out dialog counts down. Each behaviour takes the elements it works on and returns a function that undoes it. It is the base for framework adapters; React and Next.js users do not need to install it.

  **`@cookieyes/react` is built on it, with nothing to change on your side.** `@cookieyes/react/styles.css`, `@cookieyes/react/critical.css`, `CY_PART`, `CY_STATE` and every component render exactly as before; a test compares React's output with `@cookieyes/ui`'s markup for every state and fails on any difference. The only visible change is the tick in the opt-out confirmation, whose coordinates are now rounded to two decimals like the other icons, a difference smaller than one pixel.

  Measured with `pnpm size`: the React banner and interface layers grow by 29 and 30 bytes of gzip, the cost of the shared behaviour taking the elements it works on as arguments; `@cookieyes/core` is unchanged.

- Updated dependencies [0708d84]
- Updated dependencies [2aee204]
- Updated dependencies [0965b85]
- Updated dependencies [5e27cb2]
- Updated dependencies [9f35cc9]
  - @cookieyes/core@0.13.0
  - @cookieyes/ui@0.1.0

## 0.13.3

### Patch Changes

- Updated dependencies [1e7e84a]
  - @cookieyes/core@0.12.0

## 0.13.2

### Patch Changes

- Updated dependencies [6378e32]
  - @cookieyes/core@0.11.2

## 0.13.1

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

## 0.13.0

### Minor Changes

- 085d370: The SDK now reports what it is doing in development, so the new `@cookieyes/devtools` panel can show it. Production builds are unchanged.

  **What is reported.** Consent saves, integration status changes, requests the network blocker stops, Google Consent Mode updates, the region decision, and every script or iframe the SDK manages (`registerScript`, `GatedScript`, `GatedFrame` and the `@cookieyes/scripts` integrations). The reports go onto a global array that the panel reads, the same way a page reads `window.dataLayer`. Every report is guarded by `process.env.NODE_ENV`, so a production build removes it.

  **New: force a region in development.** `resolveRegion()` takes an optional third argument, a region code to use instead of detection, and `RegionDecision.source` can now be `"forced"`. Without the argument it behaves exactly as before. `CookieYesProvider` accepts a `forcedRegion` prop, and `@cookieyes/nextjs/server` adds `getServerRegion()`. It returns the region from the request's geo headers, the header that supplied it, the GPC signal and any devtools override, so a server-rendered banner follows a forced region. Production builds ignore overrides.

### Patch Changes

- Updated dependencies [085d370]
  - @cookieyes/core@0.11.0

## 0.12.0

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

## 0.11.0

### Minor Changes

- a193f0a: Every consent record now carries what you need to prove the decision later.

  In self-hosted mode, each record sent to your `apiUrl` or `backend` gains five fields:

  - **`decidedAt`**: when the visitor decided (ISO 8601, UTC), not when the record was sent.
  - **`taxonomyHash`**: the category set the decision was made against, the same value the consent cookie uses.
  - **`action`**: `accept_all`, `reject_all`, `accept_selected` or `save`.
  - **`source`**: where the decision was made: `banner`, `preferences`, `optout`, or `api` for a call from your own code.
  - **`recordId`**: the same decision always gets the same id, so your server can drop a record it already has. Two different decisions never share one, including a visitor who changes their mind and then changes back.

  Nothing changes for existing code. The new fields are optional on the `ConsentPayload` type, because records saved by older versions do not have them.

  **Recording where a decision came from.** The SDK's own banner and dialogs set `source` for you. In your own UI, pass it once:

  - React: `useConsentActions("banner")`. The returned actions are unchanged, so `onClick={acceptAll}` keeps working.
  - Core: `consentStore.getState().saveConsents("all", "banner")` or `consentManager.acceptAll("banner")`. An action wired straight to a click handler is recorded as `"api"`.

  `ConsentSource` and `ConsentAction` are exported as types.

  **A record that fails to send is now noticed.** An HTTP error such as a 500 used to count as sent, because only a network error made the send fail. Now an HTTP error, a network error, or a `backend` adapter that throws or rejects is treated as a failure, and shows a console warning in development builds. The banner behaves exactly as before.

  **A record that fails to send is kept and sent again.** Each record is saved in `localStorage` (key `cookieyes-consent-records`) before it is sent, and removed only once your server confirms it. A kept record is sent again on the next page load, as soon as the browser is back online, and on a timer while the page stays open (about 10 seconds, then 1 minute, then every 5 minutes, each with a random spread). This also covers a visitor closing the tab while a record is still being sent.

  - At most 10 records are kept, and a record older than 7 days is removed on the next page load.
  - A retried record keeps its `recordId`, so your server can store it once. Drop a record whose `recordId` you already have.
  - If storage is full or blocked, the record is still sent once, as before, just not kept for a retry.
  - Only self-hosted mode keeps records; `cookie-only` stores nothing new.

### Patch Changes

- 7b2e5d6: Apps now download only the parts of `@cookieyes/react` they use.

  The package used to ship as one file, and its top-level component definitions looked to bundlers like they might have side effects, so every part was kept. A page showing only `<CookieBanner />` still downloaded the preferences and opt-out dialogs. The ES module build is now one file per module, and the package already declares that its JavaScript has no side effects, so a bundler can leave out every file the app never imports.

  Measured on real Next.js apps, as compressed JavaScript loaded with the page:

  | App                                         | Before   | After    |
  | ------------------------------------------- | -------- | -------- |
  | `<CookieBanner />` alone                    | 14.26 KB | 11.20 KB |
  | Banner, preferences and recall button       | 14.74 KB | 13.72 KB |
  | `@cookieyes/nextjs`, banner and preferences | 14.75 KB | 12.79 KB |

  Nothing changes in how you import or use the package. Every file keeps the `"use client"` directive, and the CommonJS build is unchanged.

- 8459865: The READMEs now link to the documentation site, [developers.cookieyes.com](https://developers.cookieyes.com). Their "Docs", "Configuration" and "Which API should I use?" links pointed at Markdown files on GitHub that had moved, so they no longer opened anything; they now open the matching page on the site, for the package's own framework. No code change.
- Updated dependencies [a193f0a]
- Updated dependencies [8459865]
  - @cookieyes/core@0.9.0

## 0.10.0

### Minor Changes

- 2b49a75: Make the banner modal, give it a close button that only closes, and fix focus and screen-reader gaps in the banner and the opt-out dialog.

  **`Banner.Close` no longer accepts.** It used to call `acceptAll()`, so closing the banner recorded "accept everything" that the visitor never chose. It now calls the new `dismissBanner()`: the banner hides for the current page view, nothing is saved, and nothing is granted or denied. Under GDPR non-essential categories stay off; under CCPA the defaults stay as they are. The banner shows again on the next page load. **If you rely on `Banner.Close` granting consent, call `acceptAll()` yourself.**

  **`<CookieBanner />` shows the close button under every regulation**, not only CCPA. After a dismiss, `<RecallButton />` appears, so the visitor can still make a choice.

  **New: `dismissBanner()` and `isBannerDismissed`.** On `ConsentManager` in `@cookieyes/core`, on `useConsentActions()` and on the runtime snapshot in `@cookieyes/react`. `activeUI` no longer reports `"banner"` once it is dismissed, and `resetConsent()` clears the dismissal.

  **The banner is a modal dialog.** It carries `aria-modal="true"`, and `Tab` / `Shift+Tab` stay inside it until the visitor answers. It does not take focus when it appears: the first `Tab` from the page moves onto its first control. `Escape` still does not close it.

  **Focus is no longer lost when the banner closes.** After Accept All, Reject All or the close button, focus moves to the recall button. The same happens when the opt-out dialog closes itself after its countdown.

  **Buttons that open a dialog say so.** Customise, Do Not Sell and `<RecallButton />` carry `aria-haspopup="dialog"`. There is no `aria-controls`: a dialog is only rendered while it is open, and its opening button is hidden then, so the reference could never point at an element on the page.

  **The opt-out confirmation is read out.** After Save, focus moves onto the confirmation, so screen readers read it. The ticking countdown stays hidden from them so it is not re-announced every second; instead they hear one fixed sentence that the dialog closes automatically in 10 seconds.

  **The opt-out confirmation shows only after an opt-out.** Saving with the box unticked now closes the dialog straight away.

  **The focus trap pulls focus in from outside.** If focus is on the page behind a trapping dialog, or on the dialog container itself, `Tab` moves to the first control and `Shift+Tab` to the last. This also fixes `Shift+Tab` leaving the preferences and opt-out dialogs right after they open.

  Repeated button, icon and branding markup is now shared, which keeps the bundle within its size budget with no change in output.

### Patch Changes

- Updated dependencies [2b49a75]
  - @cookieyes/core@0.8.0

## 0.9.0

### Minor Changes

- ab8b82e: Fix twelve accessibility defects in the banner and dialogs. Every one was confirmed in a browser before and after, and the contrast figures below are measured, not estimated.

  **The banner said everything twice.** It carried `aria-live="polite"` on the same element as `role="dialog"`, alongside the visually hidden `aria-live="assertive"` announcer that already exists to announce it. Screen readers announced the banner, then announced it again. The redundant `aria-live` is gone; the deliberate announcer is untouched.

  **The banner had no heading.** Its title rendered as a `<p>`, so a screen reader browsing by structure found nothing, while the two dialogs had used `<h2>` all along. `Banner.Title` now renders `<h2>` — the CSS already resets margin and typography on `.cy-banner-title`, so nothing moves on screen. **This is a breaking type change** for anyone writing `useRef<HTMLParagraphElement>` or `ComponentPropsWithoutRef<"p">` against `Banner.Title`.

  **Three dialogs were named by a second copy of their own title.** The banner's accessible name was a duplicate of the visible title string, and the preferences dialog was worse: it announced "Cookie preferences" while the heading read "Customise Consent Preferences", so a voice-control user asking for what they could see did not get it. All three are now named with `aria-labelledby` pointing at their own visible heading, so the spoken name and the printed name cannot drift apart. `preferencesDialogLabel` and `optOutDialogLabel` remain on `TranslationMap` — removing them would be a breaking change — but they no longer name the dialogs.

  **Colours that failed WCAG.** Six measured failures, all fixed:

  |                              | before | after   |
  | ---------------------------- | ------ | ------- |
  | Customise, dark              | 3.66:1 | 15.64:1 |
  | Do Not Sell, dark            | 3.16:1 | 7.22:1  |
  | Always Active, dark          | 3.35:1 | 7.16:1  |
  | Switch track vs page         | 1.49:1 | 3.45:1  |
  | Switch thumb vs track        | 1.49:1 | 3.45:1  |
  | Opt-out Cancel text, light   | 3.69:1 | 4.83:1  |
  | Opt-out Cancel border, light | 1.33:1 | 4.83:1  |

  `--cy-primary` is untouched: it is your brand colour, and it still fills the primary buttons. What changed is only where it was drawn as _text on the dark surface_, which no brand dark enough to read on white can survive. On the dark scheme the Customise button falls back to the body text colour — the same choice the hosted CookieYes banner makes — and the Do Not Sell link, which CCPA requires visitors to find, is blended toward white so it stays a link and stays readable. The other three were our own hard-coded values, never checked against the dark surface or against each other.

  **The CCPA banner described a button as a link.** `ccpaDescription` told visitors to click a "link" that has always been a `<button>`, so anyone searching for a link did not find one. Corrected in all five languages.

  **The opt-out countdown talked over itself.** The closing timer sat inside the `role="status"` region, so the whole confirmation was re-announced every second — ten times for one saved choice. The countdown is now outside the announced content: it is still on screen, and the confirmation is announced once. Its wording also spells out "seconds" instead of "s".

  **The CookieYes link opened a new tab without saying so.** One key, `opensInNewTab`, is added to `TranslationMap` and supplied by all five shipped languages; it is appended to the branding link's accessible name on the banner and both dialogs. If you declare a full `TranslationMap` of your own you will need to add it; if you pass a partial object to `i18n.messages`, nothing changes.

  One reported issue was not a defect and is unchanged: `aria-modal="false"` on the banner is correct, because the page behind it really does stay interactive — confirmed by clicking through to it with the banner open.

### Patch Changes

- Updated dependencies [ab8b82e]
  - @cookieyes/core@0.7.0

## 0.8.0

### Minor Changes

- 2037745: Take another **0.66 KB** of gzip out of the initial download by loading the custom-theme runtime only when a `theme` is actually configured: banner + preferences + recall goes from 14.92 KB to **14.26 KB** over an empty Next.js app, and the banner alone from 14.37 KB to **13.73 KB**.

  **What was shipping, and why it was redundant.** `useThemeVars` called `computeThemeVars` on every render, for every consumer, and wrote all twelve `--cy-*` tokens onto each component container through the CSSOM. But `cookieyes.css` already declares all twelve — the light defaults on `:root`, and the five that differ in dark mode plus `--cy-on-widget-bg` in a `@media (prefers-color-scheme: dark)` block. For the default configuration (no `theme`, `colorScheme: "system"`) the JavaScript was recomputing, at hydration, values the stylesheet had already applied at first paint. That cost every consumer `computeThemeVars`, its CSS-value sanitiser, `relativeLuminance`, `contrastRatio` and `readableTextOn`.

  **What changed.** `computeThemeVars` and the WCAG maths behind it moved to `styles/theme-runtime.ts`, reached only through an `import()`. With no `theme`, nothing loads it and the hook writes nothing at all. With a `theme`, `mountRuntime` starts the fetch the moment it sees one — not at the banner's hydration effect — so the load overlaps hydration instead of queueing behind it, and brand colours land when they did before.

  An explicit `colorScheme: "light" | "dark"` is the one case the media query gets wrong, because it follows the device and the developer has said not to. That is now handled by a `data-cy-scheme` attribute on the container and two matching rules in the stylesheet (+0.03 KB gzip on `styles.css`), rather than by computing twelve values in JavaScript to override six.

  **No behaviour change.** A themed container ends up with byte-identical values to the synchronous path, verified by asserting the full applied map against `computeThemeVars` for light, dark, and an explicit scheme overriding the device preference. The CSSOM write is unchanged, so custom theme colours still work under a strict `style-src` CSP with no `unsafe-inline`/nonce. First paint is untouched: both stylesheets still carry the defaults, and the banner still renders styled before any JavaScript runs.

  **`total` rises 0.35 KB while `initial` falls 0.66 KB**, and the budgets in `tools/size/budgets.json` were moved to match in this same change. That is the honest shape of a deferral — a second chunk costs its own module wrapper — and it is why the two figures are budgeted separately. Only `initial` is what a first-time visitor downloads.

  Worth recording: a plain `if (!theme) return` inside `useThemeVars` would have saved **nothing**. The static import is what ships the code, so a runtime guard leaves every byte in the bundle. Splitting the module is the only form of this change that moves the number — the same lesson as the integration runner in 0.6.0, and the reason the saving here is quoted from `pnpm size` rather than from reading the diff.

### Patch Changes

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

## 0.7.0

### Minor Changes

- 794b194: The network blocker now ships as its own entry point, `@cookieyes/core/network-blocker`, so customers who do not use it no longer download it.

  **Action required if you configure `networkBlocker`.** Add one import before your setup call:

  ```ts
  import { registerNetworkBlocker } from "@cookieyes/core/network-blocker";

  registerNetworkBlocker();
  ```

  Configuring `networkBlocker` without registering logs an error naming the missing import and **blocks nothing**. That is a deliberate choice over throwing — taking the page down is not proportionate — but it means the console is the only thing that surfaces it, so check after upgrading. The config shape itself is unchanged.

  **Measured saving** (`pnpm size`, compressed delta over an empty Next.js app): `@cookieyes/core` **7.41 KB → 6.95 KB**, the React layer **15.41 KB → 14.92 KB**. Unlike the integration-runner split, `total` falls too — this is a genuine deletion from the bundle, not a deferral. Verified by a bundle breakdown rather than inferred: `onRequestBlocked`, `logBlockedRequests`, `pathIncludes`, `_cyUrl`, `sendBeacon` and the blocked-request message are all absent from a build that never registers it.

  **Why a separate entry point and not a dynamic import.** The obvious reading of "load it only when it is used" is `import()`, and it is the wrong one here. The blocker exists to have the browser's networking already replaced when the page starts; between the page starting and a chunk arriving, nothing is patched and an early-firing tag gets through. That is not a performance regression, it is a hole in the thing the feature does, on a compliance product — for about 600 bytes. A separate entry point saves the same bytes and, because it is reached by an ordinary static import, the blocker is loaded before setup runs and patches immediately. **Timing is unchanged for anyone who uses it.**

  Behaviour is otherwise identical. All four transports — `fetch`, `XMLHttpRequest.prototype.open`/`send` and `navigator.sendBeacon` — are still replaced and still restored on uninstall, now covered by a test that asserts all four in both directions.

  One related fix: `installNetworkBlocker` now records its own teardown, so `resetConsentRuntime()` un-patches the transports whether the blocker was installed through config or by a direct call. Previously a direct call left them patched after a reset, and because a second install is a silent no-op while one is active, the _next_ setup would have run on the old rules and the old consent closure while appearing to accept new ones.

  `installNetworkBlocker`, `uninstallNetworkBlocker` and the `NetworkBlocker*` types remain exported from the package root as well, so direct callers are unaffected. `@cookieyes/react` and `@cookieyes/nextjs` still do not re-export them; the config key is the only path there.

- 5de25ea: Take a further **2.37 KB** of gzip out of the initial download: the banner goes from 17.24 KB to **14.87 KB** over an empty Next.js app, and banner + preferences + recall from 17.78 KB to **15.41 KB**.

  **Integration runner deferred (≈2.1 KB).** The adapter now loads it through core's `_loadIntegrations()` instead of importing `runIntegrations` statically. That static import was the reason splitting the runner in core alone changed this layer's measurement by _nothing_ — core emitted a separate chunk and the adapter pulled it straight back in. `integrationsReady` is exposed on the runtime for the same reason it is on core's; see that package's changeset.

  **Developer diagnostics stripped from production builds (≈0.27 KB).** Three checks — the CSP-violation listener, the untested-React-version warning, and the WCAG contrast check on a configured theme — are now behind `process.env.NODE_ENV !== "production"` at their **call sites**, not inside their function bodies. Guarding the call sites is what makes them removable: with nothing referencing them, the bundler drops the functions, their de-dupe sets, their message strings and `contrastRatio` entirely, rather than keeping empty shells. Verified absent from a production bundle.

  All three are unchanged in development and in tests. None of them does anything a visitor can act on.

  Worth recording for anyone tempted to chase this further: the three diagnostic modules are 7.4 KB of _source_ and worth only 0.27 KB compressed, because most of that is comments and the contrast checker shares `tokens.ts`. Source size is a poor guide to shipped size, which is why every figure here comes from `pnpm size` (`tools/size/README.md`) rather than from reading the files.

### Patch Changes

- dcf3a75: Re-export `registerNetworkBlocker` from `@cookieyes/react` and `@cookieyes/nextjs`, so the `networkBlocker` config key on those packages is actually usable from those packages.

  Moving the network blocker to `@cookieyes/core/network-blocker` left a hole: the docs told React and Next.js users to import registration from `@cookieyes/core`, and for most of them that import does not resolve. Under pnpm's strict layout a consumer who installed only `@cookieyes/react` has no `@cookieyes/core` in their `node_modules` root, so the documented instruction fails with `MODULE_NOT_FOUND` — while `networkBlocker` is advertised on the React package's own config type.

  It went unnoticed because `apps/web` carries `@cookieyes/core` as a devDependency, so the documentation examples typechecked in an environment no consumer has.

  Import `registerNetworkBlocker` from whichever package you installed. Only the registration function is re-exported; `installNetworkBlocker`/`uninstallNetworkBlocker` stay at the core subpath, so the config key remains the only declarative path on the adapters. Measured with `pnpm size`: no change to either layer — the blocker still reaches a bundle only if the export is used.

- 3f6d819: Take 1.11 KB of gzip out of the banner, with no visual, behavioural or API change.

  **The "Powered by CookieYes" wordmark (786 bytes).** It is an inline SVG of the letterforms, and it arrived from a design tool carrying about fourteen significant digits per coordinate — `5.48703 1.81738C8.08615 3.20915…` — for a mark whose viewBox is 78×13 and which renders at 78 CSS pixels. Every one of those digits is a shipped byte on every page load, in all three components that render the badge. Rounding the path data to two decimals moved the furthest point by 0.005 of a viewBox unit: a two-hundredth of a CSS pixel, under a third of a device pixel even at 3× DPR. The badge is unchanged, still on by default, and there is no new configuration.

  Gating the badge behind a config flag was considered first and measured at **zero** saving, which is the point worth recording: a runtime flag cannot remove the bytes, because the icon stays imported and therefore stays in the bundle regardless of what the flag says. Only making the asset smaller — or not shipping it at all, which is a commercial decision and not this change — moves the number. `icon-precision.test.ts` now fails if long decimals come back, because re-exporting the asset restores them, the diff reads as a routine asset update, and nothing about the rendered banner looks different.

  Rounding to one decimal was measured too, at a further 0.36 KB. It is not taken here: 0.05px of drift per letter is still invisible, but this is a brand wordmark, and that is the brand owner's call rather than a size decision.

  **The builder deprecation warning (325 bytes).** `createCookieYes()`'s deprecation message is now dropped from production bundles by the same `process.env.NODE_ENV` guard `@cookieyes/core` uses, and for the same reason — see that package's changeset for why the guard is written the way it is. Unchanged in development and in tests.

  Both figures are from `pnpm size`, which measures the compressed client-JS delta against an empty Next.js app; see `tools/size/README.md`.

- Updated dependencies [5de25ea]
- Updated dependencies [794b194]
- Updated dependencies [b3605d0]
  - @cookieyes/core@0.6.0

## 0.6.1

### Patch Changes

- 99375f0: Reconcile the README's accessibility scope with what the automated suite actually covers. The stated scope named `<CookieBanner />`, `<CookiePreferences />`, `<CookieOptOut />` and `<RecallButton />`, while the axe suite runs four cases across three components — the banner in both GDPR and CCPA modes, the preferences dialog, and the opt-out dialog. `<RecallButton />` has no axe coverage, and `<ReloadNotice />` is announced to screen readers via `role="alert"` but was not named in the scope at all.

  Neither gap is necessarily a defect, but a reviewer who finds one overstated claim stops trusting the rest of the section. The README now names the exact test cases, adds `<ReloadNotice />` to the stated scope, and says plainly which two components the automated suite does not run against.

  Also repoints the accessibility test's `docs/accessibility.md` reference, which pointed at a file that did not exist, at the published page. Documentation only; no behaviour change.

- a709132: Correct the `useConsent()` return shape in the README. It listed seven fields and omitted `committedCategories` entirely, along with `taxonomyHash` and `reloadNotice`. The omission mattered more than the other two: `committedCategories` is the map that only changes on a real decision (accept, reject, save, reset), and it is the one to gate scripts and embeds on. Anyone following the README would have found only `categories` — the live value, which reflects preference-dialog toggles the visitor has not saved — and gated on that, so a visitor who flips a switch and closes the dialog without saving would have been treated as having consented.

  All ten fields are now documented with their types, alongside a note stating which of the two category maps to gate on and what the other is for. Documentation only; no behaviour change.

- 1ae4233: Correct the README's SSR-safety claim. It stated without qualification that all hooks are SSR-safe and fall back to a stable snapshot when no runtime is mounted. That is true of every hook that reads consent state, and false for the two that hand back the runtime itself: `useConsentRuntime()` is a direct pass-through to `getCookieYes()`, which throws when no runtime is registered rather than returning a fallback.

  The distinction is deliberate — there is no honest default for "give me the runtime" when there isn't one, and a fake one would fail later and less clearly. But a developer who trusted the README and called `useConsentRuntime()` in a server-rendered component got a crash where they had been promised a fallback, with nothing in our documentation to suggest the fault was ours.

  Registration is not guarded by an environment check, so whether a runtime exists during a server render depends on whether the `initCookieYes()` module was evaluated for the tree being rendered — which is what makes this succeed on one route and throw on another. The README now states the rule with its two exceptions, quotes the error text so it is searchable, and says plainly not to read the runtime while server rendering. Documentation only; no behaviour change.

## 0.6.0

### Minor Changes

- e2baba4: Dev-mode console warnings for low-contrast theme colours.

  In development builds only (`process.env.NODE_ENV !== "production"`), the SDK now warns in the
  console when your configured `textColor`/`mutedTextColor` fall below WCAG AA contrast (4.5:1)
  against `backgroundColor`, checked independently for light and dark mode. Warnings name the exact
  failing pair and the threshold missed. Values the SDK cannot parse (anything other than 3- or
  6-digit hex) are skipped silently rather than risk a false warning. Nothing changes in production
  builds — this is a new export (`contrastRatio`, internal to the package) and a new dev-only side
  effect, not a behaviour change to any rendered output.

- e2baba4: Dev-mode console warning when the installed React version is newer than anything this SDK's CI
  peer-dependency matrix has verified.

  In development builds only (`process.env.NODE_ENV !== "production"`), the SDK now warns once per
  unique React version if `React.version`'s major is higher than the newest major the CI matrix has
  tested — the SDK likely still works (it avoids version-specific APIs) but this hasn't been
  verified yet. The warning is silent on any version the matrix already covers, including the
  declared `>=18.0.0` floor (peerDependencies resolution at install time already enforces that).
  Next.js version compatibility is intentionally not checked here — `@cookieyes/react` has no
  dependency on `next`; the published compatibility table in the README is the source of truth for
  that. No production behaviour change, no new public export — a new dev-only side effect at mount
  time, same class of change as the existing contrast-warning changeset.

- e2baba4: Remove the `strategy` prop from `<GatedScript />` and the matching `strategy` field from `ScriptEntry`.

  The prop accepted `"afterConsent" | "lazyOnce"` and was passed all the way through `registerScript` into the script registry — where nothing ever read it. Both values produced identical behaviour: the script is injected once its category is granted, and injection happens the same way regardless. There was no lazy path.

  Because the two values were indistinguishable at runtime, **removing the prop changes no behaviour**. Code that set either value behaved exactly as code that set neither. TypeScript users passing `strategy` will now see a type error; the fix is to delete the prop.

  If you need a genuine loading distinction — load immediately versus only after consent, and what happens when consent is withdrawn — that is what the `integrations` config option and the `@cookieyes/scripts` presets provide.

- e2baba4: Explicit theme colors now survive dark mode, and three new styling tokens.

  **Behaviour change.** `backgroundColor`, `textColor`, `mutedTextColor` and `borderColor` were
  previously discarded whenever dark mode was active — the SDK's dark palette overwrote them
  unconditionally, and there was no way to set a dark-mode value at all. They are now respected in
  both color schemes. If you set any of those four _and_ relied on dark mode replacing them, your
  banner will render differently after this release; remove the setting to get the old dark palette
  back.

  **New tokens.** A dedicated focus-ring token (`--cy-focus` / `theme.focusColor`) so the keyboard
  focus indicator can be set independently of the brand color; a configurable, dark-mode-aware
  background for the floating recall widget (`--cy-widget-bg` / `theme.widgetBackgroundColor`); and
  two derived readable-text tokens (`--cy-on-primary`, `--cy-on-widget-bg`) so a brand color set
  without a matching foreground still produces legible text rather than white-on-white.

  All new tokens default to values that reproduce today's rendering exactly.

- a9282dd: Per-part styling for the presets. `CookieBanner`, `CookiePreferences`, and `CookieOptOut` now accept `classNames` / `styles` maps — typed to the part names (`BannerPart` / `DialogPart` / `OptOutPart`) so they autocomplete — alongside the existing `className` / `style` for the card. A `styles` value is inline, so it always wins; a `classNames` value competes like any class.

  Every interactive part is styleable by state: `data-cy-part` with native `:hover` / `:focus-visible` / `:disabled`, plus `data-cy-state="on" | "off"` for a checked toggle. The `--cy-*` design tokens are documented as a supported reference, with recipes for brand colour, dark mode, matching a design system, and styling a checked toggle. Our styles stay low-specificity and isolated so a stray global rule in your app won't accidentally reshape the banner.

- e2baba4: Make nine previously hardcoded English strings translatable. Until now a fully translated site still announced these in English to screen reader users, and showed English text inside an otherwise translated interface.

  The strings are: the visible "Always Active" label shown on a required category; the accessible names of the preferences dialog, the opt-out dialog and the floating recall button; both pieces of `<GatedFrame />`'s blocked-content placeholder; and the accessible names of the three close buttons — on the banner (rendered under CCPA), the preferences dialog and the opt-out dialog.

  The close buttons were the most consequential of the nine. Each renders only an `aria-hidden` icon, so the hardcoded English label was the button's entire accessible name — on a fully translated site, a screen reader still announced "Close".

  Nine keys are added to `TranslationMap` — `alwaysActive`, `preferencesDialogLabel`, `optOutDialogLabel`, `recallButtonLabel`, `bannerCloseLabel`, `preferencesCloseLabel`, `optOutCloseLabel`, and a `gatedFrame` group holding `placeholder` and `action` — and all five shipped languages (English, German, Spanish, French, Italian) supply them. `gatedFrame.placeholder` substitutes `{category}`, following the same placeholder convention as `optOut.successCountdown`'s `{seconds}`.

  The recall button's tooltip was a second, separate hardcoded copy of its label; it now reads the same key.

  Because the keys are required on `TranslationMap`, every shipped language must supply them — a missing translation is a build error rather than a silent English fallback. If you declare a full `TranslationMap` of your own you will need to add the nine keys; if you pass a partial object to `i18n.messages` (the usual case) nothing changes, and anything you omit still falls back to English.

- e2baba4: Primary buttons now visibly darken on hover instead of only fading.

  `--cy-primary-hover` has existed since the theming tokens shipped but was never consumed by any
  rule — every button's hover state, including primary buttons, only faded to 80% opacity. Primary
  buttons now also shift to `--cy-primary-hover` (a darker mix of your primary colour) on hover,
  with the fade disabled so only the colour shift is visible — matching what the token's name always
  implied it did. If you've customised `--cy-primary-hover` via the documented `!important` override,
  that customisation is now visible for the first time.

  This covers both primary-styled buttons: the banner's primary action and the CCPA opt-out dialog's Save button, which share the same background and text colours at rest and now share the same hover treatment.

### Patch Changes

- e2baba4: Point the blocked-style console warning at the published CSP documentation instead of a GitHub README anchor.

  When a `style-src` violation is detected the SDK warns and links to the policy it needs. That link pointed at `github.com/cookieyes/cookieyes/tree/main/sdk/react#content-security-policy`; it now points at the documentation site, which covers the same ground plus the case where an inlined `critical.css` needs its own hash or nonce. Message text is otherwise unchanged.

- ae888a9: Give every documentation link a working destination.

  Three deprecation warnings previously gave a reader nowhere useful to go: the `mode: "offline"` rename and the `builtInIntegrations` warning carried no link at all, and the builder deprecation pointed at a raw Markdown file in the GitHub repository. All three now link to the [migration guide](https://github.com/cookieyes/cookieyes/blob/main/apps/web/content/docs/migration.mdx).

  The package READMEs linked to a repository copy of the "Which API should I use?" decision tree that had drifted out of date — it still told Next.js users to read server-side consent with `parseCookie()` from `@cookieyes/core`, when the correct API is `getServerConsent()` from `@cookieyes/nextjs/server`. Every README now links to the maintained copy, and the older repository copy is a pointer rather than a second source of truth.

  Links point at the documentation sources in this repository. They will move to the documentation site once it is published.

  Documentation links only; no behaviour or API changes.

- e2baba4: Export the prop types for `<RecallButton />`, `<GatedScript />` and `<GatedFrame />` as `RecallButtonProps`, `GatedScriptProps` and `GatedFrameProps`.

  All three components already accepted these props; the types were simply declared inline and unexported, so there was no public name to reference when typing a wrapper component or a helper that forwards props. The three preset components (`CookieBanner`, `CookiePreferences`, `CookieOptOut`) have always exported theirs — this brings the remaining three into line.

  Additive only: no runtime behaviour changes and no existing import breaks.

- e2baba4: State a concrete removal timeline everywhere a deprecation promises one.

  The `builtInIntegrations` warning said "a future release" while the other two warnings committed to three release cycles. Every deprecation now says "after three release cycles" — the runtime warnings _and_ the `@deprecated` TSDoc on `mode: "offline"` and `builtInIntegrations`, which is what shows in an editor hover tooltip and had been left saying "a future release". Message and doc-comment text only — no behaviour change.

- e2baba4: Remove `buttonVariant` and `widgetPosition` from the README's theme example. Neither key was ever read by any component or stylesheet rule, and both have been removed from `ThemeConfig` in `@cookieyes/core`. Documentation only.
- e2baba4: Fix the "no runtime is registered" error and the "mounted more than once" warning to name `initCookieYes(...)`, the current API, instead of the deprecated `createCookieYes().mount()` builder they mistakenly still referenced. No behavior change — message text only. If you grep your code or logs for the old wording, update to the new text (see [Troubleshooting](https://github.com/cookieyes/cookieyes/blob/main/apps/web/content/docs/troubleshooting.mdx)).
- Updated dependencies [ae888a9]
- Updated dependencies [e2baba4]
- Updated dependencies [e2baba4]
- Updated dependencies [e2baba4]
- Updated dependencies [e2baba4]
- Updated dependencies [e2baba4]
- Updated dependencies [e2baba4]
  - @cookieyes/core@0.5.0

## 0.5.0

### Minor Changes

- 53e5d9d: Add `@cookieyes/react/critical.css` — the paint-critical banner stylesheet

  `styles.css` is ~25 KB and styles every surface: banner, preferences dialog, opt-out flow,
  toggles, revisit widget, reload notice. If your bundler puts it in the critical path — what
  an app-root `import` normally does — the banner is already styled at first paint and you
  need nothing new.

  For anyone who would rather keep that 25 KB off the critical path, `critical.css` contains
  only the rules needed to render the banner (~1.6 KB gzipped). Inline it in `<head>` and load
  the full sheet without blocking render:

  ```html
  <style>
    /* contents of @cookieyes/react/critical.css */
  </style>
  <link
    rel="stylesheet"
    href="…/styles.css"
    media="print"
    onload="this.media='all'"
  />
  ```

  Every rule in it is byte-identical to the same rule in `styles.css`, enforced by a test, so
  the two can never disagree about how the banner looks. It is a supplement, not a
  replacement — keep importing `styles.css`, or the preferences dialog will be unstyled when a
  visitor opens it.

  Purely additive: `styles.css` is unchanged and existing setups need no edits.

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

- 80658c4: Fix the banner painting unstyled on first load, and replace its slide-in with a fade

  **The banner now looks right on the very first paint.** `cookieyes.css` referenced
  `var(--cy-primary)`, `var(--cy-bg)`, `var(--cy-text)` and the rest of the `--cy-*` tokens
  without declaring any of them — the values only arrived once `useThemeVars` ran after
  hydration. Until then the server-rendered banner painted with a transparent background,
  no border radius and the host page's font. The stylesheet now ships `:root` defaults (plus
  a `prefers-color-scheme: dark` block, matching the default `colorScheme: "system"`), so the
  banner is correctly styled before any JavaScript runs.

  Custom themes are unaffected: `useThemeVars` still applies your `theme` config to each
  component container via `element.style.setProperty`, which beats a `:root` rule — and it
  still uses the CSSOM rather than a generated `<style>` block, so strict `style-src` CSP
  support is unchanged.

  **The entry animation is now an opacity-only fade.** It was `cy-slide-up` — 0.5s, starting
  from `opacity: 0` and `translateY(40px)` — which left the banner effectively invisible for
  the first half-second after the page painted, and read as content sliding over the page.
  It is now `cy-fade-in 0.2s ease-out`, and the exit animation `cy-fade-out` no longer
  translates either. Neither keyframe set touches `transform` or any layout property, so
  layout shift stays at zero.

  If you were targeting `@keyframes cy-slide-up` or overriding `.cy-banner`'s `animation`
  in your own CSS, update it to `cy-fade-in`. `prefers-reduced-motion: reduce` continues to
  disable the animation entirely.

- 80658c4: The banner no longer fades in twice on slower devices

  The banner is server-rendered inline (React cannot server-render a portal), then moves into a
  `<body>` portal just after hydration so it can escape any transformed ancestor. That move replaces
  its DOM node, and the replacement re-ran the CSS entry animation.

  On a fast machine this was invisible: the swap lands inside the 200ms fade, so it reads as one
  continuous ramp. On a slow device it was not. Measured under 20× CPU throttling, hydration landed
  around a second in — long after the fade had finished — so the visitor watched a fully visible
  banner **disappear and fade in again**. Opacity dropped by 0.73–1.00 at the swap.

  `Banner.Root` now marks the re-parent, and the replacement keeps the banner visible instead of
  re-animating. Measured opacity drop after the change: 0.000, on both a fast machine and under 20×
  throttling.

  Unchanged: the banner still animates when it genuinely appears, including when it reappears after
  `resetConsent()`, and the exit fade still plays on accept/reject.

  If you override `.cy-banner`'s `animation` in your own CSS, note the new
  `.cy-banner-wrap[data-cy-entered] .cy-banner:not([data-leaving])` rule, which sets
  `animation: none` for the re-parent case only.

- 53e5d9d: Minify the shipped stylesheets

  `dist/styles.css` was copied verbatim from source, so consumers downloaded the source comments —
  and the source is deliberately heavily commented, because several rules encode non-obvious
  reasoning. The build now strips comments and collapses whitespace, taking `styles.css` from 4.80 KB
  to 3.68 KB gzipped.

  The transform is deliberately conservative — comment removal and whitespace collapsing only, no
  value shortening, no rule merging, no reordering — so it cannot change what the CSS means. Space
  after `:` is even left intact, since collapsing it is only safe inside a declaration and not in a
  selector. It is verified by tests asserting every declaration survives, braces stay balanced, and
  the constructs this sheet relies on (`calc()`, `color-mix()`, quoted font names, `:where()`,
  attribute selectors) come through unchanged.

  Net effect of this release on what an existing consumer downloads: **0.87 KB gzipped smaller**, with
  the SSR, first-paint and consent-isolation work included.

- Updated dependencies [95c56c9]
- Updated dependencies [e25dc2f]
- Updated dependencies [f4e54aa]
- Updated dependencies [73bd445]
- Updated dependencies [b436f2c]
  - @cookieyes/core@0.4.0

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
  - @cookieyes/core@0.3.0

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

- 8a9ea78: Fix the banner, dialogs, and theme colors breaking under a strict
  `style-src` Content Security Policy (e.g. `style-src 'self'`, with no
  `unsafe-inline` and no nonce):

  - The static stylesheet is now a real file, exposed as
    `@cookieyes/react/styles.css` — import it once per app. It no longer
    gets auto-injected as a `<style>` block, which is what a strict CSP
    blocked.
  - Theme colors from `.theme(...)` are applied via `element.style.setProperty(...)`
    instead of a generated `<style>` block, so custom colors and dark/light
    mode keep working under any `style-src` policy, with no nonce needed.
  - If some other style on the page is still blocked, a console warning
    now explains what happened instead of failing silently.
  - The CLI's scaffolded projects (`react` and `nextjs` flows) now include
    the required stylesheet import.

  **Action required:** add `import "@cookieyes/react/styles.css";` once in
  your app (wherever you mount `<CookieYesRoot />`) — without it, the
  banner and dialogs render unstyled.

- 10c922e: Add `mode: "cookie-only"` as the clearer, self-explanatory replacement for `mode: "offline"`.

  Both values behave identically today. `"offline"` is now marked `@deprecated` in
  TypeScript (shows as struck-through in editor autocomplete) and logs a one-time,
  per-page-load console warning pointing to `"cookie-only"`. `"offline"` will be
  removed 3 releases from now; there is no urgency to migrate today, but new
  code and docs should use `"cookie-only"`.

  The CLI (`@cookieyes/cli init`) now scaffolds new projects with `"cookie-only"`
  by default.

  ```diff
   createCookieYes()
  -  .mode("offline")
  +  .mode("cookie-only")
     .mount();
  ```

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

- 19fe0ac: Fix keyboard/focus-management and screen-reader gaps in `<CookieBanner />`,
  `<CookiePreferences />`, and `<CookieOptOut />`:

  - Opening `<CookiePreferences />` or `<CookieOptOut />` now moves focus into
    the dialog automatically; closing it (Save, Cancel, or `Esc`) now returns
    focus to whichever control opened it — including when that control was the
    banner or the recall button, both of which remount when the dialog closes.
  - The Preferences category toggles (`role="switch"`) now have a real
    accessible name — previously an `aria-label`-less switch, announced by
    screen readers with no indication of which category it controlled.
  - The banner is now announced by screen readers when it first appears, via
    an `aria-live="assertive"` announcer that's rendered independently of the
    banner's own mount/hide cycle and populated after a short delay rather
    than immediately — a live-region update fired right at page-load time
    commonly gets dropped while the screen reader is still announcing the
    navigation itself.
  - The banner now portals to the front of `<body>` once mounted (still
    server-rendered inline first, so there's no change to first-paint/CLS
    behavior). Previously it rendered wherever `<CookieYesRoot>` was mounted —
    after the app's own content, per both the docs and the CLI's scaffold —
    which put it last in the page's reading order. A screen-reader or
    keyboard user couldn't reach it without stepping through the entire page
    first; now it's reachable within the first Tab/swipe.
  - All entrance/exit animations (banner, dialogs, recall button) now respect
    `prefers-reduced-motion: reduce` — same end state, no motion.
  - Adds automated `axe-core` accessibility tests for the banner and both
    dialogs, and documents the keyboard/focus contract and a scoped
    accessibility posture statement in the README.

  No public API changes — this is behavior/bug fixes to existing components.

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

- Updated dependencies [18bec21]
- Updated dependencies [e43f502]
- Updated dependencies [364051f]
- Updated dependencies [10c922e]
- Updated dependencies [8de8b3c]
- Updated dependencies [2971d7d]
- Updated dependencies [8fdea17]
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
  - @cookieyes/core@0.1.1
