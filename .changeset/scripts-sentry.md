---
"@cookieyes/scripts": minor
---

New integration: Sentry, which sends error reports, tracing and Session Replay only with the visitor's consent.

**What changed.** You keep your own `Sentry.init` and pass its options through `sentryOptions(options, { onReject })`, then add `sentry()` and `sentryReplay()` to `integrations`. Error reports, breadcrumbs, logs, metrics, tracing with its request headers, and sessions (Release Health) wait for the performance category. Session Replay waits for performance and analytics, then starts the `replayIntegration()` from your options with your sample rates. A visitor who consented on an earlier page is read from the consent cookie, so errors from the first moment of the page are kept. It works with Sentry 10.67 and later, including 11, and the docs show the start file for each framework. `@cookieyes/scripts` gets no new dependency.

**`onReject` is required.** `"stop"` sends nothing without consent. `"minimal"` sends error reports without the user, IP address, cookies, headers, query string and breadcrumbs; Sentry keeps these minimal settings for the rest of a page where the visitor accepts. A missing value warns and acts as `"stop"`.

**Withdrawal stops Sentry without a reload.** Everything stops at once, and Session Replay stops without sending what it has not uploaded; accepting again starts a new replay. With `"minimal"`, stripped error reports go on, except on a page that started with consent, where reports stop until the next page.

**Custom categories.** Give `sentryOptions()` the same `categories` as CookieYes, and the same `category` and `replayCategory` as `sentry()` and `sentryReplay()`. In development the console warns when the two sides differ.
