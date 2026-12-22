# @cookieyes/scripts

## 0.8.0

### Minor Changes

- 9824586: New integration: a Cloudflare Zaraz consent bridge, so the CookieYes banner is the one place visitors choose and Zaraz follows it.

  **What changed.** Add `...cloudflareZaraz({ purposes })` to `integrations`, with the Zaraz purpose IDs each category allows, for example `{ analytics: ["AbCd"] }`. It returns one integration per category, so spread it into the list. It sets no cookie of its own, and adds no script unless `loadMode: "after-consent"` is set. When Zaraz's consent API is ready, a listed purpose is on only while its category is granted and every other purpose is off; every consent change updates them, with no reload. `loadMode: "after-consent"` keeps Zaraz off the page until a listed category is granted. `googleConsentMode: true` sends Google's consent signals through Zaraz. With Zaraz's "Automatic Pageview Tracking" off, `sendPageview: true` sends the page view right after the purposes are set, so no tool gets it on an older choice kept in Zaraz's cookie. `replayQueuedEvents: true` sends the page views Zaraz held back when a category is granted. `onReady` runs after the first update. A purpose changed outside CookieYes, such as in Zaraz's own pop-up, is put back. In development, it warns about IDs that are not Zaraz purposes, purposes in no category, a missing Zaraz and Zaraz's own consent pop-up, which it hides. Switch on Consent Management in Zaraz and give every tool a purpose: Zaraz runs a tool without one regardless of consent.

- 72b6302: New integration: Crisp chat, which loads nothing and sets no cookie until the visitor grants the functional category.

  **What changed.** Add `crisp({ websiteId })` to `integrations`. With `loadMode: "on-open"`, Crisp loads only on the first `crispOpen()` call, so a visitor who never opens the chat sends nothing to Crisp. `crispOpen()` returns `false` without consent, so your own "Chat with us" button can open the preferences dialog instead. `crispIdentify({ email, nickname, tokenId })` passes who the visitor is, keeping the details in memory until Crisp is ready, and `crispReset()` clears them on logout. `crispEvent()`, `crispShow()`, `crispHide()` and `crispClose()` do nothing without consent. Options cover the language, the cookie's domain and lifetime, session merge, safe mode and the full-view settings. Remove Crisp's own chatbox code from your pages first.

  **Withdrawal and Crisp's widget.** Crisp cannot be unloaded. On withdrawal the integration closes and hides the chat, replaces `window.$crisp` with an empty queue and deletes Crisp's cookies and storage. Crisp's connection stays open and reports page changes until the next page load; `reloadOnRevoke: true` reloads the page at once. Accepting again on the same page shows the same chat, without loading it twice.

- c7afc72: New integration: X (Twitter) Pixel, which loads nothing and sets no cookie until the visitor grants advertising consent.

  **What changed.** Add `xPixel({ pixelId })` to `integrations`, or pass an array of ids for several pixels. On grant it loads X's `uwt.js`, which records the first site visit. Send events with `xTrack("tw-o1abc-od4xm", { value, currency, conversion_id })`; it does nothing without consent, and it lowercases an email before X hashes it. X does not count route changes by itself, so in a single-page app send a page view event with `xTrack` on each one. Restricted Data Use is on for CCPA visitors; `limitedDataUse` forces it on or off. `hidePageLocation: true` sends no page address. Remove X's own base code and older Twitter tags from your pages first: two copies count every visit twice.

  **Withdrawal and X's script.** X has no consent switch and its script cannot be unloaded. On withdrawal the integration replaces `window.twq` with an empty function and deletes the pixel's cookies, then deletes them again whenever the page is hidden or left, because the script writes them again. Until the next page load the script can still send its own page-leave and dataLayer events, with hashes of contact details typed into forms unless Restricted Data Use is on; `reloadOnRevoke: true` reloads the page at once. Accepting again on the same page puts the pixel back without loading it twice.

## 0.7.0

### Minor Changes

