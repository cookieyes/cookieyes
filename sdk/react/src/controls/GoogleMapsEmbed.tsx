"use client";

import {
  type ConsentCategory,
  type GoogleMapsEmbedUrlOptions,
  googleMapsEmbedUrl,
} from "@cookieyes/core";
import { EmbedPlaceholder } from "./EmbedPlaceholder.js";
import { GatedFrame, type GatedFrameProps } from "./GatedFrame.js";

/** Props of `<GoogleMapsEmbed>`. */
export type GoogleMapsEmbedProps = Omit<
  GatedFrameProps,
  "src" | "category" | "placeholder" | "title" | "width" | "height"
> &
  (
    | {
        /** The address copied from Google Maps with "Share, Embed a map". Needs no key. */
        src: string;
        map?: undefined;
      }
    | {
        /** The map described for the Maps Embed API, as `googleMapsEmbedUrl()` takes it. */
        map: GoogleMapsEmbedUrlOptions;
        src?: undefined;
      }
  ) & {
    /** Names the map for screen readers. */
    title: string;
    /** The category the map waits for. Defaults to `functional`. */
    category?: ConsentCategory | undefined;
    /** An image you host, shown behind the placeholder. Nothing is fetched from Google. */
    poster?: string | undefined;
  };

/**
 * A Google map that loads only while its category is consented to. Until then it shows
 * a placeholder with a button that allows the category. Both fill one 4:3 box, so
 * nothing moves when they swap. `className` and `style` go to that box; size it with
 * your own class, because the SDK writes no inline styles. The other attributes go to
 * the iframe.
 */
export function GoogleMapsEmbed({
  src,
  map,
  title,
  category = "functional",
  poster,
  className,
  style,
  ...rest
}: GoogleMapsEmbedProps) {
  return (
    <div
      className={className ? `cy-embed cy-google-maps ${className}` : "cy-embed cy-google-maps"}
      style={style}
    >
      <GatedFrame
        // The attributes of Google's own embed code.
        referrerPolicy="strict-origin-when-cross-origin"
        allowFullScreen
        loading="lazy"
        {...rest}
        src={src === undefined ? googleMapsEmbedUrl(map) : src}
        category={category}
        title={title}
        placeholder={
          <EmbedPlaceholder
            provider="Google Maps"
            privacyUrl="https://policies.google.com/privacy"
            category={category}
            title={title}
            poster={poster}
            icon={
              <svg className="cy-embed-icon" viewBox="0 0 48 48" aria-hidden="true">
                <circle cx="24" cy="24" r="24" fill="currentColor" opacity="0.25" />
                <path
                  d="M24 11a8 8 0 0 0-8 8c0 6 8 15 8 15s8-9 8-15a8 8 0 0 0-8-8zm0 11a3 3 0 1 1 0-6 3 3 0 0 1 0 6z"
                  fill="currentColor"
                />
              </svg>
            }
          />
        }
      />
    </div>
  );
}
