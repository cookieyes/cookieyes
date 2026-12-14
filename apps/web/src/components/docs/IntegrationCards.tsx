"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { DEFAULT_FRAMEWORK, type Framework, frameworkOf } from "@/lib/framework-docs";
import {
  CUSTOM_INTEGRATION,
  INTEGRATIONS,
  type Integration,
  integrationHref,
} from "@/lib/integrations-catalog";
import { IntegrationLogo } from "./IntegrationLogo";

/**
 * The Integrations hub: a card for every integration the SDK ships, then the embeds and
 * Build your own, all read from the catalog so the hub can never list a vendor that has no
 * page. The page puts its headings in MDX so they reach the table of contents, and mounts
 * this once per section. A card opens its page under the framework the reader is on, or under the first
 * framework that has it when theirs does not (Hotjar is not published for Vue, say).
 */
export function IntegrationCards({ section }: { section: "tools" | "embeds" | "custom" }) {
  const framework = frameworkOf(usePathname()) ?? DEFAULT_FRAMEWORK;
  const tools = INTEGRATIONS.filter((entry) => entry.kind === "integration");
  // The embeds are components for the frameworks that have them; a reader on another one
  // is not shown a card that would send them away.
  const embeds = INTEGRATIONS.filter(
    (entry) => entry.kind === "embed" && entry.frameworks.includes(framework),
  );

  if (section === "tools") return <CardGrid entries={tools} framework={framework} />;
  if (section === "embeds") return <CardGrid entries={embeds} framework={framework} />;
  return (
    <div className="cy-int-grid">
      <Link
        className="cy-doc-card"
        href={`/docs/${framework}/integrations/${CUSTOM_INTEGRATION.slug}`}
      >
        <IntegrationLogo slug={CUSTOM_INTEGRATION.slug} />
        <h3>{CUSTOM_INTEGRATION.name}</h3>
        <p>{CUSTOM_INTEGRATION.blurb}</p>
      </Link>
    </div>
  );
}

function CardGrid({
  entries,
  framework,
}: {
  entries: readonly Integration[];
  framework: Framework;
}) {
  return (
    <div className="cy-int-grid">
      {entries.map((entry) => (
        <Link key={entry.slug} className="cy-doc-card" href={integrationHref(entry, framework)}>
          <IntegrationLogo slug={entry.slug} />
          <h3>{entry.name}</h3>
          <p>{entry.blurb}</p>
        </Link>
      ))}
    </div>
  );
}