- d80916b: New integration: Amplitude Analytics, which loads nothing and sets no cookie until the visitor grants analytics consent.

  **What changed.** Add `amplitudeAnalytics({ apiKey })` to `integrations`. On grant it loads Amplitude's Browser SDK 2.52.0 from Amplitude's CDN with an integrity check, or your own `@amplitude/analytics-browser` through `npm: () => import("@amplitude/analytics-browser")`, and calls `init` for you. `region: "eu"` sends to Amplitude's EU data center, `serverUrl` to a proxy, and `initOptions` passes Amplitude's own settings. Add Session Replay or other Amplitude plugins with `plugins`. Send calls with `amplitudeTrack()`, `amplitudeIdentify()`, `amplitudeSetUserId()` and `amplitudeReset()`; they do nothing without consent. Remove Amplitude's own snippet and `init()` call from your pages first: two copies count every event twice.

  **Withdrawal stops Amplitude without a reload.** Amplitude is opted out, its automatic tracking and your plugins are removed, and its `AMP_` cookies, local and session storage and IndexedDB data are deleted. Events Amplitude had already queued are still sent. Accepting again on the same page starts a new anonymous identity without loading Amplitude twice; its automatic tracking returns on the next page load. `reloadOnRevoke: true` reloads the page instead.

  **Stale data is not reused.** Unless Amplitude's record in the browser shows a visitor tracked with consent, everything Amplitude left there, its unsent events and device ID included, is deleted before it starts.

- d883f7d: New integration: Plausible Analytics, which loads nothing and sends nothing until the visitor grants analytics consent.

  **What changed.** Add `plausibleAnalytics({ scriptId })` to `integrations`, with the `pa-…` id from your Plausible snippet. To use Plausible's npm package instead, pass `npm: () => import("@plausible-analytics/tracker")` and your site's `domain`: the package is then downloaded only after consent, and the integration calls its `init` once. `scriptUrl` and `endpoint` cover a proxy or self-hosted Plausible, and Plausible's own `init` options are passed through; your own `transformRequest` runs after the consent check. Send custom events with `plausibleEvent("Signup", { props: { plan: "pro" } })`; it does nothing without consent. If Plausible's own snippet is still on the page, the integration does not start and says so in the console. `@cookieyes/scripts` gets no new dependency.

  **Withdrawal stops Plausible without a reload, time on page included.** Every event is dropped, and Plausible's scroll-depth and time-on-page reporting ends for the page after one last event for the time before the withdrawal. Accepting again on the same page counts the next page view.

- 4405b55: New integration: Reddit Pixel, which loads nothing and sets no cookie until the visitor grants advertising consent.

  **What changed.** Add `redditPixel({ pixelId })` to `integrations`. On grant it loads Reddit's `pixel.js` and counts the first page visit; `autoPageVisit: false` turns that off. Send events with `redditTrack("Purchase", { value, currency })`; it does nothing without consent. Reddit does not count route changes by itself, so in a single-page app call `redditTrack("PageVisit")` on each one. Limited Data Use is on for CCPA visitors, with the country and state when the region is known; `limitedDataUse` forces it on or off. Remove Reddit's own base code from your pages first: two copies count every page visit twice.

  **Withdrawal stops Reddit without a reload.** Reddit has no consent switch, so the integration turns Reddit's cookies off, replaces `window.rdt` with an empty function, and deletes the pixel's cookies and session storage. Reddit's leftover code can log errors in the console until the next page load; `reloadOnRevoke: true` reloads the page instead. Accepting again on the same page puts the pixel back without loading it twice.

- 977ae94: New integration: Sentry, which sends error reports, tracing and Session Replay only with the visitor's consent.

  **What changed.** You keep your own `Sentry.init` and pass its options through `sentryOptions(options, { onReject })`, then add `sentry()` and `sentryReplay()` to `integrations`. Error reports, breadcrumbs, logs, metrics, tracing with its request headers, and sessions (Release Health) wait for the performance category. Session Replay waits for performance and analytics, then starts the `replayIntegration()` from your options with your sample rates. A visitor who consented on an earlier page is read from the consent cookie, so errors from the first moment of the page are kept. It works with Sentry 10.67 and later, including 11, and the docs show the start file for each framework. `@cookieyes/scripts` gets no new dependency.

  **`onReject` is required.** `"stop"` sends nothing without consent. `"minimal"` sends error reports without the user, IP address, cookies, headers, query string and breadcrumbs; Sentry keeps these minimal settings for the rest of a page where the visitor accepts. A missing value warns and acts as `"stop"`.

  **Withdrawal stops Sentry without a reload.** Everything stops at once, and Session Replay stops without sending what it has not uploaded; accepting again starts a new replay. With `"minimal"`, stripped error reports go on, except on a page that started with consent, where reports stop until the next page.

  **Custom categories.** Give `sentryOptions()` the same `categories` as CookieYes, and the same `category` and `replayCategory` as `sentry()` and `sentryReplay()`. In development the console warns when the two sides differ.

