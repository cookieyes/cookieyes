---
"@cookieyes/scripts": minor
---

New integration: the LinkedIn Insight Tag, loaded only after advertising consent, with conversions that follow consent.

**What changed.** `linkedinInsight({ partnerId })` loads LinkedIn's Insight Tag after the visitor grants the advertising category. Nothing is on the page before that: no script, no `lintrk`, no partner ID, nothing stored. LinkedIn offers no supported way to switch its tag off, so on withdrawal `window.lintrk` is replaced by a function that drops calls, the partner ID and the visitor's hashed email are cleared, and `li_adsId`, `li_hem`, `li_fat_id` and `li_giant` are deleted. A re-grant on the same page puts `lintrk` and the partner ID back; the script is never loaded twice.

**Set `reloadOnRevoke: true`.** The tag's own page-visit, click and time-on-page reports go on until the next page load, without your partner ID or the visitor's email, but with the ad click ID if the visit came from a LinkedIn ad. `reloadOnRevoke: true` reloads the page on withdrawal so they stop at once; to let the visitor choose, register the tag for the reload notice instead.

**Conversions.** `linkedinTrack(conversionId, { eventId })` sends a conversion, with `eventId` as `event_id` for de-duplication with the Conversions API, and `linkedinSetUserData({ email })` passes an email for enhanced matching, which LinkedIn's script hashes in the browser. Both do nothing before consent and after a withdrawal. The `eventId` option sets the event ID of the page-load request.
