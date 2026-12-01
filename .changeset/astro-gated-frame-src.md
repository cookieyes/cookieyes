---
"@cookieyes/astro": patch
---

`<GatedFrame />` on Astro now loads only `http:`, `https:` and `about:blank` URLs, so a `javascript:` URL passed to `src` can no longer run in your site's origin once the category is granted.

**Fixed: unchecked iframe `src`.** The browser builds the iframe from attributes the server wrote into the page, and it used to assign `src` as it found it. It now resolves `src` against the page and refuses any other scheme: the placeholder stays, and a development build warns in the console. A relative `src` still works. React's `GatedFrame` refuses `javascript:` URLs the same way.
