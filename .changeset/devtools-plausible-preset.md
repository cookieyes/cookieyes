---
"@cookieyes/devtools": minor
---

The Scanner now suggests the ready-made integration for Plausible Analytics.

**What changed.** When the Scanner finds Plausible loading outside the SDK, the suggested fix is now `plausibleAnalytics({ scriptId })` from `@cookieyes/scripts`. Plausible is no longer marked cookie-free, so a Plausible request before consent is now flagged, as the integration waits for consent.
