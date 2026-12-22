---
"@cookieyes/devtools": minor
---

The Scanner now suggests the ready-made integration for the X (Twitter) Pixel.

**What changed.** When the Scanner finds the X Pixel loading outside the SDK, the suggested fix is now `xPixel({ pixelId, reloadOnRevoke: true })` from `@cookieyes/scripts`, instead of a generic `customScript()`. The pixel's own `_twpid`, `_twsid` and `_twclid` cookies are recognised as X's too.
