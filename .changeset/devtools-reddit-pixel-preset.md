---
"@cookieyes/devtools": minor
---

The Scanner now suggests the ready-made integration for the Reddit Pixel.

**What changed.** When the Scanner finds the Reddit Pixel loading outside the SDK, the suggested fix is now `redditPixel({ pixelId })` from `@cookieyes/scripts`, instead of a generic `customScript()`. The `_rdt_cid`, `_rdt_em` and `_rdt_pn` cookies, the `_rdt_cfg` storage key and the `pixel-config.reddit.com` host are recognised as Reddit's too.
