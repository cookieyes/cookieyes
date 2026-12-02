"use client";

import {
  type ConsentCategory,
  type YouTubeEmbedUrlOptions,
  youTubeEmbedUrl,
} from "@cookieyes/core";
import { EmbedPlaceholder } from "./EmbedPlaceholder.js";
import { GatedFrame, type GatedFrameProps } from "./GatedFrame.js";

export type YouTubeEmbedProps = Omit<
  GatedFrameProps,
  "src" | "category" | "placeholder" | "title" | "width" | "height"
> &
  YouTubeEmbedUrlOptions & {
    /** Names the video for screen readers. */
    title: string;
    /** The category the player waits for. Defaults to `advertisement`. */
    category?: ConsentCategory | undefined;
    /** An image you host, shown behind the placeholder. Nothing is fetched from YouTube. */
    poster?: string | undefined;
  };

/**
 * A YouTube player that loads only while its category is consented to. Until then it
 * shows a placeholder with a button that allows the category. Both fill one 16:9 box,
 * so nothing moves when they swap. `className` and `style` go to that box; size it with
 * your own class, because the SDK writes no inline styles. The other attributes go to
 * the iframe.
 */
export function YouTubeEmbed({
  videoId,
  playlistId,
  params,
  domain,
  title,
  category = "advertisement",
  poster,
  className,
  style,
  ...rest
}: YouTubeEmbedProps) {
  return (
    <div
      className={className ? `cy-embed cy-youtube ${className}` : "cy-embed cy-youtube"}
      style={style}
    >
      <GatedFrame
        // The attributes of YouTube's own embed code.
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        referrerPolicy="strict-origin-when-cross-origin"
        allowFullScreen
        loading="lazy"
        {...rest}
        src={youTubeEmbedUrl(
          videoId === undefined ? { playlistId, params, domain } : { videoId, params, domain },
        )}
        category={category}
        title={title}
        placeholder={
          <EmbedPlaceholder
            provider="YouTube"
            privacyUrl="https://policies.google.com/privacy"
            category={category}
            title={title}
            poster={poster}
            icon={
              <svg className="cy-embed-icon" viewBox="0 0 48 48" aria-hidden="true">
                <circle cx="24" cy="24" r="24" fill="currentColor" opacity="0.25" />
                <path d="M19 15v18l15-9z" fill="currentColor" />
              </svg>
            }
          />
        }
      />
    </div>
  );
}
