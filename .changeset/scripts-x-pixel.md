---
"@cookieyes/scripts": minor
---

New integration: X (Twitter) Pixel, which loads nothing and sets no cookie until the visitor grants advertising consent.

**What changed.** Add `xPixel({ pixelId })` to `integrations`, or pass an array of ids for several pixels. On grant it loads X's `uwt.js`, which records the first site visit. Send events with `xTrack("tw-o1abc-od4xm", { value, currency, conversion_id })`; it does nothing without consent, and it lowercases an email before X hashes it. X does not count route changes by itself, so in a single-page app send a page view event with `xTrack` on each one. Restricted Data Use is on for CCPA visitors; `limitedDataUse` forces it on or off. `hidePageLocation: true` sends no page address. Remove X's own base code and older Twitter tags from your pages first: two copies count every visit twice.

**Withdrawal and X's script.** X has no consent switch and its script cannot be unloaded. On withdrawal the integration replaces `window.twq` with an empty function and deletes the pixel's cookies, then deletes them again whenever the page is hidden or left, because the script writes them again. Until the next page load the script can still send its own page-leave and dataLayer events, with hashes of contact details typed into forms unless Restricted Data Use is on; `reloadOnRevoke: true` reloads the page at once. Accepting again on the same page puts the pixel back without loading it twice.
