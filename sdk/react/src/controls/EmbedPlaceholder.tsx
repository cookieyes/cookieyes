"use client";

import { _categoryLabel, _embedPlaceholderText, type ConsentCategory } from "@cookieyes/core";
import type { ReactNode } from "react";
import { useCategories } from "../hooks/useCategories.js";
import { useTranslations } from "../hooks/useTranslations.js";
import { _tryGetCookieYes } from "../runtime.js";

type EmbedPlaceholderProps = {
  /** The provider's name, filled into the placeholder text. */
  provider: string;
  privacyUrl: string;
  category: ConsentCategory;
  /** Names the content for screen readers. */
  title: string;
  /** An image the developer hosts, shown behind the text. */
  poster?: string | undefined;
  /** Says what kind of content waits here: a play button, a map pin. */
  icon: ReactNode;
};

/**
 * What `YouTubeEmbed` and `GoogleMapsEmbed` show until their category is granted: the
 * provider and the category in the visitor's language, a button that allows the category
 * for the whole site, and the provider's privacy policy, over an optional poster.
 */
export function EmbedPlaceholder({
  provider,
  privacyUrl,
  category,
  title,
  poster,
  icon,
}: EmbedPlaceholderProps) {
  const t = useTranslations();
  const categories = useCategories();
  const text = t.embedPlaceholder ?? _embedPlaceholderText;
  const label = _categoryLabel(
    category,
    t,
    categories,
    _tryGetCookieYes()?.getCategoryText(category),
  );
  const fill = (template: string) =>
    template.replace("{provider}", provider).replace("{category}", label);
  const privacyPolicy = fill(text.privacyPolicy);

  // Allows this one category for the whole site and keeps the visitor's other saved
  // choices, the same as the button `blockIframes()` draws.
  const allowCategory = () => {
    const manager = _tryGetCookieYes()?.manager;
    if (!manager) return;
    const granted = manager.committedCategories;
    manager.acceptSelected([...Object.keys(granted).filter((id) => granted[id]), category]);
  };

  return (
    <>
      {/* Only an image the developer hosts: the provider's own thumbnail would contact it
          before consent. */}
      {poster && <img className="cy-embed-poster" src={poster} alt="" loading="lazy" />}
      {/* biome-ignore lint/a11y/useSemanticElements: a fieldset would need a visible legend; the group only names which content this placeholder stands for. */}
      <div className="cy-embed-content" role="group" aria-label={title}>
        {icon}
        <p>{fill(text.message)}</p>
        <button className="cy-btn cy-btn-primary" type="button" onClick={allowCategory}>
          {fill(text.allow)}
        </button>
        <a
          href={privacyUrl}
          target="_blank"
          rel="noopener"
          aria-label={`${privacyPolicy} (${t.opensInNewTab})`}
        >
          {privacyPolicy}
        </a>
      </div>
    </>
  );
}
