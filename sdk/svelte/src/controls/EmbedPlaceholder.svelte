<script lang="ts">
import { _categoryLabel, _embedPlaceholderText, type ConsentCategory } from "@cookieyes/core";
import type { Snippet } from "svelte";
import { useCategories } from "../hooks/useCategories.js";
import { _useRuntime } from "../hooks/useRuntime.js";
import { useTranslations } from "../hooks/useTranslations.svelte.js";

// What YouTubeEmbed and GoogleMapsEmbed show until their category is granted: the provider and
// the category in the visitor's language, a button that allows the category for the whole site,
// and the provider's privacy policy, over an optional poster. `icon` says what kind of content
// waits here.
const {
  provider,
  privacyUrl,
  category,
  title,
  poster,
  icon,
}: {
  provider: string;
  privacyUrl: string;
  category: ConsentCategory;
  title: string;
  poster?: string | undefined;
  icon: Snippet;
} = $props();

const runtime = _useRuntime("<EmbedPlaceholder>");
const t = useTranslations();
const categories = useCategories();

const text = $derived(t.embedPlaceholder ?? _embedPlaceholderText);
const label = $derived(_categoryLabel(category, t, categories, runtime.getCategoryText(category)));
const fill = (template: string) =>
  template.replace("{provider}", provider).replace("{category}", label);
const privacyPolicy = $derived(fill(text.privacyPolicy));

// Allows this one category for the whole site and keeps the visitor's other saved choices, the
// same as the button `blockIframes()` draws.
function allowCategory() {
  const granted = runtime.manager.committedCategories;
  runtime.manager.acceptSelected([...Object.keys(granted).filter((id) => granted[id]), category]);
}
</script>

<!-- Only an image the developer hosts: the provider's own thumbnail would contact it before
     consent. -->
{#if poster}
  <img class="cy-embed-poster" src={poster} alt="" loading="lazy" />
{/if}
<div class="cy-embed-content" role="group" aria-label={title}>
  {@render icon()}
  <p>{fill(text.message)}</p>
  <button class="cy-btn cy-btn-primary" type="button" onclick={allowCategory}
    >{fill(text.allow)}</button
  >
  <a
    href={privacyUrl}
    target="_blank"
    rel="noopener"
    aria-label={`${privacyPolicy} (${t.opensInNewTab})`}>{privacyPolicy}</a
  >
</div>
