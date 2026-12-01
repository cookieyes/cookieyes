---
"@cookieyes/react": minor
"@cookieyes/nextjs": minor
"@cookieyes/ui": minor
"@cookieyes/vanilla": patch
---

React and Next.js apps can now embed a Google map with one component that contacts Google only after the visitor allows it.

**New: `<GoogleMapsEmbed>`.** Give it the address copied from Google Maps ("Share, Embed a map") as `src`, or describe the map with `map={{ mode: "place", q: "...", key }}` for the Maps Embed API, plus a `title`. It loads the map once the `functional` category is granted and removes it again if the visitor withdraws. `category` changes the default.

```tsx
<GoogleMapsEmbed src="https://www.google.com/maps/embed?pb=..." title="Map of our office" />
```

**A placeholder that looks like the embed.** Until consent, the box shows a map pin, a sentence naming Google Maps and the category, a button that allows that category for the whole site, and a link to Google's privacy policy. Nothing is fetched from Google for it. `poster` shows an image you host behind the text.

**One 4:3 box.** The placeholder and the map share it, so nothing moves when they swap. It is full width; give it another size with a class of your own. The SDK writes no inline styles, so this works under a strict `style-src` policy.

**New: `googleMapsEmbedUrl()`** is also exported from these packages, for an iframe you mark for `blockIframes()`.

The shared stylesheet now holds the placeholder styles for every embed of this kind, which is why every package that ships it is listed: `styles.css` goes from 4.03 KB to 4.05 KB gzipped.
