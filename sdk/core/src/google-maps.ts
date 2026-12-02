/** What a Google Maps embed address is built from: the kind of map, and what Google requires for it. */
export type GoogleMapsEmbedUrlOptions = (
  | { mode: "place" | "search"; q: string }
  | { mode: "view"; center: string }
  | { mode: "directions"; origin: string; destination: string }
  | { mode: "streetview"; location: string }
  | { mode: "streetview"; pano: string }
) & {
  /** Your Maps Embed API key. Restrict it to your site's domains in Google Cloud. */
  key: string;
  /** Optional map parameters, added to the address as given: `{ zoom: 15, maptype: "satellite" }`. */
  params?: Record<string, string | number> | undefined;
};

/**
 * The address of a Google Maps Embed API map, for an iframe's `src` or `data-cy-src`:
 * a place, a search, a plain view, directions, or Street View. It needs an API key; a
 * map copied from Google Maps with "Share, Embed a map" needs no key and no helper.
 *
 * @example
 * googleMapsEmbedUrl({ mode: "place", q: "Space Needle, Seattle", key: "YOUR_KEY" });
 * // "https://www.google.com/maps/embed/v1/place?key=YOUR_KEY&q=Space+Needle%2C+Seattle"
 */
export function googleMapsEmbedUrl(options: GoogleMapsEmbedUrlOptions): string {
  const { mode, key, params, ...required } = options;
  const query = new URLSearchParams({ key });
  for (const [name, value] of Object.entries({ ...required, ...params })) {
    query.set(name, String(value));
  }
  return `https://www.google.com/maps/embed/v1/${mode}?${query}`;
}
