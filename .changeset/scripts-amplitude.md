---
"@cookieyes/scripts": minor
---

New integration: Amplitude Analytics, which loads nothing and sets no cookie until the visitor grants analytics consent.

**What changed.** Add `amplitudeAnalytics({ apiKey })` to `integrations`. On grant it loads Amplitude's Browser SDK 2.52.0 from Amplitude's CDN with an integrity check, or your own `@amplitude/analytics-browser` through `npm: () => import("@amplitude/analytics-browser")`, and calls `init` for you. `region: "eu"` sends to Amplitude's EU data center, `serverUrl` to a proxy, and `initOptions` passes Amplitude's own settings. Add Session Replay or other Amplitude plugins with `plugins`. Send calls with `amplitudeTrack()`, `amplitudeIdentify()`, `amplitudeSetUserId()` and `amplitudeReset()`; they do nothing without consent. Remove Amplitude's own snippet and `init()` call from your pages first: two copies count every event twice.

**Withdrawal stops Amplitude without a reload.** Amplitude is opted out, its automatic tracking and your plugins are removed, and its `AMP_` cookies, local and session storage and IndexedDB data are deleted. Events Amplitude had already queued are still sent. Accepting again on the same page starts a new anonymous identity without loading Amplitude twice; its automatic tracking returns on the next page load. `reloadOnRevoke: true` reloads the page instead.

**Stale data is not reused.** Unless Amplitude's record in the browser shows a visitor tracked with consent, everything Amplitude left there, its unsent events and device ID included, is deleted before it starts.
