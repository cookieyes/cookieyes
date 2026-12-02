<script lang="ts">
import { youTubeEmbedUrl } from "@cookieyes/core";
import { _useRuntime } from "../hooks/useRuntime.js";
import EmbedPlaceholder from "./EmbedPlaceholder.svelte";
import GatedFrame from "./GatedFrame.svelte";
import type { YouTubeEmbedProps } from "./types.js";

// A YouTube player that loads only while its category is consented to. Until then it shows a
// placeholder with a button that allows the category. Both fill one 16:9 box, so nothing moves
// when they swap. `class` and `style` go to that box; size it with your own class, because the
// SDK writes no inline styles. The other attributes go to the iframe.
const {
  videoId,
  playlistId,
  params,
  domain,
  title,
  category = "advertisement",
  poster,
  class: className,
  style,
  ...rest
}: YouTubeEmbedProps = $props();

// Only for the error message when the provider is missing; the placeholder reads the runtime.
_useRuntime("<YouTubeEmbed>");

const src = $derived(
  youTubeEmbedUrl(
    videoId === undefined ? { playlistId, params, domain } : { videoId, params, domain },
  ),
);
</script>

<div class={["cy-embed", "cy-youtube", className]} {style}>
  <!-- The first four attributes are the ones of YouTube's own embed code. -->
  <GatedFrame
    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
    referrerpolicy="strict-origin-when-cross-origin"
    allowfullscreen
    loading="lazy"
    {...rest}
    {src}
    {category}
    {title}
  >
    {#snippet placeholder()}
      <EmbedPlaceholder
        provider="YouTube"
        privacyUrl="https://policies.google.com/privacy"
        {category}
        {title}
        {poster}
      >
        {#snippet icon()}
          <svg class="cy-embed-icon" viewBox="0 0 48 48" aria-hidden="true">
            <circle cx="24" cy="24" r="24" fill="currentColor" opacity="0.25" />
            <path d="M19 15v18l15-9z" fill="currentColor" />
          </svg>
        {/snippet}
      </EmbedPlaceholder>
    {/snippet}
  </GatedFrame>
</div>