- 40ae1a1: New integration: Vercel Speed Insights, which sends nothing until the visitor grants performance consent.

  **What changed.** You keep Vercel's own `@vercel/speed-insights` package and start it only after consent. Add `vercelSpeedInsights()` to `integrations` and pass `speedInsightsBeforeSend` as Vercel's `beforeSend`. It returns each report while the visitor has granted the performance category and `null` otherwise, so Vercel drops it. Pass `category` to use another category. `@cookieyes/scripts` gets no new dependency.

  **After a withdrawal, nothing more is sent from that page.** Vercel's script cannot be unloaded and keeps what it measured while consent was off, so `speedInsightsBeforeSend` drops every report until the next full page load, even if the visitor accepts again.

  **The page where the visitor accepts is reported too.** Vercel measures from the start of the page, so it also reports how fast that page loaded and how quickly it answered the first and slow clicks or key presses made before accepting. It never sends what was typed.

  **Wait for `integrationsReady` before starting Vercel.** Without it, a returning visitor's first reports can be dropped. The docs show the code for each framework, and how to keep your own `beforeSend`: `(data) => speedInsightsBeforeSend(data) && redact(data)`.

## 0.6.0

### Minor Changes

- a87abfa: New integration: the LinkedIn Insight Tag, loaded only after advertising consent, with conversions that follow consent.

  **What changed.** `linkedinInsight({ partnerId })` loads LinkedIn's Insight Tag after the visitor grants the advertising category. Nothing is on the page before that: no script, no `lintrk`, no partner ID, nothing stored. LinkedIn offers no supported way to switch its tag off, so on withdrawal `window.lintrk` is replaced by a function that drops calls, the partner ID and the visitor's hashed email are cleared, and `li_adsId`, `li_hem`, `li_fat_id` and `li_giant` are deleted. A re-grant on the same page puts `lintrk` and the partner ID back; the script is never loaded twice.

  **Set `reloadOnRevoke: true`.** The tag's own page-visit, click and time-on-page reports go on until the next page load, without your partner ID or the visitor's email, but with the ad click ID if the visit came from a LinkedIn ad. `reloadOnRevoke: true` reloads the page on withdrawal so they stop at once; to let the visitor choose, register the tag for the reload notice instead.

  **Conversions.** `linkedinTrack(conversionId, { eventId })` sends a conversion, with `eventId` as `event_id` for de-duplication with the Conversions API, and `linkedinSetUserData({ email })` passes an email for enhanced matching, which LinkedIn's script hashes in the browser. Both do nothing before consent and after a withdrawal. The `eventId` option sets the event ID of the page-load request.

- e098796: New integration: Vercel Web Analytics, which sends nothing until the visitor grants analytics consent.

  **What changed.** You keep Vercel's own `@vercel/analytics` package and start it only after consent. Add `vercelAnalytics()` to `integrations` and pass `vercelBeforeSend` as Vercel's `beforeSend`. It returns each event while the visitor has granted the analytics category and `null` otherwise, so Vercel drops it. Vercel's script cannot be unloaded, so after a withdrawal every later page view and custom event is dropped, with no reload. A re-grant sends again. `@cookieyes/scripts` gets no new dependency.

  **Wait for `integrationsReady` before starting Vercel.** Without it, a returning visitor's first page view can be dropped. The docs show the code for each framework, and how to keep your own `beforeSend`: `(event) => vercelBeforeSend(event) && redact(event)`.

## 0.5.1

### Patch Changes

- Updated dependencies [1941208]
- Updated dependencies [ba0ecf5]
- Updated dependencies [19dbc91]
  - @cookieyes/core@0.15.0

## 0.5.0

### Minor Changes

- 106f75a: The SDK is now licensed under the Apache License 2.0. You can still use, change, bundle and sell it in open or closed source products, as before.

  **What changes for you.** Keep the `LICENSE` file with any copy you redistribute, and mark the files you change. Apache 2.0 also gives you an explicit patent licence from every contributor, and it does not grant use of the CookieYes name or logo.

  **Earlier versions stay MIT.** Every version published before this one remains under the MIT licence.

### Patch Changes

