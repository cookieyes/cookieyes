---
"@cookieyes/core": minor
---

`blockIframes()` now recognises Google Maps from the address, the way it already recognises YouTube and Vimeo.

A marked iframe whose address is `google.com/maps/...`, a country domain such as `google.de/maps/...` or `google.co.uk/maps/...`, or `maps.google.com/...` gets a placeholder that names Google Maps and links Google's privacy policy, with no `data-cy-provider` or `data-cy-privacy-url` needed. Other Google addresses, such as reCAPTCHA, are not affected.
