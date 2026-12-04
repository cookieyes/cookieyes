---
"@cookieyes/core": minor
---

You can now build the address of a Google Maps Embed API map with one function, instead of writing it by hand.

**New: `googleMapsEmbedUrl()`.** Exported from `@cookieyes/core`. Give it the `mode` (`place`, `search`, `view`, `directions` or `streetview`), what Google requires for that mode (`q`, `center`, `origin` and `destination`, or `location` or `pano`), your API `key`, and optional map `params`, which are added to the address as given. It returns the address for an iframe's `src` or `data-cy-src`. A map copied from Google Maps with "Share, Embed a map" needs no key and no helper.

```ts
googleMapsEmbedUrl({ mode: "place", q: "Space Needle, Seattle", key: "YOUR_KEY" });
// "https://www.google.com/maps/embed/v1/place?key=YOUR_KEY&q=Space+Needle%2C+Seattle"
```