- Updated dependencies [106f75a]
  - @cookieyes/core@0.14.0

## 0.4.0

### Minor Changes

- 5aa1f9a: Matomo now loads only after analytics consent, stops at once when consent is withdrawn, and can count visits without cookies until the visitor decides.

  **New: `matomoAnalytics({ matomoUrl, siteId })`.** Pass the values from your Matomo snippet and remove that snippet from your page. In the default `"consent"` mode nothing loads until the visitor grants `analytics`. On withdrawal Matomo stops sending and its `_pk_*` cookies are deleted, with no page reload; accepting again resumes on the same page.

  **`consentMode: "cookieless-first"`.** Matomo loads for every visitor and counts visits without cookies. Consent only switches cookies on; withdrawal deletes them and tracking continues cookie-free. Cookie-free tracking still sends the visitor's IP address and browser details, so whether it needs consent is your decision.

  **New: `matomoEvent()` and `matomoPageView()`.** They do nothing until Matomo is loaded. Single-page apps call `matomoPageView()` on every route change, because Matomo counts only the first page by itself.

  **Matomo's own consent cookies are cleared.** Visitors who still carry `mtm_consent` or `mtm_consent_removed` from an earlier setup, such as Matomo's CookieYes guide, start from CookieYes's record of consent.

- 4c587b8: New integration: Microsoft Advertising UET, consent-gated, with Microsoft's consent signal.

  **What changed.** `microsoftUet({ tagId })` loads the UET tag after the visitor grants the advertising category, with `consent default granted` pushed before the tag starts. On withdrawal it pushes `consent update denied`, silences the running tag, sets Microsoft's `_uetmsdns` cookie so the next page load sends nothing either, and deletes the `_uet*` cookies and their localStorage copies. No reload, and the tag is never loaded twice. A visitor whose region resolves to CCPA gets the `_uetmsdns` cookie in the denied state, the same way Meta Pixel gets Limited Data Use; `restrictDataSharing` forces it on or off.

  `consentMode: "advanced"` is Microsoft's recommended setup instead: the tag loads on every page with consent denied by default and sends cookieless beacons before any decision. `uetEvent()` sends a custom event and `uetPageLoad()` a page load; both do nothing until UET is on the page.

- 4fba396: New integration: Mixpanel, consent-gated, with Mixpanel's own opt-in and opt-out.

  **What changed.** `mixpanel({ token })` loads Mixpanel after the visitor grants the analytics category: nothing is on the page before that. On withdrawal it stops Mixpanel's batching, calls `opt_out_tracking()`, which drops unsent events and deletes Mixpanel's cookie, and removes the localStorage record and queues, the tab ids and Mixpanel's IndexedDB database. The script stays on the page, because a second copy would count every page view twice; a re-grant calls `reset()` for a fresh identity and then `opt_in_tracking()`. `deleteProfileOnWithdraw` (default `true`, Mixpanel's own) also deletes an identified user's profile on withdrawal. `region` sets the EU or India host, `trackPageViews` defaults to `"url-with-path"` so route changes count, and `initOptions` passes Mixpanel's own settings through.

  `onReject: "silence"` loads Mixpanel opted out on every page instead, for sites whose code calls Mixpanel everywhere or uses its feature flags. `mixpanelSync()` keeps a Mixpanel you load yourself in sync with consent. `mixpanelTrack()`, `mixpanelIdentify()`, `mixpanelPeopleSet()`, `mixpanelRegister()` and `mixpanelReset()` do nothing before consent and while it is withdrawn.

- 3748ed4: New integration: TikTok Pixel, consent-gated, with TikTok's consent signal.

  **What changed.** `tiktokPixel({ pixelId })` loads the TikTok Pixel after the visitor grants the advertising category, with `ttq.grantConsent()` queued before the script loads. Nothing is on the page before that: no script, no `ttq`, no cookie. On withdrawal it calls `ttq.revokeConsent()`, which makes the pixel drop every later page view and event, and `ttq.disableCookie()`, which has TikTok's server expire its third-party `_ttp` cookie, then deletes the pixel's first-party cookies and sessionStorage keys. No reload, and the pixel is never loaded twice. A visitor whose region resolves to CCPA gets the pixel with `limited_data_use: true`, the same way Meta Pixel gets Limited Data Use; `limitedDataUse` forces it on or off.

  `tiktokTrack()`, `tiktokPage()` and `tiktokIdentify()` send events, page views and a logged-in visitor's details; all three do nothing before consent and while it is withdrawn. Standard event names are typed, custom names still work, and `eventId` is sent as `event_id` for de-duplication with the Events API.

