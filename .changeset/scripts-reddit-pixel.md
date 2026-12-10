---
"@cookieyes/scripts": minor
---

New integration: Reddit Pixel, which loads nothing and sets no cookie until the visitor grants advertising consent.

**What changed.** Add `redditPixel({ pixelId })` to `integrations`. On grant it loads Reddit's `pixel.js` and counts the first page visit; `autoPageVisit: false` turns that off. Send events with `redditTrack("Purchase", { value, currency })`; it does nothing without consent. Reddit does not count route changes by itself, so in a single-page app call `redditTrack("PageVisit")` on each one. Limited Data Use is on for CCPA visitors, with the country and state when the region is known; `limitedDataUse` forces it on or off. Remove Reddit's own base code from your pages first: two copies count every page visit twice.

**Withdrawal stops Reddit without a reload.** Reddit has no consent switch, so the integration turns Reddit's cookies off, replaces `window.rdt` with an empty function, and deletes the pixel's cookies and session storage. Reddit's leftover code can log errors in the console until the next page load; `reloadOnRevoke: true` reloads the page instead. Accepting again on the same page puts the pixel back without loading it twice.
