---
name: gate-third-party-scripts
description: "Load Google Analytics, Google Tag Manager, Google Ads, Meta Pixel, Microsoft Clarity, PostHog, Segment, Ahrefs Web Analytics, Hotjar, Matomo or any script only after the visitor consents, with the @cookieyes/scripts integrations, a custom integration of your own, and Google Consent Mode v2."
---

# Load third-party tools only after consent

Use this when a site already has the CookieYes banner (see the `install-consent-banner` skill) and a tag must wait for consent. An integration loads the tool when the visitor grants its category and stops it when consent is withdrawn. Google tools are the exception by default: see section 3. No consent checks are needed in the site's own code. Docs: https://developers.cookieyes.com/docs/nextjs/integrations

## 1. Install the integrations package

```bash
npm install @cookieyes/scripts
```

## 2. Add the integration to the existing `initCookieYes()` call

```tsx title="app/consent-manager.tsx"
import { initCookieYes } from "@cookieyes/nextjs"; // or "@cookieyes/react" / "@cookieyes/core"
import { ga4 } from "@cookieyes/scripts";

initCookieYes({
  mode: "cookie-only",
  regulation: "GDPR",
  integrations: [ga4({ measurementId: "G-XXXXXXX" })],
});
```

In TanStack Start there is no `initCookieYes()` call: add `integrations` to the shared config in `src/lib/cookieyes.ts`, which `loadConsent` and `<CookieYesRoot>` both read:

```ts title="src/lib/cookieyes.ts"
import type { CookieYesConfig } from "@cookieyes/tanstackstart";
import { ga4 } from "@cookieyes/scripts";

export const config: CookieYesConfig = {
  mode: "cookie-only",
  regulation: "GDPR",
  integrations: [ga4({ measurementId: "G-XXXXXXX" })],
};
```

Remove any vendor snippet that was pasted into the HTML by hand. The integration adds the script itself. In TanStack Start, never load a vendor from a route's `head()`: `<HeadContent />` renders those scripts as they are, and the SDK does not gate them. Use an integration, or `<GatedScript>` from `@cookieyes/tanstackstart`.

| Tool | Integration | Required option | Default category |
| --- | --- | --- | --- |
| Google Analytics 4 | `ga4({ measurementId })` | `"G-…"` | `analytics` |
| Google Tag Manager | `googleTagManager({ containerId })` | `"GTM-…"` | `analytics` |
| Google Ads | `googleAds({ conversionId })` | `"AW-…"` | `advertisement` |
| Meta Pixel | `metaPixel({ pixelId })` | numeric pixel id | `advertisement` |
| Microsoft Clarity | `clarity({ projectId })` | id from `clarity.ms/tag/<id>` | `analytics` |
| PostHog | `posthog({ apiKey, onReject })` | `"phc_…"` and `"stop"` or `"anonymous"` | `analytics` |
| Segment | `segment({ writeKey })` | source write key | `analytics` |
| Ahrefs Web Analytics | `ahrefsAnalytics({ key })` | `data-key` from the Ahrefs snippet | `analytics` |
| Hotjar | `hotjar({ siteId })` | `hjid` from the Hotjar snippet | `analytics` |
| Matomo | `matomoAnalytics({ matomoUrl, siteId })` | `u` and `setSiteId` from the Matomo snippet | `analytics` |
| Microsoft Advertising (UET) | `microsoftUet({ tagId })` | `ti` from the UET snippet | `advertisement` |
| TikTok Pixel | `tiktokPixel({ pixelId })` | the id in `ttq.load("…")` from Events Manager | `advertisement` |
| LinkedIn Insight Tag | `linkedinInsight({ partnerId })` | `_linkedin_partner_id` from the Insight Tag code in Campaign Manager | `advertisement` |
| Mixpanel | `mixpanel({ token })` | the project token from `mixpanel.init("…")` | `analytics` |
| Vercel Web Analytics | `vercelAnalytics()`, plus `vercelBeforeSend` passed to Vercel | none | `analytics` |
| Vercel Speed Insights | `vercelSpeedInsights()`, plus `speedInsightsBeforeSend` passed to Vercel | none | `performance` |
| Reddit Pixel | `redditPixel({ pixelId })` | the id in `rdt("init", "…")` from Reddit's Events Manager | `advertisement` |
| Plausible Analytics | `plausibleAnalytics({ scriptId })`, or `{ npm, domain }` for its npm package | the `pa-…` id in the Plausible snippet's script address | `analytics` |
| Amplitude | `amplitudeAnalytics({ apiKey })` | the API key from `amplitude.init("…")` or the project settings | `analytics` |
| Sentry | `sentry()` and `sentryReplay()`, plus `sentryOptions()` around the options of the site's own `Sentry.init` | `onReject`: `"stop"` or `"minimal"` | `performance`; Replay `performance` and `analytics` |
| X (Twitter) Pixel | `xPixel({ pixelId })` | the id in `twq("config", "…")` from X's Events Manager | `advertisement` |
| Crisp | `crisp({ websiteId })` | `CRISP_WEBSITE_ID` from Crisp's chatbox code | `functional` |
| Cloudflare Zaraz | `...cloudflareZaraz({ purposes })` | the Zaraz purpose IDs of each category, from `zaraz.consent.purposes` in the browser console | the categories listed |
| Any other script | `customScript({ id, src, category })` | script URL and a category | as given |

