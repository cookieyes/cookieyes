# @cookieyes/core

## 0.15.0

### Minor Changes

- 1941208: You can now build the address of a Google Maps Embed API map with one function, instead of writing it by hand.

  **New: `googleMapsEmbedUrl()`.** Exported from `@cookieyes/core`. Give it the `mode` (`place`, `search`, `view`, `directions` or `streetview`), what Google requires for that mode (`q`, `center`, `origin` and `destination`, or `location` or `pano`), your API `key`, and optional map `params`, which are added to the address as given. It returns the address for an iframe's `src` or `data-cy-src`. A map copied from Google Maps with "Share, Embed a map" needs no key and no helper.

  ```ts
  googleMapsEmbedUrl({
    mode: "place",
    q: "Space Needle, Seattle",
    key: "YOUR_KEY",
  });
  // "https://www.google.com/maps/embed/v1/place?key=YOUR_KEY&q=Space+Needle%2C+Seattle"
  ```

- ba0ecf5: You can now build the address of a YouTube embed with one function, instead of writing it by hand.

  **New: `youTubeEmbedUrl()`.** Exported from `@cookieyes/core`. Give it a `videoId` (a video or a Short) or a `playlistId`, and optional player `params`, which are added to the address as given. It returns the address for an iframe's `src` or `data-cy-src`, on the privacy-enhanced `youtube-nocookie.com` unless you set `domain: "youtube.com"`.

  ```ts
  youTubeEmbedUrl({ videoId: "jNQXAC9IVRw", params: { start: 30 } });
  // "https://www.youtube-nocookie.com/embed/jNQXAC9IVRw?start=30"
  ```

- 19dbc91: `blockIframes()` now recognises Google Maps from the address, the way it already recognises YouTube and Vimeo.

  A marked iframe whose address is `google.com/maps/...`, a country domain such as `google.de/maps/...` or `google.co.uk/maps/...`, or `maps.google.com/...` gets a placeholder that names Google Maps and links Google's privacy policy, with no `data-cy-provider` or `data-cy-privacy-url` needed. Other Google addresses, such as reCAPTCHA, are not affected.

## 0.14.0

### Minor Changes

- 106f75a: The SDK is now licensed under the Apache License 2.0. You can still use, change, bundle and sell it in open or closed source products, as before.

  **What changes for you.** Keep the `LICENSE` file with any copy you redistribute, and mark the files you change. Apache 2.0 also gives you an explicit patent licence from every contributor, and it does not grant use of the CookieYes name or logo.

  **Earlier versions stay MIT.** Every version published before this one remains under the MIT licence.

## 0.13.0

### Minor Changes

- 2aee204: Each consent record now says which SDK build sent it and whether the visitor's browser sent Global Privacy Control, so a stored record carries more of the evidence you need to show what the visitor saw.

  **New: `sdkVersion` and `gpc` in the self-hosted payload.** `sdkVersion` is the version of `@cookieyes/core` that built the record. `gpc` is `true` when `navigator.globalPrivacyControl` was on at the moment of the decision, and `false` otherwise. Both are on `ConsentPayload` and are sent with every record. Neither is part of `recordId`, so a record still waiting in the retry queue from an earlier version keeps its id and is not stored twice.

  Measured with `pnpm size`: `@cookieyes/core` grows by 38 bytes of gzip.

### Patch Changes

- 0708d84: The network blocker compares hosts in linear time, so a host or rule domain ending in a long run of dots can no longer slow it down.

  **Fixed: trailing dots were removed with a regular expression that took quadratic time.** Matching still treats `example.com.` as `example.com`, exactly as before; only how the dots are removed changed.

  Measured with `pnpm size`: no change to `@cookieyes/core`'s bundles.

## 0.12.0

### Minor Changes