## 0.3.1

### Patch Changes

- Updated dependencies [0708d84]
- Updated dependencies [2aee204]
  - @cookieyes/core@0.13.0

## 0.3.0

### Minor Changes

- 5a09e7a: Ahrefs Web Analytics now loads only after analytics consent, with one line of configuration.

  **New: `ahrefsAnalytics({ key })`.** Pass the `data-key` value from your Ahrefs snippet, and remove that snippet from your page. Nothing loads until the visitor grants `analytics`. When consent is withdrawn, Ahrefs stops sending page views, link clicks, form submits and custom events at once, with no reload, and starts again on re-grant.

  **Your own domain.** `scriptUrl` and `apiUrl` load the script and send events through a proxy on your domain, so fewer visits are lost to ad blockers.

  **Loading without consent.** `requireConsent: false` loads Ahrefs straight away and ignores consent. Use it only if your own legal advice says cookie-free analytics needs no consent on your site. The default waits for consent.

  Send events with `safeCall("AhrefsAnalytics", "sendEvent", "signup")`, which does nothing before consent.

- 4d1deaa: Hotjar now loads only after analytics consent, and its cookies are deleted when consent is withdrawn.

  **New: `hotjar({ siteId })`.** Pass the `hjid` value from your Hotjar snippet, and remove that snippet from your page. Nothing loads, and nothing is queued, until the visitor grants `analytics`. On withdrawal, every `_hj*` cookie, Hotjar's storage and its widgets are removed.

  **Recommended: `reloadOnRevoke: true`.** Hotjar has no stop command, so it keeps recording until the page reloads, even after consent is withdrawn. This option reloads the page at once. It is off by default; without it, Hotjar stops on the next page load.

  **New: `hotjarEvent()`, `hotjarIdentify()` and `hotjarStateChange()`.** They send to Hotjar only while consent is granted. Calls made before consent are dropped, not sent later.

## 0.2.9

### Patch Changes

- Updated dependencies [1e7e84a]
  - @cookieyes/core@0.12.0

## 0.2.8

### Patch Changes

- Updated dependencies [6378e32]
  - @cookieyes/core@0.11.2

## 0.2.7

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

## 0.2.6

### Patch Changes

- 085d370: The SDK now reports what it is doing in development, so the new `@cookieyes/devtools` panel can show it. Production builds are unchanged.

  **What is reported.** Consent saves, integration status changes, requests the network blocker stops, Google Consent Mode updates, the region decision, and every script or iframe the SDK manages (`registerScript`, `GatedScript`, `GatedFrame` and the `@cookieyes/scripts` integrations). The reports go onto a global array that the panel reads, the same way a page reads `window.dataLayer`. Every report is guarded by `process.env.NODE_ENV`, so a production build removes it.

  **New: force a region in development.** `resolveRegion()` takes an optional third argument, a region code to use instead of detection, and `RegionDecision.source` can now be `"forced"`. Without the argument it behaves exactly as before. `CookieYesProvider` accepts a `forcedRegion` prop, and `@cookieyes/nextjs/server` adds `getServerRegion()`. It returns the region from the request's geo headers, the header that supplied it, the GPC signal and any devtools override, so a server-rendered banner follows a forced region. Production builds ignore overrides.

- 8d7036c: The README on npm now opens with the CookieYes banner, like the other packages.

  Documentation only; no behaviour change.

- Updated dependencies [085d370]
  - @cookieyes/core@0.11.0

## 0.2.5

### Patch Changes

- Updated dependencies [60ed1c0]
  - @cookieyes/core@0.10.0

## 0.2.4

### Patch Changes