The default categories are `necessary`, `functional`, `analytics`, `performance` and `advertisement`. Pass `category` to any integration to change it.

## 3. Google tools need the Consent Mode default

GA4, GTM and Google Ads read consent through Google Consent Mode. Add a "denied" default before any Google tag runs; the SDK sends every update afterwards.

Choose when the Google tag loads with the `consentMode` option of `ga4()`, `googleTagManager()` and `googleAds()`:

- `"advanced"` (default): the tag loads at once, before the visitor decides. While consent is denied, Google receives only cookieless pings. The tag stays loaded after withdrawal; only the Consent Mode signals change.
- `"basic"`: the tag loads only after its category is granted and is removed on withdrawal, with that product's cookies. Nothing reaches Google before a yes.

If the request is "load Google Analytics only after the visitor accepts", use `"basic"` and add the result to `integrations` as in section 2. The Consent Mode default above is still needed:

```ts title="src/ga4-basic.ts"
import { ga4 } from "@cookieyes/scripts";

export const analytics = ga4({ measurementId: "G-XXXXXXX", consentMode: "basic" });
```

Do not override an integration's `load` field by spreading it; `consentMode` is the supported switch.

Next.js, first thing in `<body>` of the root layout:

```tsx check="false"
import { GoogleConsentMode } from "@cookieyes/nextjs/server";
// ...
<body>
  <GoogleConsentMode />
  <CookieYesRoot />
  {children}
</body>
```

TanStack Start, in the root route's shell, inside `<head>` and before `<HeadContent />`, so it runs before any tag a route adds:

```tsx check="false"
import { GoogleConsentMode } from "@cookieyes/tanstackstart";
// ...
<head>
  <GoogleConsentMode />
  <HeadContent />
  <CookieYesStyles />
</head>
```

React or plain JavaScript, in the same file as `initCookieYes()`, before the call:

```ts title="src/consent.ts"
import { bootstrapGoogleConsentMode } from "@cookieyes/scripts";

bootstrapGoogleConsentMode();
```

Category to Google signal: `analytics` grants `analytics_storage`; `advertisement` grants `ad_storage`, `ad_user_data`, `ad_personalization`; `functional` grants `functionality_storage`, `personalization_storage`. `security_storage` is always granted.

## 4. A tool with no ready-made integration

`customScript({ id, src, category })` covers most tools; `id` is any unique name for the script. Its other options: `match` (`"all"` or `"any"` when `category` is an array), `onRevoke` (`"remove"` by default, or `"keep"` for a script that handles consent itself), `attrs` (extra `<script>` attributes such as a CSP `nonce`) and `stub` (`{ global, methods }` to queue calls made before the script loads).

When the tool needs more than a script tag, write an integration object and add it to `integrations` like any other:

```ts title="lib/my-vendor.ts"
import type { Integration } from "@cookieyes/core";

export const myVendor: Integration = {
  id: "my-vendor",
  category: "analytics",
  version: 1,
  load: "afterConsent",
  onRevoke: "remove",
  setup: () => {
    const script = document.createElement("script");
    script.src = "https://cdn.example.com/vendor.js";
    document.head.appendChild(script);
    return () => script.remove();
  },
};
```

- The `Integration` type comes from `@cookieyes/core`. In a Next.js or React app with a strict package manager such as pnpm, add it as a dev dependency at the version your `@cookieyes/nextjs` or `@cookieyes/react` already uses (`npm ls @cookieyes/core` shows it); the import is type-only.
- `version` is the integration format version. Use `1`; the SDK refuses a version it does not know.
- `setup` runs when the category is granted. What it returns must match `onRevoke`:
  - `"remove"`: a cleanup function. It runs on withdrawal, and `setup` runs again on the next grant.
  - `"silence"`: `{ silence, resume }`. The tool stays loaded and is paused and resumed.
  - `"keep"`: nothing. The tool handles consent itself.