- 1e7e84a: Pages that run the SDK now identify it in the browser, so public technology scanners can recognise sites that use it.

  **New: `window.CookieYesSDK`.** When the SDK starts in the browser it sets `window.CookieYesSDK` to `{ version }`, the `@cookieyes/core` version. It is set on every page where the SDK starts, whether or not the banner shows, and with core alone, the React components or a headless UI. It holds the version only: nothing about your site, your configuration or your visitors. It is never set during server rendering, adds no DOM node and makes no network request. No configuration change is needed.

  Measured with `pnpm size`: 26 bytes more client JavaScript (gzip) for every setup.

## 0.11.2

### Patch Changes

- 6378e32: The network blocker now stops requests to a denied domain even when the hostname is written with a trailing dot.

  **What was wrong.** `https://www.google-analytics.com./collect` is the same host as `https://www.google-analytics.com/collect`, but the blocker compared hostnames as plain text, so the trailing-dot form did not match a `google-analytics.com` rule. A script on the page could send `fetch`, `XMLHttpRequest` or `navigator.sendBeacon` requests to a denied domain before consent.

  **What changed.** Trailing dots are removed from both the request hostname and the rule's `domain` before matching. A rule written as `google-analytics.com.` now matches too. Hosts that only start with the domain, such as `google-analytics.com.example.test`, are still not matched. No configuration change is needed.

## 0.11.1

### Patch Changes

- ab99460: TypeScript projects that load the SDK with `require` now get type declarations that match the CommonJS build.

  **What was wrong.** Every package shipped one `.d.ts` file for both `import` and `require`. The packages are `"type": "module"`, so TypeScript read that file as ESM even when it resolved the CommonJS build. Under `"moduleResolution": "node16"` or `"nodenext"` in a CommonJS project, that meant type errors or types that described the wrong module format.

  **What changed.** Each entry point now also ships a `.d.cts` declaration file, and every `exports` entry names its own `types` for `import` and for `require`. Projects using `import`, or a bundler, resolve exactly the same files as before. The JavaScript is unchanged.

  Measured with `pnpm size`: client JavaScript is unchanged.

- eba2cd3: The packages are smaller to install, and debugging into them works as before.

  **What changed.** Every sourcemap used to carry its own copy of the original source, once for the ESM build and again for the CommonJS build. The source now ships once, as the package's `src/` folder (tests excluded), and the sourcemaps point at it. Stack traces and debuggers show the same files and lines as before. Nothing resolves `src/` through `exports`, so imports are unchanged.

  Measured with `pnpm size`, together with the CommonJS type declarations in this release: client JavaScript is unchanged. The packed tarball of `@cookieyes/core` is now 140.52 KB (483.49 KB unpacked), `@cookieyes/react` 147.37 KB (501.13 KB) and `@cookieyes/nextjs` 32.28 KB (155.17 KB). A full install of `@cookieyes/nextjs` with its dependencies is 370.69 KB.

## 0.11.0

### Minor Changes

- 085d370: The SDK now reports what it is doing in development, so the new `@cookieyes/devtools` panel can show it. Production builds are unchanged.

  **What is reported.** Consent saves, integration status changes, requests the network blocker stops, Google Consent Mode updates, the region decision, and every script or iframe the SDK manages (`registerScript`, `GatedScript`, `GatedFrame` and the `@cookieyes/scripts` integrations). The reports go onto a global array that the panel reads, the same way a page reads `window.dataLayer`. Every report is guarded by `process.env.NODE_ENV`, so a production build removes it.

  **New: force a region in development.** `resolveRegion()` takes an optional third argument, a region code to use instead of detection, and `RegionDecision.source` can now be `"forced"`. Without the argument it behaves exactly as before. `CookieYesProvider` accepts a `forcedRegion` prop, and `@cookieyes/nextjs/server` adds `getServerRegion()`. It returns the region from the request's geo headers, the header that supplied it, the GPC signal and any devtools override, so a server-rendered banner follows a forced region. Production builds ignore overrides.

## 0.10.0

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