- 8459865: The READMEs now link to the documentation site, [developers.cookieyes.com](https://developers.cookieyes.com). Their "Docs", "Configuration" and "Which API should I use?" links pointed at Markdown files on GitHub that had moved, so they no longer opened anything; they now open the matching page on the site, for the package's own framework. No code change.
- Updated dependencies [a193f0a]
- Updated dependencies [8459865]
  - @cookieyes/core@0.9.0

## 0.2.3

### Patch Changes

- Updated dependencies [2b49a75]
  - @cookieyes/core@0.8.0

## 0.2.2

### Patch Changes

- Updated dependencies [ab8b82e]
  - @cookieyes/core@0.7.0

## 0.2.1

### Patch Changes

- Updated dependencies [5de25ea]
- Updated dependencies [794b194]
- Updated dependencies [b3605d0]
  - @cookieyes/core@0.6.0

## 0.2.0

### Minor Changes

- af924c0: Add PostHog and Microsoft Clarity integrations.

  - **`posthog()` / `posthogSync()`** — PostHog (`posthog-js`), consent-gated. `posthog()` loads it from a project API key; `posthogSync()` keeps consent in sync with a PostHog you already load yourself. A **required** `onReject` choice, no default: `"stop"` (loads after consent; removes the script and clears `ph_<key>_posthog` + the opt-out preference on withdrawal) or `"anonymous"` (loads immediately and counts visits cookie-free via `cookieless_mode`, opting in/out on consent change). `region: "us" | "eu"` or a custom `apiHost` for self-hosted/reverse-proxied setups. Consent is driven only by CookieYes's own record, never PostHog's `has_opted_*` check.
  - **`clarity()`** — Microsoft Clarity (session recording + heatmaps), consent-gated. Loads after consent and drives Clarity's Consent v2 API — granted on consent, denied on withdrawal (`onRevoke: "silence"`); Clarity then deletes its own `_clck` / `_clsk` cookies and keeps running cookie-free, rather than being torn off the page. Requires Consent Mode on in the Clarity project.

### Patch Changes

- Updated dependencies [ae888a9]
- Updated dependencies [e2baba4]
- Updated dependencies [e2baba4]
- Updated dependencies [e2baba4]
- Updated dependencies [e2baba4]
- Updated dependencies [e2baba4]
- Updated dependencies [e2baba4]
  - @cookieyes/core@0.5.0

## 0.1.1

### Patch Changes

- Fix an unusable `@cookieyes/core` dependency. 0.0.0 and 0.1.0 were published with
  `"@cookieyes/core": "workspace:*"` — pnpm's workspace protocol, which npm and yarn
  cannot resolve, so installing this package failed with `EUNSUPPORTEDPROTOCOL`. Both
  are deprecated; use 0.1.1 or later.

## 0.1.0

### Minor Changes

- 73bd445: Add consent-gated third-party integrations.

  - New **`@cookieyes/scripts`** package with ready-made presets — Segment, Meta Pixel, and Google (GA4, Ads, and Tag Manager via Consent Mode) — plus a `customScript` helper for any other tag. Pass them to the `integrations` config: `initCookieYes({ integrations: [segment({ writeKey })] })`. Google products share one `gtag.js`/dataLayer, so `ga4()` + `googleAds()` compose without loading the library twice.
  - For Google, **`@cookieyes/nextjs/server`** exports `<GoogleConsentMode />` — the deny-by-default snippet for the page `<head>` (also available as `googleConsentModeSnippet()` / `bootstrapGoogleConsentMode()` for non-Next apps), so a returning visitor's saved choice applies from first paint.
  - New generic integration engine in core. Each integration declares two things: `load` (`"immediately"` | `"afterConsent"`) and `onRevoke` (`"keep"` | `"remove"` | `"silence"`). The runtime loads it once its category is granted (or immediately for Google Consent Mode), and removes or silences it on withdrawal — reconciling on every consent change.
  - **Breaking rename.** The old `integrations` field — built-in vendor stop-handlers such as `{ vendor: "meta" }` — is **renamed to `builtInIntegrations`**, because the `integrations` name now takes the new presets. **Existing `integrations: [{ vendor: … }]` code will no longer work** as written — move those entries to `builtInIntegrations`. That field keeps working but is deprecated (logs a warning) and will be removed in a future release. If an old `{ vendor }` entry is left in `integrations`, the SDK skips it with a targeted warning pointing to `builtInIntegrations`, rather than failing silently.
  - The SDK warns if the same vendor is configured in both `integrations` and `builtInIntegrations`, which would load it twice (e.g. a double-counted Meta pixel).

### Patch Changes

- Updated dependencies [95c56c9]
- Updated dependencies [e25dc2f]
- Updated dependencies [f4e54aa]
- Updated dependencies [73bd445]
- Updated dependencies [b436f2c]
  - @cookieyes/core@0.4.0
