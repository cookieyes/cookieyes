---
"@cookieyes/devtools": minor
---

The Scanner now suggests the ready-made integration for Amplitude.

**What changed.** When the Scanner finds Amplitude loading outside the SDK, the suggested fix is now `amplitudeAnalytics({ apiKey })` from `@cookieyes/scripts`, instead of a generic `customScript()`.