## 0.9.0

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

- 8459865: The READMEs now link to the documentation site, [developers.cookieyes.com](https://developers.cookieyes.com). Their "Docs", "Configuration" and "Which API should I use?" links pointed at Markdown files on GitHub that had moved, so they no longer opened anything; they now open the matching page on the site, for the package's own framework. No code change.

## 0.8.0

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

## 0.7.0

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

## 0.6.0

### Minor Changes

- 5de25ea: Load the integration runner on demand. It is the largest single subsystem in the package and does nothing unless `integrations` is configured, which most consumers never do. Measured with `pnpm size`: the compressed initial download drops **1.20 KB**, taking `@cookieyes/core` from 8.42 KB to **7.41 KB** over an empty Next.js app.

  **This is a deferral, not a deletion, and the size report says so.** `initial` falls by 1.20 KB; `total` rises by 0.42 KB, because the runner now ships as its own chunk plus the machinery to fetch it. Someone who configures integrations downloads slightly more in total, just not before first paint. Both numbers are budgeted separately from now on so a future change cannot look like a saving while only moving bytes around.

  **New: `integrationsReady`** on the runtime, a promise that resolves once configured integrations have been loaded and wired up. It resolves immediately when none are configured. This exists because the deferral is observable: for a short window after setup, `getIntegrations()` returns `[]` and no integration has been set up. Making that window awaitable is better than leaving it as a race — the two tests that caught this were asserting against a fixed `setTimeout(0)`, which the chunk load outruns, and a test that guesses a tick count passes or fails on machine speed.

  Consent gating is unaffected: an integration cannot run before its category is granted whether or not it has loaded yet. Nothing loads that would not have loaded.

  Two things were needed to make this work at all, and both are easy to get wrong:

  - `integrations.ts` is now a **separate build entry**. Without that, Rollup flattens the dynamic import back into the main chunk — the barrel in `index.ts` re-exports `runIntegrations`, which keeps the module statically reachable. The first attempt did exactly this and made `dist/index.js` 317 bytes _larger_ while emitting no second chunk.
  - Core exposes `_loadIntegrations()` (`@internal`) so `@cookieyes/react` can defer the same module without a static import of `runIntegrations`. A dynamic `import("@cookieyes/core")` from the adapter would pull the whole barrel and defeat the split.

  `runIntegrations`, `warnOverlappingVendors` and `warnUnknownCategories` remain exported from the package root; nothing is removed from the public API.

  One behaviour change to be aware of: the overlapping-vendor and unknown-category warnings are emitted when the chunk arrives rather than during setup, so they appear a tick later in the console.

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

### Patch Changes

- b3605d0: Stop shipping deprecation-warning text to visitors. The two warnings — `mode: "offline"` and the `builtInIntegrations` field — now return immediately when `process.env.NODE_ENV` is `"production"`, so a production bundler folds the check and drops the message strings as dead code. Measured with `pnpm size`: **224 bytes of gzip out of core**, 175 out of the interface layer.

  The warnings are unchanged in development, in tests, and anywhere `NODE_ENV` is not `production`. Nothing about who gets warned changes — a deprecation warning is for whoever is writing the integration, and a visitor can neither act on one nor see it.

  The guard is deliberately written as the bare literal `process.env.NODE_ENV === "production"` at the top of each function rather than hoisted into a shared constant, because that is the form bundlers recognise and replace. Two forms that read as equivalent were tried and measured first, and neither works: hoisting it into a file-level `const DEV` folds the constant but leaves every guarded body intact, and wrapping it as `typeof process === "undefined" || process.env.NODE_ENV !== "production"` stops the expression folding altogether — that version made core 10 bytes _larger_ and kept every warning string in the bundle. The behaviour is now asserted in `deprecations.test.ts`, since the source looks correct in all three cases and only measurement tells them apart.

  The consequence is that these functions need `process` to exist, which in practice means a bundler or Node. That is already true of every supported install path — the package advertises only `import`/`require` conditions and no browser-global build — and it is the same trade React makes for the same reason.

## 0.5.0

### Minor Changes

- e2baba4: Remove three configuration options that were declared in the public types but read by nothing: `consentCategories`, `theme.buttonVariant`, and `theme.widgetPosition`.

  None of the three ever had any effect. `consentCategories` was copied into the normalized config and then never consulted; `buttonVariant` and `widgetPosition` appeared only in the `ThemeConfig` declaration — no component, hook, or stylesheet rule read either. Because they were inert, **removing them changes no runtime behaviour**: code that set them behaved exactly as code that omitted them.

  TypeScript users who passed any of the three will now see a type error. The fix is to delete the property — there is no replacement, because there was never an implementation. For the two theme fields, the styling you may have been attempting is available through the `cy-*` classes and `--cy-*` custom properties; see the styling documentation.

  Also removes a dead `.cy-widget[data-pos="bottom-right"]` rule from the stylesheet. `RecallButton` always emits `data-pos="bottom-left"`, so the rule could never match. The recall widget's position is unchanged (bottom-left) and remains non-configurable.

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

- e2baba4: Make nine previously hardcoded English strings translatable. Until now a fully translated site still announced these in English to screen reader users, and showed English text inside an otherwise translated interface.

  The strings are: the visible "Always Active" label shown on a required category; the accessible names of the preferences dialog, the opt-out dialog and the floating recall button; both pieces of `<GatedFrame />`'s blocked-content placeholder; and the accessible names of the three close buttons — on the banner (rendered under CCPA), the preferences dialog and the opt-out dialog.

  The close buttons were the most consequential of the nine. Each renders only an `aria-hidden` icon, so the hardcoded English label was the button's entire accessible name — on a fully translated site, a screen reader still announced "Close".

  Nine keys are added to `TranslationMap` — `alwaysActive`, `preferencesDialogLabel`, `optOutDialogLabel`, `recallButtonLabel`, `bannerCloseLabel`, `preferencesCloseLabel`, `optOutCloseLabel`, and a `gatedFrame` group holding `placeholder` and `action` — and all five shipped languages (English, German, Spanish, French, Italian) supply them. `gatedFrame.placeholder` substitutes `{category}`, following the same placeholder convention as `optOut.successCountdown`'s `{seconds}`.

  The recall button's tooltip was a second, separate hardcoded copy of its label; it now reads the same key.

  Because the keys are required on `TranslationMap`, every shipped language must supply them — a missing translation is a build error rather than a silent English fallback. If you declare a full `TranslationMap` of your own you will need to add the nine keys; if you pass a partial object to `i18n.messages` (the usual case) nothing changes, and anything you omit still falls back to English.

### Patch Changes

- ae888a9: Give every documentation link a working destination.

  Three deprecation warnings previously gave a reader nowhere useful to go: the `mode: "offline"` rename and the `builtInIntegrations` warning carried no link at all, and the builder deprecation pointed at a raw Markdown file in the GitHub repository. All three now link to the [migration guide](https://github.com/cookieyes/cookieyes/blob/main/apps/web/content/docs/migration.mdx).

  The package READMEs linked to a repository copy of the "Which API should I use?" decision tree that had drifted out of date — it still told Next.js users to read server-side consent with `parseCookie()` from `@cookieyes/core`, when the correct API is `getServerConsent()` from `@cookieyes/nextjs/server`. Every README now links to the maintained copy, and the older repository copy is a pointer rather than a second source of truth.

  Links point at the documentation sources in this repository. They will move to the documentation site once it is published.

  Documentation links only; no behaviour or API changes.

- e2baba4: State a concrete removal timeline everywhere a deprecation promises one.

  The `builtInIntegrations` warning said "a future release" while the other two warnings committed to three release cycles. Every deprecation now says "after three release cycles" — the runtime warnings _and_ the `@deprecated` TSDoc on `mode: "offline"` and `builtInIntegrations`, which is what shows in an editor hover tooltip and had been left saying "a future release". Message and doc-comment text only — no behaviour change.

- e2baba4: `resetConsentRuntime()` now un-patches `fetch`, `XMLHttpRequest` and `navigator.sendBeacon` before dropping the runtime.

  The network blocker is a module-level singleton, and installing a second one while the first is active is a deliberate no-op. Because `resetConsentRuntime()` cleared the runtime without uninstalling the blocker, an application that reset and re-initialised was left in a state that looked correct and was not: the previously patched transports stayed in place, still consulting the **old** manager's committed-consent closure, while the new `initCookieYes()` call's `networkBlocker` rules were silently discarded. Nothing was logged.

  Only `@cookieyes/test`'s `resetConsentTestState()` uninstalled the blocker, so test suites were unaffected — this reached applications that call the public `resetConsentRuntime()` themselves, for example when tearing down and rebuilding consent on a route change.

  The uninstall is idempotent, so calling it when nothing was installed remains a no-op, and `resetConsentTestState()`'s existing uninstall-first ordering is unchanged.

## 0.4.0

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

- 95c56c9: A failing third-party tag can no longer strand the consent banner — or stop the SDK mounting

  Two ordering/isolation fixes on the consent path. Both address the same failure: side effects that
  run third-party code were able to throw before the SDK told anyone about the consent decision.

  **Accepting or rejecting.** `persist()` ran gated-script injection, integration stop handlers and
  the Google Consent Mode broadcast _before_ notifying subscribers. Two of those can throw for reasons
  outside this SDK's control — script injection touches the DOM, and the Consent Mode broadcast calls
  `dataLayer.push`, which Google Tag Manager replaces with its own function that runs
  customer-authored templates. When one threw, `notify()` never ran: the consent cookie recorded the
  visitor's choice, but the banner stayed on screen until the next page load. The click looked like it
  had done nothing.

  The decision is now committed (cookie written, categories committed) and broadcast to subscribers
  first, and each side effect afterwards is isolated, so no single failure can strand the banner or
  prevent the others from running.

  **Mounting.** The same broadcast also runs at load, inside `createConsentManager`, where it was
  likewise unguarded — so a throwing `dataLayer.push` propagated out of `initCookieYes` and the SDK
  never mounted at all. No banner, no consent prompt, caused by an unrelated broken tag. That call and
  the load-time stop-handler pass are now isolated too.

  Notes on observable behaviour:

  - `onConsentUpdate` still fires synchronously within the accept/reject call, as before.
  - The Consent Mode broadcast still happens in the same task as the click, so tags see the update
    immediately.
  - Consent-gated scripts are now injected just after subscribers are notified rather than just
    before. If you have a callback that inspected the DOM for an injected `<script>` synchronously
    inside a consent listener, it will no longer find it there.
  - This is not a latency change. Reordering work inside one task cannot make the browser paint
    sooner; measured click-to-visible-response is ~11ms either way.

- e25dc2f: Add `_clearScriptRegistry()` — an internal, test-only reset for the consent-gated script registry, mirroring the existing `_clearStopHandlers()`.

  The registry is module-level with no way to empty it, so a script registered in one test stayed registered for the next. It now clears both the registrations and the record of what was injected, removing the injected `<script>` elements from the document when there is one.

  Consumed by the new `@cookieyes/test` package to guarantee a clean slate per test.

  Also add `CORE_VERSION` — the version this build was produced from, injected at build time from `package.json` so it cannot drift from the manifest. `@cookieyes/test` reads it to warn when a project's test double and engine versions don't match, rather than silently testing against rules the project isn't shipping.

  Both exports are additive: no existing symbol or behaviour changes.

## 0.3.0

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

## 0.2.0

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

## 0.1.1

### Patch Changes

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
