<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/cookieyes/cookieyes/main/.github/assets/banner-dark.svg">
    <img src="https://raw.githubusercontent.com/cookieyes/cookieyes/main/.github/assets/banner-light.svg" alt="CookieYes Consent SDK" width="820">
  </picture>
</p>

<h1 align="center">@cookieyes/scripts</h1>

Ready-made, consent-gated third-party integrations for [CookieYes](https://github.com/cookieyes/cookieyes).
Guides for every integration: **[developers.cookieyes.com](https://developers.cookieyes.com/docs/nextjs/integrations)**.

Nothing loads until the visitor grants the matching consent category. When they
withdraw it, the script is removed or silenced — **no page reload**, nothing the
visitor was doing is lost.

```ts
import { initCookieYes } from "@cookieyes/react"; // or "@cookieyes/core"
import { segment } from "@cookieyes/scripts";

initCookieYes({
  mode: "cookie-only",
  integrations: [segment({ writeKey: "YOUR_WRITE_KEY" })],
});
```

Segment now loads only after the visitor grants `analytics`, and is fully
removed if they later withdraw it.

## Install

```bash
npm install @cookieyes/scripts
```

It works with either `@cookieyes/core` or `@cookieyes/react` — you pass the
presets to the `integrations` option of the same `initCookieYes(config)` you
already use.

## What's in the box

| Export | What it's for |
|---|---|
| `segment(config)` | Segment (`analytics.js`), gated behind consent. |
| `metaPixel(config)` | Meta Pixel (`fbq`), gated behind consent. |
| `ga4()` / `googleAds()` / `googleTagManager()` | Google via Consent Mode (GA4, Ads, GTM). |
| `posthog(config)` / `posthogSync(config)` | PostHog (`posthog-js`) — we load it, or sync consent with yours. |
| `clarity(config)` | Microsoft Clarity (session recording + heatmaps), consent-gated. |
| `ahrefsAnalytics(config)` | Ahrefs Web Analytics (cookie-free), consent-gated. |
| `hotjar(config)` | Hotjar (session recording, heatmaps, surveys), consent-gated. |
| `linkedinInsight(config)` | LinkedIn Insight Tag (conversion tracking), consent-gated. |
| `matomoAnalytics(config)` | Matomo (web analytics), consent-gated, with a cookie-free mode. |
| `microsoftUet(config)` | Microsoft Advertising UET (conversion tracking), consent-gated, with Microsoft's consent signal. |
| `tiktokPixel(config)` | TikTok Pixel (conversion tracking), consent-gated, with TikTok's consent calls. |
| `mixpanel(config)` / `mixpanelSync(config)` | Mixpanel (product analytics), consent-gated, with Mixpanel's own opt-in and opt-out. |
| `vercelAnalytics(config)` / `vercelBeforeSend` | Vercel Web Analytics (cookie-free): you keep `@vercel/analytics`, we drop its events without consent. |
| `vercelSpeedInsights(config)` / `speedInsightsBeforeSend` | Vercel Speed Insights (cookie-free): you keep `@vercel/speed-insights`, we drop its reports without consent. |
| `redditPixel(config)` | Reddit Pixel (conversion tracking), consent-gated, stopped on withdrawal without a reload. |
| `amplitudeAnalytics(config)` | Amplitude Analytics (product analytics), consent-gated, opted out and cleaned up on withdrawal without a reload. |
| `sentryOptions(options, settings)` / `sentry()` / `sentryReplay()` | Sentry (errors, tracing, Session Replay): you keep your `Sentry.init`, we gate what it sends on consent. |
| `plausibleAnalytics(config)` / `plausibleEvent` | Plausible Analytics (cookie-free), consent-gated, from its script or its npm package, stopped on withdrawal without a reload. |
| `xPixel(config)` / `xTrack` | X (Twitter) Pixel (conversion tracking), consent-gated; on withdrawal its calls stop and its cookies are deleted. |
| `crisp(config)` / `crispOpen` and helpers | Crisp chat, consent-gated, or loaded on the first open; hidden and cleaned up on withdrawal. |
| `cloudflareZaraz(config)` | Cloudflare Zaraz: keeps Zaraz's consent purposes in step with the visitor's choice, so the banner is the only consent pop-up. |
| `customScript(config)` | Gate any third-party `<script>` that has no dedicated preset. |
| `createQueue()` / `flushQueue()` | The queue/stub pattern most tracking scripts use, so early calls aren't lost. |

## How an integration behaves

Every integration is described by two plain choices:

- **`load`** — when it starts: `"afterConsent"` (only once its category is
  granted) or `"immediately"`.
- **`onRevoke`** — what happens when consent is withdrawn:

| `onRevoke` | On withdrawal | Use for |
|---|---|---|
| `"remove"` | Script removed, identifiers cleared. Re-loads on re-grant. | Trackers that must fully stop (Segment). |
| `"silence"` | Script stays, told to go quiet; resumes on re-grant. | Vendors with a quiet/resume API (Meta `fbq`). |
| `"keep"` | Nothing — the vendor manages its own consent signal. | Google Consent Mode. |

**The presets set these for you.** The correct mode is *vendor knowledge* — it
depends on how each vendor behaves, not on your app — so `segment()` locks it in
and you can't pick the wrong one. Only `customScript` lets you choose, because
only you know how your own script behaves.

### Custom categories

Every preset accepts a `category` to match your taxonomy. If you use a **custom
`categories` list** (not the built-in five), pass the matching id — e.g.
`segment({ writeKey, category: "stats" })`. A preset left on a default category
that doesn't exist in your taxonomy would wait for consent that never comes and
silently never load — so the SDK **warns** when it detects this.

## Presets

### `segment(config)`

```ts
segment({
  writeKey: "YOUR_WRITE_KEY", // required — public by design, safe in browser code
  category: "analytics",      // optional — the category that gates it (default "analytics")
  id: "segment",              // optional — only needed if you run more than one
});
```

- **`onRevoke: "remove"`** — on withdrawal the script and Segment's own
  identifiers (`ajs_anonymous_id`, `ajs_user_id`) are removed. Withdrawal really
  means "stop and wipe."
- Send events through `window.analytics` (`analytics.track(...)`,
  `analytics.identify(...)`); the snippet queues calls until the library loads.
  **But because `remove` deletes `window.analytics` on withdrawal, a later
  `analytics.track(...)` throws.** Use `safeCall` to call from anywhere without
  guarding — it's a no-op when Segment is gone (i.e. no consent), so it never
  throws and never tracks without consent:

  ```ts
  import { safeCall } from "@cookieyes/scripts";
  safeCall("analytics", "track", "Signup", { plan: "pro" });
  ```
- **Expected:** each re-grant starts a fresh Segment session, so Segment sends a
  new page view. That's normal Segment behaviour, not a double-count of your own
  tracked events.
- **Attach the consent choice to the profile** (if you want it in Segment): do it
  yourself on a consent change — `getCookieYes().manager.subscribe(...)` then
  `analytics.identify(id, { consent: {...} })`. We don't do it for you, so you
  control the traits and timing.
- **Account setting:** turn Segment's own consent/Consent-Management features
  **off** — this preset is the gate. Two consent layers fighting each other is the
  usual cause of "events don't show up."
- **Server-side boundary:** this is a browser package. It stops *client* tracking
  and clears client ids. It **cannot** delete data already sent to Segment —
  that's Segment's server-side deletion/suppression API (a secret key, your
  backend), out of scope here.

### `metaPixel(config)`

```ts
metaPixel({
  pixelId: "123456789",       // required — your Meta Pixel ID
  category: "advertisement",  // optional — the category that gates it (default "advertisement")
  id: "meta",                 // optional — only needed if you run more than one
  autoPageView: true,         // optional — send the first-page PageView (default true; false for SPAs)
  limitedDataUse: undefined,  // optional — omit to auto-enable for US opt-out (CCPA); true/false forces it
});
```

- **`onRevoke: "silence"`** — on withdrawal we call Meta's own
  `fbq('consent', 'revoke')` rather than removing the script, and clear Meta's
  `_fbp` / `_fbc` cookies (Meta's own revoke leaves them). A re-grant calls
  `fbq('consent', 'grant')`, so tracking resumes without re-downloading
  `fbevents.js`.
- Track events with `fbq(...)` as usual. Calls made after a revoke are held by
  Meta's consent mechanism and delivered if consent is re-granted — not dropped.
  To call before it has loaded, guard it: `window.fbq?.("track", "Purchase")`.
- **`autoPageView: false`** — turn off the automatic first-page `PageView` and
  send page views yourself (single-page apps).
- **`limitedDataUse`** — Meta's US privacy flag. Omit it and it's enabled
  automatically for a US opt-out (CCPA) visitor via the detected region; pass
  `true`/`false` to force it. It's sent before `init`, as Meta requires.
- **Server-side boundary:** browser-side event **deduplication with the
  Conversions API** (a shared `event_id` between the pixel and your server) needs
  a server sending matching events — out of scope for this browser package.

### Google — `ga4()`, `googleAds()`, `googleTagManager()`

Google works through **Consent Mode**, which is different from a gated script.
Every Google tag shares one `dataLayer`, and consent must **deny by default
before any tag runs and before `initCookieYes`** — then the SDK broadcasts the
visitor's real choice on top. That default belongs in the page `<head>`:

```tsx
// Next.js — app/layout.tsx
import { GoogleConsentMode } from "@cookieyes/nextjs/server";
<body><GoogleConsentMode />{children}</body>
```

For a non-Next app, paste the snippet in `<head>`, or call the runtime form
before `initCookieYes`:

```ts
import { googleConsentModeSnippet, bootstrapGoogleConsentMode } from "@cookieyes/scripts";

// (a) inline in <head>:  <script>${googleConsentModeSnippet()}</script>
// (b) or, before initCookieYes:
bootstrapGoogleConsentMode();
```

> **Why before init:** the SDK broadcasts the consent *update* once at startup.
> If the `dataLayer` and its deny-default aren't set yet, a returning visitor who
> consented last time would be stuck denied until they act again. The head
> snippet is what prevents that. If you skip it, the preset falls back to a
> deny-default and warns.

Then load the tags on the client — they're `load: "immediately"`,
`onRevoke: "keep"` (Consent Mode governs the gating, and the SDK broadcasts every
change):

```ts
import { ga4, googleAds, googleTagManager } from "@cookieyes/scripts";

initCookieYes({
  mode: "cookie-only",
  integrations: [
    ga4({ measurementId: "G-XXXXXXX" }),   // GA4
    googleAds({ conversionId: "AW-XXXXXXX" }), // Google Ads
    // or, if you manage tags through a container instead:
    // googleTagManager({ containerId: "GTM-XXXXXXX" }),
  ],
});
```

- **GA4 and Ads share one `gtag.js`** — loaded once, configured per product, so
  running both doesn't load the library twice.
- **GTM** loads the container; the tags inside it (GA4, Ads, …) are governed by
  the same Consent Mode signals — so use `googleTagManager()` *instead of*
  `ga4()`/`googleAds()` when those products live in your container.
- Each takes an optional `category` and `id` override.
- **`params`** on `ga4()`/`googleAds()` passes extra `gtag('config', …)` options —
  e.g. `ga4({ measurementId, params: { send_page_view: false } })` for a single-page
  app, or `{ debug_mode: true }` for DebugView.
- **`consentMode: "basic"`** loads the tag **only after** consent and **removes it
  on withdrawal** — so no tag and no cookieless pings whenever consent isn't given.
  Default `"advanced"` loads immediately and lets Google send cookieless pings
  while denied. (Basic removes the shared `gtag.js`, so use it for a single Google
  product per page; for several, prefer `"advanced"`.)
- **`restrictedDataProcessing`** on `googleAds()` — Google's US/California flag,
  the Ads counterpart of Meta's LDU. Omit it and it's on automatically for a US
  opt-out (CCPA) visitor; `true`/`false` forces it.
- **`urlPassthrough` / `adsDataRedaction`** on the Consent Mode options
  (`googleConsentModeSnippet` / `bootstrapGoogleConsentMode`) turn on Google's
  recommended ad-performance behaviour while `ad_storage` is denied. Off by default.
- **Don't run the same product twice:** if you load GA4/Ads *inside* your GTM
  container, use `googleTagManager()` alone — not also `ga4()`/`googleAds()` for
  the same id. The SDK **warns** if it sees a container and a standalone tag together.
- If a **custom taxonomy** maps more than one category to the same Google signal,
  set `googleConsentMatch: "all"` on `initCookieYes` to grant the signal only when
  *all* of them are granted (default is `"any"` — grant if any one is).
- **Server-side boundary:** a GTM **server container** or the Google Ads API run on
  your backend — out of scope for this browser package.

### `posthog(config)` / `posthogSync(config)`

PostHog makes you decide one thing up front, because it's a legal choice, not a
technical one: **what does rejecting consent mean?**

- **`onReject: "stop"`** — nothing loads until consent; on withdrawal PostHog and
  its data are removed. Reject means **no tracking at all**.
- **`onReject: "anonymous"`** — PostHog keeps **counting visits with no cookie** (a
  privacy-preserving server-side hash), and upgrades to normal cookie-based
  tracking only on Accept. Reject means **keep counting, without a cookie**.

`onReject` is **required** — there is no default. (A plain-JS caller who omits it
gets a console warning and falls back to the safe `"stop"`.)

**Which setup style?**

- **`posthog()`** — we load PostHog for you, from your project API key.
- **`posthogSync()`** — you already load and `init` PostHog yourself; we only keep
  consent in sync (`opt_in` / `opt_out`) and inject nothing. Initialise PostHog
  *before* `initCookieYes` runs, and **init it opted-out** so nothing is captured
  before consent — pass `opt_out_capturing_by_default: true` (stop-style; we opt in
  on grant) or `cookieless_mode: "on_reject"` (cookie-free / anonymous) in your own
  `init`. Otherwise PostHog captures with a cookie the moment it loads.

```ts
// (a) we load it for you:
import { posthog } from "@cookieyes/scripts";
initCookieYes({
  mode: "cookie-only",
  integrations: [
    posthog({
      apiKey: "phc_XXXXXXXX",  // required — public by design, safe in browser code
      onReject: "stop",        // required — "stop" or "anonymous"
      region: "us",            // optional — "us" (default) or "eu"; sets api_host
      // apiHost: "https://ph.example.com", // optional — self-hosted; overrides region
      category: "analytics",   // optional — the category that gates it (default "analytics")
    }),
  ],
});

// (b) you already load PostHog yourself:
import { posthogSync } from "@cookieyes/scripts";
initCookieYes({ mode: "cookie-only", integrations: [posthogSync()] });
```

- **Anonymous loads on page load, before the banner is answered.** To count
  cookie-free it must run right away — so a request carrying the visitor's IP
  reaches PostHog *before* any choice is made. **No cookie is ever set until
  Accept.** If that pre-consent request isn't acceptable for you, use `"stop"`.
- **Account setting (anonymous only, required):** turn on **Cookieless** in your
  PostHog project — *Settings → Web analytics → "Enable cookieless tracking"*. It
  lives in your own PostHog account, not in this code (same as Segment's own
  consent setting), and **anonymous mode does nothing without it**.
- **`region` / `apiHost`** — one value keeps everything aligned: `region: "eu"`
  sends data to the EU (`eu.i.posthog.com`); `apiHost` overrides it for a
  self-hosted or reverse-proxied PostHog.
- **Send events** with `posthog.capture(...)` as usual. In `"stop"` mode
  `window.posthog` isn't there before the first grant, so guard it —
  `safeCall("posthog", "capture", "Signup")` is a no-op until it loads and never
  throws.
- **Check consent with *our* record, never PostHog's.** PostHog's own "has this
  visitor decided?" check has a known bug that can report *yes* when nobody has —
  which has made real banners never show. Read consent from the SDK, not from
  `posthog.has_opted_in_capturing()`.
- **Honest limits:**
  - A consent change can make PostHog **count one visit as two** — it starts a new
    session when it switches cookie modes. This is a known PostHog behaviour, not a
    fault in the gating.
  - Cookie-free tracking is **not full compliance on its own** — you still need a
    lawful basis, clear wording, data-minimisation, IP handling, and a real
    deletion process.
- **Verify your reject choice** — the one thing worth checking directly. Reject in
  the banner and watch the Network tab + `document.cookie`:
  - `"stop"` → **no** requests to `*.posthog.com`, no `ph_` cookie.
  - `"anonymous"` → requests to `*.posthog.com` **continue**, but still **no `ph_`
    cookie** (`posthog.get_distinct_id()` is `"$posthog_cookieless"`).

### `clarity(config)`

Microsoft Clarity (session recording + heatmaps), consent-gated.

```ts
clarity({
  projectId: "abcd123xyz",   // required — the id in clarity.ms/tag/<id>
  category: "analytics",     // optional — the category that gates it (default "analytics")
  id: "clarity",             // optional — only needed if you run more than one
});
```

- **`onRevoke: "silence"`** — nothing loads until consent (`load: "afterConsent"`);
  on grant we call Clarity's Consent v2 API (cookies allowed), on withdrawal we
  call it with consent denied. Clarity then **deletes its own `_clck` / `_clsk`
  cookies** and keeps running **cookie-free** — the tag is not removed.
- **Required account setting:** in your Clarity project, turn the **Cookies** toggle
  **off** — *Settings → Setup → Advanced settings → Cookies*. That's Clarity's
  Consent Mode: it makes Clarity wait for consent instead of setting cookies on load.
  Otherwise this gate does nothing. (Auto-on for EEA/UK/CH visitors.) It lives in your
  own Clarity account, not in this code — same as PostHog's cookieless toggle.
- **Honest limit:** unlike Segment/Meta, Clarity **keeps sending** after a revoke —
  it goes cookie-free, not silent — so its network calls don't stop. That's Clarity's
  own behaviour, not a gating failure. If you need "load nothing at all," keeping
  `afterConsent` already means it never loads until consent is granted.
- **Session recording is higher-risk than ordinary analytics** — a recording can
  capture what a visitor typed, their screen, names, order totals. Consider gating it
  behind its **own** category (e.g. `clarity({ projectId, category: "session_recording" })`)
  rather than sharing the general analytics permission.
- **Hide sensitive content — mostly your job.** Clarity masks form fields and
  passwords by default, but **not** ordinary page text (names, totals, health/financial
  details). Mark those with Clarity's own attributes, especially on login, payment, and
  health pages:

  ```html
  <div data-clarity-mask="True"> <!-- never recorded: name, card, diagnosis --> …</div>
  <div data-clarity-unmask="true"> …safe to record… </div>
  ```
- **GPC** is handled by the SDK's consent flow, not here: under CCPA a Global Privacy
  Control signal opts the visitor out, so the gating category is denied and Clarity —
  being `afterConsent` — never loads. Under GDPR nothing loads until explicit consent
  anyway.
- **Send events** with `clarity(...)`; before the first grant it isn't on the page, so
  guard it: `window.clarity?.("event", "signup")`.
- **Good to state in your privacy notice:** Clarity keeps recordings ~30 days and
  aggregated heatmap data up to 13 months, and Microsoft has **enforced** consent for
  EU/UK/Swiss visitors since **31 October 2025**. See Microsoft's
  [Clarity consent docs](https://learn.microsoft.com/en-us/clarity/setup-and-installation/consent-mode)
  for the details.
- **Verify:** load the page (nothing should load pre-consent), Accept → `_clck`/`_clsk`
  appear, Reject → they're gone but Clarity keeps sending cookie-free.

### `ahrefsAnalytics(config)`

Ahrefs Web Analytics (cookie-free page views and events), consent-gated.

```ts
ahrefsAnalytics({
  key: "abc123xyz",        // required: the data-key value from the Ahrefs snippet
  scriptUrl: "https://example.com/stats/analytics.js", // optional: your own proxy
  apiUrl: "https://example.com/stats/event",           // optional: default /api/event on the scriptUrl origin
  requireConsent: true,    // optional: false loads at once and ignores consent (your legal call)
  category: "analytics",   // optional: the category that gates it (default "analytics")
  id: "ahrefs",            // optional: only needed if you run more than one
});
```

- **`onRevoke: "silence"`**: nothing loads until consent (`load: "afterConsent"`).
  Ahrefs has no stop command, and removing its tag does not stop its link, form and
  page-view listeners. But it reads `data-key` from its tag before every event and
  drops the event when the key is missing. So on withdrawal we remove the key, and
  nothing more is sent; on re-grant we put it back. No reload.
- **Cookie-free**: Ahrefs sets no cookies and uses no browser storage, so there is
  nothing to delete.
- **Proxy:** forward `/api/event` (or your `apiUrl`) and `/api/error` on the
  `scriptUrl` domain to the same paths on `analytics.ahrefs.com`.
- **`requireConsent: false`** loads Ahrefs straight away (`load: "immediately"`,
  `onRevoke: "keep"`). Whether cookie-free analytics needs consent is disputed, so
  this is for sites whose own legal advice says it does not.
- **Send events** with `safeCall("AhrefsAnalytics", "sendEvent", "signup")`: the
  global is absent before consent.
- **Testing:** Ahrefs sends nothing from `localhost` or from automated browsers. Test
  on a real domain.

### `hotjar(config)`

Hotjar (session recording, heatmaps, surveys), consent-gated.

```ts
hotjar({
  siteId: 1234567,         // required: the hjid value from the Hotjar snippet
  reloadOnRevoke: true,    // optional, recommended: reload on withdrawal (default false)
  snippetVersion: 6,       // optional: the hjsv value (default 6)
  scriptUrl: "https://example.com/hotjar.js", // optional: load Hotjar's script from elsewhere
  category: "analytics",   // optional: the category that gates it (default "analytics")
  id: "hotjar",            // optional: only needed if you run more than one
});
```

- **`onRevoke: "remove"`**: nothing loads, and nothing is queued, until consent
  (`load: "afterConsent"`). On withdrawal we delete every `_hj*` cookie (including
  on the parent domain), Hotjar's storage keys, its widgets and its script tags.
- **Hotjar has no stop command.** Tested live: it keeps recording after its cookies,
  storage and tags are gone, and `hj.optOut` does not stop it either. Only a page
  load does. **Set `reloadOnRevoke: true`** to reload at once; otherwise recording
  stops on the next page load, and in a single-page app Hotjar may set its
  `_hjSession_<siteId>` cookie again before then.
- **Reload notice instead:** call `registerStopHandler({ id: "hotjar", category:
  "analytics", needsReload: true })` **before** `initCookieYes()` (it reads the list once,
  at start) and render `<ReloadNotice />`. The deprecated
  `builtInIntegrations: [{ vendor: "hotjar" }]` did this for you.
- **Classic tracking code only:** it loads `static.hotjar.com/c/hotjar-<siteId>.js`.
  A Contentsquare tag, which some accounts now use, is not managed.
- `window.hj` is kept on withdrawal: deleting it makes Hotjar's running loop throw on
  every tick. A re-grant on the same page does not load a second copy.
- **Send calls** with `hotjarEvent(name)`, `hotjarIdentify(userId, attributes)` and
  `hotjarStateChange(url)`. Before consent or after withdrawal they do nothing (one
  console message in development). Calls before consent are dropped, never replayed.
- Hotjar tracks single-page-app URL changes itself; `hotjarStateChange` is only for
  sites that switched Hotjar's URL tracking to manual.

### `linkedinInsight(config)`

LinkedIn Insight Tag (`lintrk`), consent-gated.

```ts
linkedinInsight({
  partnerId: "1234567",       // required: the _linkedin_partner_id value from Campaign Manager (or an array)
  reloadOnRevoke: true,       // optional, recommended: reload on withdrawal (default false)
  eventId: "page-1001",       // optional: page-load event id, to match a Conversions API event (default unset)
  category: "advertisement",  // optional: the category that gates it (default "advertisement")
  id: "linkedin-insight",     // optional: only needed if you run more than one
});
```

- **`onRevoke: "silence"`:** nothing loads or is stored until consent. On withdrawal,
  conversions stop and the tag's data on your site is deleted.
- **Set `reloadOnRevoke: true`.** LinkedIn offers no supported way to stop its tag, so without
  a reload it keeps reporting page visits until the next page load.
- **Send conversions** with `linkedinTrack(9876543, { eventId: "order-1001" })`, and an email
  for enhanced matching with `linkedinSetUserData({ email })`. Both do nothing without consent.

### `redditPixel(config)`

Reddit Pixel (`rdt`), consent-gated.

```ts
redditPixel({
  pixelId: "a2_abc123def456", // required: the value in rdt("init", "…") from Events Manager
  autoPageVisit: true,        // optional: send a PageVisit when the pixel loads (default true)
  limitedDataUse: true,       // optional: force Limited Data Use on or off (default: on for CCPA visitors)
  reloadOnRevoke: false,      // optional: reload on withdrawal (default false)
  category: "advertisement",  // optional: the category that gates it (default "advertisement")
});
```

- **`onRevoke: "silence"`:** nothing loads or is stored until consent. Reddit has no consent
  switch, so on withdrawal we turn its cookies off, swap `window.rdt` for an empty function
  and delete its cookies and `_rdt_cfg`. Nothing more is sent, with no reload; Reddit's
  leftover code can log console errors until the next page load (`reloadOnRevoke: true`
  avoids them). A re-grant puts the real `rdt` back, without a second copy.
- **Send events** with `redditTrack("Purchase", { value, currency })`. It does nothing
  without consent. Reddit counts no route changes: call `redditTrack("PageVisit")` on each.
- **Limited Data Use:** on for a US opt-out visitor (CCPA), with the country and state when
  the region is known.

### `amplitudeAnalytics(config)`

Amplitude Analytics (Browser SDK 2), consent-gated.

```ts
amplitudeAnalytics({
  apiKey: "0123456789abcdef0123456789abcdef", // required: your project's API key
  region: "us",           // optional: "us" (default) or "eu"; sets Amplitude's serverZone
  // serverUrl: "https://amp.example.com/2/httpapi", // optional: a proxy
  initOptions: {},        // optional: Amplitude's own init options, applied over region and serverUrl
  plugins: [],            // optional: Amplitude plugins, such as sessionReplayPlugin()
  // npm: () => import("@amplitude/analytics-browser"), // optional: your own package instead of the CDN
  reloadOnRevoke: false,  // optional: reload on withdrawal (default false)
  category: "analytics",  // optional: the category that gates it (default "analytics")
});
```

- **`onRevoke: "silence"`:** nothing loads or is stored until consent. Amplitude writes its
  cookie at `init` even when opted out, so it is never started without consent. On grant the
  integration loads Amplitude's CDN build (pinned, with an integrity hash) or your `npm`
  loader, adds `plugins` and calls `init` with `optOut: false`. On withdrawal it calls
  `setOptOut(true)`, removes Amplitude's automatic tracking plugins and your plugins, and
  deletes Amplitude's `AMP_` cookies, local and session storage and IndexedDB databases,
  once more after the events Amplitude had already queued are sent. A re-grant calls
  `reset()` and `setOptOut(false)` and adds your plugins again, without a second copy;
  Amplitude's own automatic tracking returns on the next page load.
- **Stale data:** Amplitude sends what it finds in `AMP_unsent_<key>` at `init` without
  checking its opt-out, and reuses the device ID of an opted-out record. Unless Amplitude's
  identity record exists and is not opted out, everything it stored is deleted before `init`.
- **Send calls** with `amplitudeTrack()`, `amplitudeIdentify()`, `amplitudeSetUserId()` and
  `amplitudeReset()`. They do nothing without consent; a call made while Amplitude loads
  waits and is sent once it starts.

### `plausibleAnalytics(config)` / `plausibleEvent`

Plausible Analytics, consent-gated, from Plausible's per-site script or your own copy of its npm
package.

```ts
// (a) Plausible's per-site script:
plausibleAnalytics({
  scriptId: "pa-abc123def456", // required: the pa-… id in your Plausible snippet's script address
  scriptUrl: "/js/script.js",  // optional: a proxy or self-hosted Plausible (default https://plausible.io/js/<scriptId>.js)
  endpoint: "/api/event",      // optional: needed behind a proxy, or the script sends to plausible.io
  outboundLinks: true,         // optional: Plausible's own init options pass through
  category: "analytics",       // optional: the category that gates it (default "analytics")
});

// (b) your own copy of Plausible's npm package, downloaded only after consent:
plausibleAnalytics({
  npm: () => import("@plausible-analytics/tracker"),
  domain: "example.com", // required with npm: your site's domain as added in Plausible
});
```

- **`onRevoke: "silence"`:** nothing loads until consent: no script, no `window.plausible`. On
  grant we call Plausible's `init` once, with a `transformRequest` that drops every event unless
  the category is granted when it is sent; your own `transformRequest` runs after it. Plausible
  cannot be unloaded, and its scroll-depth and time-on-page events skip `transformRequest`, so on
  withdrawal we also send it one page view, which the gate drops: Plausible then ends that
  reporting for the page, after one last event for the time before the withdrawal. No reload. A
  re-grant counts the next page view.
- **Cookie-free:** Plausible stores nothing in the browser, so there is nothing to delete.
- **Send events** with `plausibleEvent("Signup", { props: { plan: "pro" } })`. It does nothing
  without consent or before Plausible has loaded. Plausible counts page views itself, route
  changes included.
- **Plausible's own snippet** must not stay on the page: the integration does not start while it
  is there, and says so in the console.
- **Testing:** Plausible sends nothing from `localhost` or from automated browsers unless
  `captureOnLocalhost: true`.

### `matomoAnalytics(config)`

Matomo (web analytics), consent-gated, in one of Matomo's two consent models.

```ts
matomoAnalytics({
  matomoUrl: "https://example.matomo.cloud", // required: the u value from the Matomo snippet
  siteId: 1,                       // required: the setSiteId value from the snippet
  consentMode: "consent",          // optional: "consent" (default) or "cookieless-first"
  scriptUrl: "https://example.com/stats.js",  // optional: the tracker script (default <matomoUrl>/matomo.js)
  trackerUrl: "https://example.com/stats.php", // optional: where requests go (default <matomoUrl>/matomo.php)
  category: "analytics",           // optional: the category that gates it (default "analytics")
  id: "matomo",                    // optional: only needed if you run more than one
});
```

- **`"consent"` mode, `onRevoke: "silence"`:** nothing loads until consent
  (`load: "afterConsent"`). On withdrawal we push `requireConsent` and `deleteCookies`:
  Matomo stops sending at once and its `_pk_*` cookies go, no reload. A re-grant on the
  same page pushes `trackPageView` then `setConsentGiven`; the `trackPageView` first
  empties the requests Matomo queued while consent was withdrawn, so none of them is sent.
- **`"cookieless-first"` mode:** Matomo loads for everyone (`load: "immediately"`) with
  `requireCookieConsent` first, so it counts visits without cookies. Consent pushes
  `setCookieConsentGiven`; withdrawal pushes `forgetCookieConsentGiven`, which deletes the
  cookies, and tracking carries on cookie-free. Whether cookie-free tracking needs consent
  on your site is your legal decision; the default waits for consent.
- **Matomo's own consent cookies are cleared** when the integration starts (`mtm_consent`,
  `mtm_consent_removed`, `mtm_cookie_consent`). A visitor may still carry them from an
  earlier setup such as Matomo's CookieYes guide, and the tracker reads them before every
  request; CookieYes is the only record of consent.
- **Single-page apps:** Matomo counts the first page only. Call `matomoPageView()` on each
  route change. **Send events** with `matomoEvent(category, action, name?, value?)`. Both do
  nothing until Matomo is loaded, so in `"consent"` mode calls before consent are dropped.

### `microsoftUet(config)`

Microsoft Advertising UET (`bat.js`), consent-gated, with Microsoft's consent mode signal.

```ts
microsoftUet({
  tagId: "12345678",               // required: the ti value from the UET snippet
  consentMode: "basic",            // optional: "basic" (default) or "advanced"
  autoSpaTracking: true,           // optional: count route changes as page loads (default true)
  restrictDataSharing: undefined,  // optional: Microsoft's _uetmsdns cookie in the denied state (default: on for a US opt-out visitor)
  category: "advertisement",       // optional: the category that gates it (default "advertisement")
  id: "microsoft-uet",             // optional: only needed if you run more than one
});
```

- **`"basic"` mode, `onRevoke: "silence"`:** nothing loads until consent
  (`load: "afterConsent"`); then `consent default granted` is pushed and the tag built with
  `enableAutoConsent: false`, so it acts on our signal only. On withdrawal we push
  `consent update denied`, silence the running tag, set Microsoft's `_uetmsdns` cookie so
  the next page load sends nothing either, and delete `_uetsid`, `_uetvid` and
  `_uetmsclkid` with their localStorage copies. No reload. A re-grant reverses that on the
  same tag: `bat.js` is never loaded twice, because a second copy double-counts.
- **`"advanced"` mode:** Microsoft's recommended setup. UET loads for everyone
  (`load: "immediately"`) with `consent default denied`, so Microsoft gets cookieless beacons
  (`asc=D`) before consent. A grant pushes `update granted`; a withdrawal pushes
  `update denied` and deletes the cookies, and the tag keeps sending cookieless. Whether that
  needs consent on your site is your legal decision; the default waits for consent.
- **US opt-out visitors:** in the denied state the `_uetmsdns` cookie is set for a visitor
  whose region resolves to CCPA, the way Meta Pixel gets Limited Data Use;
  `restrictDataSharing` forces it on or off.
- **Send events** with `uetEvent(name, params)` (UET's own names: `event_category`,
  `event_label`, `event_value`, `revenue_value`, `currency`) and page loads with
  `uetPageLoad()` when `autoSpaTracking` is off. Both do nothing until UET is on the page.

### `tiktokPixel(config)`

TikTok Pixel (`ttq`), consent-gated, with TikTok's own consent calls.

```ts
tiktokPixel({
  pixelId: "C1234567890ABCDEFGHI",  // required: the value in ttq.load("…") from Events Manager
  autoPageView: true,               // optional: send the first page view (default true)
  trackHistoryChanges: true,        // optional: count route changes as page views (default true)
  limitedDataUse: undefined,        // optional: TikTok Limited Data Use (default: on for a US opt-out visitor)
  category: "advertisement",        // optional: the category that gates it (default "advertisement")
  id: "tiktok-pixel",               // optional: only needed if you run more than one
});
```

- **`onRevoke: "silence"`:** nothing loads until consent (`load: "afterConsent"`): no script,
  no `ttq`, no cookie. On grant `ttq.grantConsent()` and the first page view are queued, then
  `events.js` loads. On withdrawal we call `ttq.revokeConsent()`, which makes the pixel drop
  every later page view and event, and `ttq.disableCookie()`, which has TikTok's server expire
  its third-party `_ttp` as well; then we delete `_ttp`, `_tt_enable_cookie`, `ttcsid`,
  `ttcsid_<pixelId>` and `ttclid` and the pixel's `tt_*` sessionStorage keys. No reload. A
  re-grant calls `ttq.grantConsent()` on the same pixel; its cookies come back on the next
  page load.
- **US opt-out visitors:** the pixel is loaded with `limited_data_use: true` for a visitor
  whose region resolves to CCPA, the way Meta Pixel gets Limited Data Use; `limitedDataUse`
  forces it on or off.
- **Send events** with `tiktokTrack(event, params, { eventId })` (standard names typed, custom
  names allowed, `eventId` sent as `event_id`), page views with `tiktokPage()`, and a logged-in
  visitor's details with `tiktokIdentify({ email, phoneNumber, externalId })`. All three do
  nothing before consent and while it is withdrawn. The pixel hashes email and phone in the
  browser; `externalId` is sent as given.

### `mixpanel(config)` / `mixpanelSync(config)`

Mixpanel (`mixpanel-browser`), consent-gated, with Mixpanel's own opt-in and opt-out.

```ts
// (a) we load it for you:
mixpanel({
  token: "0123456789abcdef0123456789abcdef", // required: 32 hex characters, from Project Settings
  onReject: "stop",                 // optional: "stop" (default) or "silence"
  region: "us",                     // optional: "us" (default), "eu" or "in"; sets api_host
  // apiHost: "https://mp.example.com", // optional: a proxy; overrides region
  trackPageViews: "url-with-path",  // optional: Mixpanel's track_pageview (default "url-with-path"); false for none
  deleteProfileOnWithdraw: true,    // optional: Mixpanel's delete_user on withdrawal (default true, irreversible)
  initOptions: { ignore_dnt: false }, // optional: Mixpanel's own init settings, applied over ours
  category: "analytics",            // optional: the category that gates it (default "analytics")
  id: "mixpanel",                   // optional: only needed if you run more than one project
});

// (b) you already load Mixpanel yourself, opted out:
mixpanelSync({ deleteProfileOnWithdraw: true });
```

- **`"stop"` mode (default), `onRevoke: "silence"`:** nothing loads until consent
  (`load: "afterConsent"`). On withdrawal we stop Mixpanel's batching, call
  `opt_out_tracking()` (which drops unsent events, deletes its cookie and, with
  `deleteProfileOnWithdraw`, deletes the identified user's profile), then remove the
  localStorage record and queues, the tab ids and the `mixpanelBrowserDb` database. The
  script stays: a second copy counts every page view twice. A re-grant calls `reset()` for a
  fresh identity, then `opt_in_tracking()`, which sends Mixpanel's `$opt_in` event.
- **`"silence"` mode:** Mixpanel loads on every page (`load: "immediately"`) with
  `opt_out_tracking_by_default` and `opt_out_persistence_by_default`, so direct calls and
  feature flags work before consent. Before a decision its script is downloaded (Mixpanel
  sees the visitor's IP address), an opt-out marker goes into localStorage and two tab ids
  into sessionStorage; no cookie. A grant opts in, a withdrawal opts out the same way.
- **`mixpanelSync()`** injects nothing: it opts in on grant and out on withdrawal, with the
  same cleanup. Init Mixpanel opted out yourself (`opt_out_tracking_by_default: true`,
  `opt_out_persistence_by_default: true`), before `initCookieYes` runs.
- **Send events** with `mixpanelTrack(event, properties)`, and use `mixpanelIdentify()`,
  `mixpanelPeopleSet()`, `mixpanelRegister()` and `mixpanelReset()` for the rest. All do
  nothing before consent and while it is withdrawn; a call made while the script loads is
  kept by Mixpanel's queue.
- **Do Not Track:** Mixpanel honours it by default, so a DNT visitor is not tracked even
  after accepting; `initOptions: { ignore_dnt: true }` changes that.

### `vercelAnalytics(config)` / `vercelBeforeSend`

Vercel Web Analytics, loaded by Vercel's own `@vercel/analytics`. The integration loads nothing:
it tells `vercelBeforeSend` whether the visitor has granted the category.

```ts
vercelAnalytics({
  category: "analytics", // optional: the category that gates it (default "analytics")
});
```

- **Start Vercel only after consent**, and after `integrationsReady` has resolved, with
  `beforeSend: vercelBeforeSend`. Without the wait, a returning visitor's first page view can
  be dropped. Code for each framework:
  [Vercel Web Analytics](https://developers.cookieyes.com/docs/nextjs/integrations/vercel-analytics).
- **`onRevoke: "silence"`:** Vercel's script cannot be unloaded, so after a withdrawal
  `vercelBeforeSend` drops every page view and event. No reload. A re-grant sends again.
- **Your own `beforeSend`:** Vercel keeps only one, so call ours first:
  `(event) => vercelBeforeSend(event) && redact(event)`.

### `vercelSpeedInsights(config)` / `speedInsightsBeforeSend`

Vercel Speed Insights, loaded by Vercel's own `@vercel/speed-insights`. The integration loads
nothing: it tells `speedInsightsBeforeSend` whether the visitor has granted the category.

```ts
vercelSpeedInsights({
  category: "performance", // optional: the category that gates it (default "performance")
});
```

- **Start Vercel only after consent**, and after `integrationsReady` has resolved, with
  `beforeSend: speedInsightsBeforeSend`. Without the wait, a returning visitor's first reports can
  be dropped. Code for each framework:
  [Vercel Speed Insights](https://developers.cookieyes.com/docs/nextjs/integrations/vercel-speed-insights).
- **`onRevoke: "silence"`:** Vercel's script cannot be unloaded, so after a withdrawal
  `speedInsightsBeforeSend` drops every report until the next full page load, even after a new
  grant: the script keeps what it measured while consent was off and would send it then.
- **The page where the visitor accepts is reported too:** its load speed, and the first and slow
  clicks or key presses made before accepting (never what was typed).
- **Your own `beforeSend`:** Vercel keeps only one, so call ours first:
  `(data) => speedInsightsBeforeSend(data) && redact(data)`.

### `sentryOptions(options, settings)` / `sentry(config)` / `sentryReplay(config)`

Sentry, started by your own `Sentry.init`. `sentryOptions()` wraps its options with consent
gates; the two integrations load nothing and tell those gates what the visitor has granted.

```ts
// Where Sentry starts in the browser (Next.js: instrumentation-client.ts):
Sentry.init(
  sentryOptions(
    { dsn: "https://…", integrations: [Sentry.replayIntegration()], tracesSampleRate: 0.2 },
    {
      onReject: "stop",                             // required: "stop" or "minimal"
      categories,                                   // optional: your own categories, if any
      category: "performance",                      // optional: as given to sentry()
      replayCategory: ["performance", "analytics"], // optional: as given to sentryReplay()
    },
  ),
);

// In your CookieYes config:
integrations: [
  sentry({ category: "performance" }),                       // optional category (default "performance")
  sentryReplay({ category: ["performance", "analytics"] }),  // optional (default both, all required)
];
```

- **Gated at send time:** error reports, breadcrumbs, logs, metrics, tracing and its request
  headers, and sessions (Release Health) wait for `sentry()`'s category. Session Replay is
  taken out of your options and started after consent with your sample rates. A visitor who
  consented on an earlier page is read from the consent cookie, so the page-load error and
  trace are kept.
- **`onReject` is required:** `"stop"` sends nothing without consent; `"minimal"` sends error
  reports without the user, IP address, cookies, headers, query string and breadcrumbs. Sentry
  fixes these settings when it starts, so they stay minimal for the rest of a page where the
  visitor accepts. A missing value warns and acts as `"stop"`.
- **`onRevoke: "silence"`:** a withdrawal closes every gate at once, with no reload, and stops
  Session Replay without its final upload. A new grant opens them again and starts a new replay.
  With `"minimal"`, stripped reports go on, except on a page that started with consent.
- **Sentry 10.67 and later, and 11**, with any Sentry framework SDK. Code for each framework:
  [Sentry](https://developers.cookieyes.com/docs/nextjs/integrations/sentry).

### `xPixel(config)` / `xTrack`

X (Twitter) Pixel (`twq`), consent-gated.

```ts
xPixel({
  pixelId: "o1abc",           // required: the value in twq("config", "…") from Events Manager, or an array
  limitedDataUse: true,       // optional: force Restricted Data Use on or off (default: on for CCPA visitors)
  hidePageLocation: false,    // optional: send no page address (default false)
  reloadOnRevoke: false,      // optional: reload on withdrawal (default false)
  scriptUrl: "https://static.ads-twitter.com/uwt.js", // optional: where to load the pixel from
  category: "advertisement",  // optional: the category that gates it (default "advertisement")
});
```

- **`onRevoke: "silence"`:** nothing loads or is stored until consent. X has no consent
  switch and its script cannot be unloaded, so on withdrawal we swap `window.twq` for an
  empty function and delete its cookies, then delete them again whenever the page is hidden
  or left, because the script writes them again. Until the next page load the script can
  still send its own page-leave and dataLayer events, with hashes of contact details typed
  into forms unless Restricted Data Use is on; `reloadOnRevoke: true` reloads at once. A re-grant puts the real `twq` back, without a second copy.
- **Send events** with `xTrack("tw-o1abc-od4xm", { value, currency, conversion_id })`, using
  the event id from Events Manager. It does nothing without consent and lowercases
  `email_address` before X hashes it. X counts no route changes: send a page view event with
  `xTrack` on each.
- **Restricted Data Use:** on for a US opt-out visitor (CCPA). It also stops the pixel
  reading form fields.

### `crisp(config)` / `crispOpen` and helpers

Crisp chat widget (`$crisp`), consent-gated.

```ts
crisp({
  websiteId: "1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d", // required: CRISP_WEBSITE_ID from Crisp's chatbox code
  loadMode: "after-consent",  // optional: "on-open" loads Crisp on the first crispOpen() call
  locale: "fr",               // optional: chatbox language (default: the browser's)
  cookieDomain: "example.com", // optional: domain of Crisp's session cookie
  cookieExpire: 15552000,     // optional: its lifetime in seconds (default: six months)
  sessionMerge: false,        // optional: merge conversations across devices on login
  safeMode: false,            // optional: keep Crisp's errors out of the console
  lockMaximized: false,       // optional: Crisp's chatbox size settings, with lockFullView and disableFullView
  reloadOnRevoke: false,      // optional: reload on withdrawal (default false)
  scriptUrl: "https://client.crisp.chat/l.js", // optional: load Crisp from another address
  category: "functional",     // optional: the category that gates it (default "functional")
});
```

- **`onRevoke: "silence"`:** nothing loads or is stored until consent. Crisp cannot be
  unloaded, so on withdrawal we close and hide the chat, swap `window.$crisp` for an empty
  queue and delete Crisp's cookies and storage, again when the page is hidden or left; a
  withdrawal while Crisp is still starting is applied again from Crisp's ready callback.
  Crisp's connection stays open and reports page changes until the next page load;
  `reloadOnRevoke: true` reloads at once. A re-grant shows the same chat again, without a
  second copy.
- **Your own button:** `crispOpen()` opens the chat and returns `false` without consent, so
  the button can open the preferences dialog instead. `crispShow()`, `crispHide()` and
  `crispClose()` do nothing without consent.
- **Logged-in visitors:** `crispIdentify({ email, nickname, tokenId })` keeps the details in
  memory until Crisp is ready; call `crispReset()` on every logout. `crispEvent(name, data)`
  adds a timeline event only with consent.

### `cloudflareZaraz(config)`

Cloudflare Zaraz consent bridge. It switches Zaraz's own consent purposes on and off with the
CookieYes categories, and adds no script unless `loadMode: "after-consent"` is set. It returns
one integration per category, so spread it into `integrations`.

```ts
initCookieYes({
  integrations: [
    ...cloudflareZaraz({
      purposes: { analytics: ["AbCd"], advertisement: ["EfGh"] }, // required: Zaraz purpose IDs per category
      sendPageview: true,          // optional: send the page view once the purposes are set (default false)
      loadMode: "cloudflare",      // optional: "after-consent" adds Zaraz's script once a listed category is granted
      scriptUrl: "/cdn-cgi/zaraz/i.js", // optional: Zaraz's script address, for loadMode "after-consent"
      replayQueuedEvents: false,   // optional: send page views Zaraz held back when a category is granted
      googleConsentMode: false,    // optional: send Google's consent signals through Zaraz
      googleSignals: { marketing: ["ad_storage"] }, // optional: the Google signals of your own categories
      cookies: { analytics: ["_ga"] }, // optional: cookies to delete when a category is withdrawn
      reloadOnRevoke: false,       // optional: reload on withdrawal (default false)
      onReady: () => {},           // optional: called once after the first update
      onError: (error) => {},      // optional: Zaraz refused an update, or another script keeps changing it
    }),
  ],
});
```

- **In Cloudflare:** turn on Consent Management, give every tool a purpose (a tool without one
  runs for every visitor), turn off the automatic display of Zaraz's consent modal, and with
  `sendPageview` turn off "Automatic Pageview Tracking". Run `zaraz.consent.purposes` in the
  console for the IDs.
- **Consent:** a listed purpose is on only while its category is granted, and every other purpose
  is off; each change is passed on at once, with no reload. A change made outside CookieYes, such
  as in Zaraz's own modal, is put back, up to three times a page.
- **Withdrawal** stops new sending to the category's tools. Custom HTML tools keep running until
  the next page load; `reloadOnRevoke: true` reloads at once.

### `customScript(config)`

Gate any one-off third-party script behind consent.

```ts
customScript({
  id: "widget",                        // unique id (used for de-dup + the debug view)
  src: "https://example.com/w.js",     // script URL, loaded once consent is granted
  category: "functional",              // the category that gates it (or an array — see below)
  onRevoke: "remove",                  // "remove" (default) or "keep"
  attrs: { "data-id": "abc" },         // optional extra <script> attributes (e.g. nonce)
  stub: { global: "myTag", methods: ["track"] }, // optional queue stub (see below)
});
```

- The script always loads **after** its category is granted. Loading before
  consent isn't offered here on purpose — a gated script that loads immediately
  would run with no consent. If you genuinely need immediate load, write a
  [raw integration](#writing-your-own-integration).
- `onRevoke: "remove"` (default) takes the script off the page on withdrawal;
  `"keep"` leaves it. Only choose `"keep"` if the script manages its own consent.
- `category` can be an **array** to require more than one — e.g.
  `category: ["functional", "analytics"]`. Combine with `match: "all"` (default,
  needs every one) or `match: "any"` (needs at least one).
- `attrs` are set on the `<script>` before it's added — so `nonce` works for a
  strict CSP.

## Queue helpers — `createQueue` / `flushQueue`

Most tracking scripts install a placeholder that **queues** calls made before
the real library has loaded, then replays them once it arrives — so nothing is
lost, and a queued call can never fail. These helpers give your own integration
the same behaviour without hand-rolling it.

```ts
import { createQueue, flushQueue } from "@cookieyes/scripts";

// Create the global stub once (returns the existing one if already present):
const analytics = createQueue("analytics", ["track", "identify", "page"]);
analytics.track("Signup"); // queued now, delivered once the real script loads

// When your real library is ready, replay the queue and route later calls to it:
flushQueue("analytics", (method, ...args) => realAnalytics[method](...args));
```

`customScript`'s `stub` option is a shortcut for `createQueue`.

## Writing your own integration

A preset just returns an `Integration` object — the same shape the engine runs.
For a vendor with no preset, and when `customScript` isn't enough (you need
`immediately` load, or `silence`), write it by hand:

```ts
import type { Integration } from "@cookieyes/core";

const myVendor: Integration = {
  id: "my-vendor",
  category: "analytics",
  version: 1,
  load: "afterConsent",
  onRevoke: "remove",
  // setup runs when the category is granted; return a cleanup for "remove".
  setup: () => {
    const el = document.createElement("script");
    el.src = "https://example.com/v.js";
    document.head.appendChild(el);
    return () => el.remove(); // the cleanup — run on withdrawal
  },
};

initCookieYes({ mode: "cookie-only", integrations: [myVendor] });
```

`setup` receives a context with `granted()`, `onConsentChange(fn)` (auto-released
on teardown), and the resolved `region`. The return type is enforced by
`onRevoke`: `remove` → a cleanup function, `silence` → `{ silence, resume }`,
`keep` → nothing.

### Choosing `load` and `onRevoke` safely

The safe defaults are `load: "afterConsent"` + `onRevoke: "remove"` — nothing
runs before consent, and everything is torn down after. The other choices are
for specific cases and are only safe when they match how the script behaves:

- **`load: "immediately"`** — runs *before* consent. Safe **only with
  `onRevoke: "keep"`** and a script that stays silent until told otherwise (Google
  Consent Mode, which denies by default). `immediately` + `remove` means "runs
  with no consent, and is only removed after a granted-then-revoked" — fine under
  an opt-out regime (CCPA), a footgun under opt-in (GDPR).
- **`onRevoke: "keep"`** — leaves the script running on withdrawal. Only safe if
  the script manages its **own** consent signal; otherwise it keeps tracking after
  the visitor said no.
- **`onRevoke: "silence"`** — the script stays loaded but is told to go quiet.
  Only possible if the vendor has a real quiet/resume API (Meta's `fbq`).

The engine also flags common mistakes with a console warning: an unknown format
`version`, a duplicate `id`, the same vendor in both `integrations` and
`builtInIntegrations`, an old `{ vendor }` entry, and a category that isn't in
your taxonomy (or an empty one).

### Sending events safely (the vendors compared)

Whether you must guard a vendor call depends on what the preset does on revoke:

| Vendor | Global | Calling it directly |
|---|---|---|
| **Segment** | `window.analytics` | **Always guard** — `remove` deletes it on revoke, so a bare `.track()` throws. Use `safeCall("analytics", "track", …)`. |
| **Meta** | `window.fbq` | Guard **before it loads** — `window.fbq?.("track", …)`. After load it persists (`silence` keeps it), and calls while denied are held by Meta. |
| **Google** | `window.gtag` | **Safe** — `gtag` pushes to the `dataLayer`, which persists, so a direct call never throws. |
| **PostHog** | `window.posthog` | Guard **before the first grant in `"stop"` mode** (`remove` — absent until consent): `safeCall("posthog", "capture", …)`. In `"anonymous"` mode it's present from load. |
| **Clarity** | `window.clarity` | Guard **before the first grant** — `afterConsent`, so it's absent until consent: `window.clarity?.("event", …)`. After that it persists (`silence` keeps it) and keeps sending cookie-free even while denied. |
| **Ahrefs** | `window.AhrefsAnalytics` | Guard **before the first grant**: `safeCall("AhrefsAnalytics", "sendEvent", …)`. After that it persists (`silence` keeps it) and drops every event while denied. |
| **Hotjar** | `window.hj` | Use `hotjarEvent()` / `hotjarIdentify()`: they drop calls before consent and after withdrawal. `window.hj` stays on the page after a withdrawal, so a direct call would still reach Hotjar until the next page load. |
| **LinkedIn Insight Tag** | `window.lintrk` | Use `linkedinTrack()` / `linkedinSetUserData()`, or guard a direct call: `window.lintrk?.(…)`. `lintrk` does not exist until consent. After a withdrawal it is a function that drops every call, so a direct call sends nothing. |
| **Matomo** | `window._paq` | Use `matomoEvent()` / `matomoPageView()`, or guard a direct push: `window._paq?.push(…)`. `_paq` does not exist until the tracker loads (in `"consent"` mode, until consent). After a withdrawal Matomo holds pushed calls in memory and the integration discards them on re-grant. |
| **Microsoft UET** | `window.uetq` | Use `uetEvent()` / `uetPageLoad()`, or guard a direct push: `window.uetq?.push(…)`. In `"basic"` mode `uetq` does not exist until consent, and after a withdrawal the silenced tag drops every push. In `"advanced"` mode a push while denied sends a cookieless beacon. |
| **TikTok Pixel** | `window.ttq` | Use `tiktokTrack()` / `tiktokPage()` / `tiktokIdentify()`, or guard a direct call: `window.ttq?.track(…)`. `ttq` does not exist until consent. After a withdrawal the pixel drops direct calls too, but a call still makes it write a fresh `ttcsid` cookie, so prefer the helpers, which drop the call first. |
| **Vercel** | `window.va` | Use Vercel's `track()` only after consent: up to 2.0 it does nothing before Vercel starts, but the 2.1 pre-releases hold it and send it on accept. `vercelBeforeSend` drops it after a withdrawal. |
| **Mixpanel** | `window.mixpanel` | Use `mixpanelTrack()` and the other helpers, or guard a direct call: `window.mixpanel?.track(…)`. In `"stop"` mode `mixpanel` does not exist until consent. After a withdrawal Mixpanel's own opt-out drops direct calls, but `identify()` and `register()` keep their values in memory until a re-grant; the helpers drop those too. |
| **Plausible** | `window.plausible` | Use `plausibleEvent()`. `window.plausible` does not exist until consent, so a direct call throws before it. After a withdrawal Plausible drops direct calls too, logging `Ignoring Event: transformRequest`. |
| **Amplitude** | `window.amplitude` | Use `amplitudeTrack()` and the other helpers. With the CDN, `amplitude` does not exist until consent; with `npm`, Amplitude holds calls made to your import before consent and sends them once it starts, so do not call it directly. After a withdrawal Amplitude drops direct `track()` calls, but `setUserId()`, `reset()` and similar calls write its cookie again; the helpers drop those. |
| **Crisp** | `window.$crisp` | Use `crispOpen()` and the other helpers. `$crisp` does not exist until consent (in `"on-open"` mode, until the first `crispOpen()`). After a withdrawal it is an empty queue that drops every push. |
| **X (Twitter) Pixel** | `window.twq` | Use `xTrack()`, or guard a direct call: `window.twq?.(…)`. `twq` does not exist until consent. After a withdrawal it is a function that drops every call, so a direct call sends nothing. |
| **Cloudflare Zaraz** | `window.zaraz` | Call `zaraz.track(…)` directly: Zaraz runs each tool only while its purpose is on. With `loadMode: "after-consent"`, `zaraz` does not exist until a listed category is granted, so guard it: `window.zaraz?.track(…)`. Send events at page load from `onReady`, after the purposes are set. |

### Testing your integration

A quick checklist for a custom integration or preset:

1. **Before consent** — nothing loads: no network request, no script tag, no
   cookie/identifier.
2. **On grant** — the script loads; status goes `loading` → `active`.
3. **On revoke** — `remove` takes the tag off and clears identifiers; `silence`
   goes quiet (script stays); `keep` does nothing. Status reflects it.
4. **On re-grant** — `remove` re-loads once (no duplicate tag); `silence` resumes
   without re-downloading.
5. **Multiple products / the same vendor twice** — no double-load, and the SDK
   warns on an overlap.

Drive it with real banner clicks, not just programmatic calls, so the UI wiring
is exercised too. In a browser, watch the Network tab and `document.cookie`.

### Debugging

The runtime exposes `getIntegrations()` — config + live status for each
integration — as the data for a debug view:

```ts
import { getCookieYes } from "@cookieyes/react"; // or the runtime initCookieYes returns

console.table(getCookieYes().getIntegrations());
// [{ id: "segment", category: "analytics", load: "afterConsent", onRevoke: "remove", status: "active" }, …]
```

## Good to know

- **Removing a loaded script can't un-run it.** On revoke we remove the tag and
  clear identifiers, but code already executed stays in memory until the next
  page load — where the script never loads again without consent. That's the
  real, full block; the client-side removal is the best-effort in-between.
- **Don't configure the same vendor twice** — a preset in `integrations` and the
  same vendor in the deprecated `builtInIntegrations` would load it twice. The
  SDK warns if it sees this.

## License

Apache-2.0 © [CookieYes](https://www.cookieyes.com)