- `setup` receives `{ granted, onConsentChange, region }` for a tool that must react to later changes.
- Keep `load: "afterConsent"`. `"immediately"` runs `setup` before the visitor decides; it is only for tools that stay silent until told otherwise, as Google tags do under Consent Mode.
- `category` can be an array, combined with `match: "all"` (default) or `"any"`.

## Rules that avoid double counting and silent failures

- If GA4 or Google Ads is loaded inside the GTM container, use `googleTagManager()` only, not also `ga4()` or `googleAds()`.
- Microsoft Clarity: turn the **Cookies** toggle off in the Clarity project (Settings, Setup, Advanced settings), or the gate has nothing to hold back.
- PostHog: `onReject` is required. `"stop"` loads nothing before consent; `"anonymous"` counts visits cookie-free before consent and needs Cookieless tracking enabled in PostHog.
- Segment: turn Segment's own consent management off; this integration is the gate.
- Before consent the vendor global does not exist. Guard calls: `window.fbq?.("track", …)`, `window.clarity?.("event", …)`, or `safeCall("analytics", "track", …)` from `@cookieyes/scripts` for Segment and PostHog, `safeCall("AhrefsAnalytics", "sendEvent", …)` for Ahrefs, and `hotjarEvent()` / `hotjarIdentify()` for Hotjar.
- Hotjar: it has no stop command and keeps recording until the page reloads, so recommend `hotjar({ siteId, reloadOnRevoke: true })`.
- Matomo: `consentMode: "cookieless-first"` counts visits without cookies before consent; the default `"consent"` loads nothing until then. In a single-page app, call `matomoPageView()` on every route change, or only the first page is counted. Use `matomoEvent()` for events.
- Microsoft Advertising: the default `consentMode: "basic"` loads nothing until consent; `"advanced"` loads UET on every page with consent denied and sends cookieless beacons before consent. UET counts route changes itself. Send conversions with `uetEvent("purchase", { revenue_value, currency })`; it does nothing without consent.
- TikTok Pixel: nothing loads until consent; on withdrawal the pixel is told to stop and its cookies are deleted, with no reload. It counts route changes itself. Send events with `tiktokTrack("CompletePayment", { value, currency })`; it does nothing without consent.
- LinkedIn Insight Tag: nothing loads until consent. LinkedIn has no stop command: on withdrawal conversions stop and its stored data is deleted, but the tag keeps reporting page visits until the page reloads, so recommend `linkedinInsight({ partnerId, reloadOnRevoke: true })`. Send conversions with `linkedinTrack(conversionId, { eventId })`; it does nothing without consent.
- Mixpanel: the default `onReject: "stop"` loads nothing until consent; `"silence"` loads it opted out on every page. Withdrawal uses Mixpanel's opt-out and, by default, deletes an identified user's profile (`deleteProfileOnWithdraw`). Send events with `mixpanelTrack("signup", { plan })`; it does nothing without consent.
- Vercel Web Analytics: keep Vercel's own `@vercel/analytics`. Render its `<Analytics />` (or call its `inject()`) only once `integrationsReady` has resolved and the analytics category is granted, with `beforeSend={vercelBeforeSend}`, and remove every other place that starts Vercel (another `<Analytics />`, `inject()` or `injectAnalytics()`, or its HTML snippet); keep `track()` calls. In Nuxt, remove Vercel's module. Withdrawal drops every later event, with no reload. Full code per framework: https://developers.cookieyes.com/docs/nextjs/integrations/vercel-analytics
- Vercel Speed Insights: the same pattern with Vercel's own `@vercel/speed-insights`. Render its `<SpeedInsights />` (or call its `injectSpeedInsights()`) only once `integrationsReady` has resolved and the performance category is granted, with `beforeSend={speedInsightsBeforeSend}`, and remove every other place that starts it. In Nuxt, remove Vercel's module. After a withdrawal no report is sent until the next full page load, even if the visitor accepts again. Full code per framework: https://developers.cookieyes.com/docs/nextjs/integrations/vercel-speed-insights
- Reddit Pixel: nothing loads until consent. Reddit has no stop command, so on withdrawal the integration turns its cookies off, swaps `window.rdt` for an empty function and deletes its storage: nothing more is sent, with no reload, but Reddit's leftover code can log console errors until the next page load (`reloadOnRevoke: true` reloads instead). Reddit counts no route changes: call `redditTrack("PageVisit")` on each. Send events with `redditTrack("Purchase", { value, currency })`; it does nothing without consent.
- Plausible Analytics: nothing loads until consent, and the integration loads Plausible itself, so remove Plausible's own snippet or the integration does not start. For the npm package pass `npm: () => import("@plausible-analytics/tracker")` and `domain`, and never call its `init` yourself. Behind a proxy set `endpoint` as well as `scriptUrl`. Plausible counts route changes itself. On withdrawal it stops sending, time on page included, with no reload. Send events with `plausibleEvent("Signup", { props })`; it does nothing without consent.
- Amplitude: nothing loads until consent, because Amplitude writes its cookie at `init` even when opted out. Remove Amplitude's own snippet and `init()` call; to keep the npm package, pass `npm: () => import("@amplitude/analytics-browser")`. On withdrawal Amplitude is opted out, its automatic tracking and the site's `plugins` are removed and its cookies and storage are deleted, with no reload; after a re-grant automatic tracking returns on the next page load. Send events with `amplitudeTrack("Signed Up", { plan })`; it does nothing without consent.
- Sentry: keep the site's own `Sentry.init` and wrap its options: `Sentry.init(sentryOptions({ dsn, ... }, { onReject: "stop" }))`, in the file where Sentry starts in the browser (Next.js `instrumentation-client.ts`, Nuxt and Astro `sentry.client.config.ts`, SvelteKit `src/hooks.client.ts`). `onReject` is the site owner's choice: `"stop"` sends nothing without consent, `"minimal"` sends error reports without personal data. Keep `replayIntegration()` in the options; `sentryReplay()` starts it after consent. Withdrawal stops everything with no reload. With custom categories, pass the same `categories`, `category` and `replayCategory` to `sentryOptions()`. Full code per framework: https://developers.cookieyes.com/docs/nextjs/integrations/sentry
- X (Twitter) Pixel: nothing loads until consent. X has no stop command: on withdrawal calls to X stop and its cookies are deleted, also when the page is later hidden or left, but its script can keep sending page-leave and dataLayer events until the page reloads, with hashes of contact details typed into forms unless Restricted Data Use is on, so recommend `xPixel({ pixelId, reloadOnRevoke: true })`. X counts no route changes: send a page view event with `xTrack(eventId)` on each. Send events with `xTrack(eventId, { value, currency, conversion_id })`; it does nothing without consent.
- Crisp: nothing loads until consent, and the integration loads Crisp itself, so remove Crisp's own chatbox code, plugin or `crisp-sdk-web` call. With `loadMode: "on-open"`, Crisp loads only on the first `crispOpen()`. A "Chat with us" button calls `crispOpen()` and, when it returns `false`, opens the preferences dialog. Crisp cannot be unloaded: on withdrawal the chat is hidden and its cookies and storage are deleted, but its connection stays open until the page reloads, so recommend `crisp({ websiteId, reloadOnRevoke: true })`. Use `crispIdentify()` after login and `crispReset()` on every logout.
- Cloudflare Zaraz: the bridge adds no script unless `loadMode: "after-consent"` is set; it switches Zaraz's own consent purposes with the categories, so spread it: `integrations: [...cloudflareZaraz({ purposes: { analytics: ["AbCd"] } })]`, with purpose IDs, not names. In Zaraz, Consent Management must be on and every tool needs a purpose, or it runs for every visitor; turn off the automatic display of Zaraz's consent modal. Recommend `sendPageview: true` with "Automatic Pageview Tracking" off in Zaraz, so no page view goes out before the purposes are set. `loadMode: "after-consent"` (with "Auto-inject script" off) keeps Zaraz off the page until a listed category is granted. Full setup: https://developers.cookieyes.com/docs/nextjs/integrations/cloudflare-zaraz
- A custom category must exist in the site's `categories` list, or the integration waits forever; the SDK logs a warning naming it.

## Verify

1. Open the site in a private window: no request to the vendor, no vendor cookie.
2. Accept: the script loads.
3. Withdraw consent in the preferences dialog: the script is removed or paused, depending on the vendor.

## References

- Overview: https://developers.cookieyes.com/docs/nextjs/integrations
- Google Consent Mode v2: https://developers.cookieyes.com/docs/nextjs/integrations/google-consent-mode
- Custom integration: https://developers.cookieyes.com/docs/nextjs/integrations/custom-integration
- Test the gate in unit tests: use the `test-consent` skill on this host.
