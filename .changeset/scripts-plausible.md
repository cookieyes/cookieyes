---
"@cookieyes/scripts": minor
---

New integration: Plausible Analytics, which loads nothing and sends nothing until the visitor grants analytics consent.

**What changed.** Add `plausibleAnalytics({ scriptId })` to `integrations`, with the `pa-…` id from your Plausible snippet. To use Plausible's npm package instead, pass `npm: () => import("@plausible-analytics/tracker")` and your site's `domain`: the package is then downloaded only after consent, and the integration calls its `init` once. `scriptUrl` and `endpoint` cover a proxy or self-hosted Plausible, and Plausible's own `init` options are passed through; your own `transformRequest` runs after the consent check. Send custom events with `plausibleEvent("Signup", { props: { plan: "pro" } })`; it does nothing without consent. If Plausible's own snippet is still on the page, the integration does not start and says so in the console. `@cookieyes/scripts` gets no new dependency.

**Withdrawal stops Plausible without a reload, time on page included.** Every event is dropped, and Plausible's scroll-depth and time-on-page reporting ends for the page after one last event for the time before the withdrawal. Accepting again on the same page counts the next page view.
