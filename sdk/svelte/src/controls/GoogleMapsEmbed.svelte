<script lang="ts">
import { googleMapsEmbedUrl } from "@cookieyes/core";
import { _useRuntime } from "../hooks/useRuntime.js";
import EmbedPlaceholder from "./EmbedPlaceholder.svelte";
import GatedFrame from "./GatedFrame.svelte";
import type { GoogleMapsEmbedProps } from "./types.js";

// A Google map that loads only while its category is consented to. Until then it shows a
// placeholder with a button that allows the category. Both fill one 4:3 box, so nothing moves
// when they swap. `class` and `style` go to that box; size it with your own class, because the
// SDK writes no inline styles. The other attributes go to the iframe.
const {
  src: pasted,
  map,
  title,
  category = "functional",
  poster,
  class: className,
  style,
  ...rest
}: GoogleMapsEmbedProps = $props();

// Only for the error message when the provider is missing; the placeholder reads the runtime.
_useRuntime("<GoogleMapsEmbed>");

const src = $derived(pasted === undefined ? googleMapsEmbedUrl(map) : pasted);
</script>

<div class={["cy-embed", "cy-google-maps", className]} {style}>
  <!-- The first three attributes are the ones of Google's own embed code. -->
  <GatedFrame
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
        provider="Google Maps"
        privacyUrl="https://policies.google.com/privacy"
        {category}
        {title}
        {poster}
      >
        {#snippet icon()}
          <svg class="cy-embed-icon" viewBox="0 0 48 48" aria-hidden="true">
            <circle cx="24" cy="24" r="24" fill="currentColor" opacity="0.25" />
            <path
              d="M24 11a8 8 0 0 0-8 8c0 6 8 15 8 15s8-9 8-15a8 8 0 0 0-8-8zm0 11a3 3 0 1 1 0-6 3 3 0 0 1 0 6z"
              fill="currentColor"
            />
          </svg>
        {/snippet}
      </EmbedPlaceholder>
    {/snippet}
  </GatedFrame>
</div>
