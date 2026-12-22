import type { CSSProperties, ReactNode } from "react";
import {
  CUSTOM_INTEGRATION,
  CUSTOM_INTEGRATION_HREF,
  INTEGRATION_GROUPS,
  INTEGRATIONS_HUB_HREF,
  integrationCount,
  integrationHref,
  integrationsInGroup,
} from "@/lib/integrations-catalog";
import { NavDropdown } from "./NavDropdown";

/**
 * The vendor marks in public/figma-logos, used as masks so each one draws as a single-colour
 * glyph: muted at rest and the vendor's brand colour on hover, as the menu's design has it.
 */
const GLYPH_MASK: Record<string, string> = {
  ga4: "ga4.svg",
  "google-tag-manager": "google-tag-manager.svg",
  "google-ads": "google-ads.svg",
  "ahrefs-analytics": "ahrefs.svg",
  matomo: "matomo.svg",
  "plausible-analytics": "plausible-analytics.svg",
  "vercel-analytics": "vercel-analytics-light.svg",
  posthog: "posthog-light.svg",
  mixpanel: "mixpanel-light.png",
  segment: "segment.svg",
  hotjar: "hotjar.svg",
  "microsoft-clarity": "clarity-color.png",
  sentry: "sentry-light.svg",
  "vercel-speed-insights": "vercel-analytics-light.svg",
  "meta-pixel": "meta.svg",
  "tiktok-pixel": "tiktok-pixel-light.svg",
  "microsoft-uet": "microsoft-uet.svg",
  "google-maps": "google-maps.svg",
};

/**
 * Drawn here because the logo folder has no single-colour mark for them: LinkedIn's file sits
 * on a white square, Reddit's on a white circle and YouTube's play button is white, which a
 * mask turns into a plain block.
 * Crisp's file is a white bubble on a blue square, which a mask also turns into a block, so the
 * menu draws the bubble. Amplitude, the X Pixel and Cloudflare Zaraz have no file, so they get
 * the same plain mark as their cards (see IntegrationLogo).
 */
const GLYPH_PATH: Record<string, ReactNode> = {
  "google-consent-mode": (
    <path
      d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5l-8-3Zm-1.2 13.6-3.6-3.6 1.4-1.4 2.2 2.2 4.8-4.8 1.4 1.4-6.2 6.2Z"
      fill="currentColor"
    />
  ),
  "linkedin-insight": (
    <path
      fillRule="evenodd"
      d="M4 2h16a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Zm3 5.5a1.6 1.6 0 1 0 0-3.2 1.6 1.6 0 0 0 0 3.2ZM5.6 9.5v9h2.9v-9H5.6Zm4.7 0v9h2.9v-4.6c0-1.2.4-2.3 1.9-2.3s1.6 1.3 1.6 2.4v4.5h2.9v-5.1c0-2.6-.6-4.2-3.5-4.2-1.4 0-2.4.7-2.9 1.5V9.5h-2.8Z"
      fill="currentColor"
    />
  ),
  "reddit-pixel": <path d="M12 0C5.373 0 0 5.373 0 12c0 3.314 1.343 6.314 3.515 8.485l-2.286 2.286C.775 23.225 1.097 24 1.738 24H12c6.627 0 12-5.373 12-12S18.627 0 12 0Zm4.388 3.199c1.104 0 1.999.895 1.999 1.999 0 1.105-.895 2-1.999 2-.946 0-1.739-.657-1.947-1.539v.002c-1.147.162-2.032 1.15-2.032 2.341v.007c1.776.067 3.4.567 4.686 1.363.473-.363 1.064-.58 1.707-.58 1.547 0 2.802 1.254 2.802 2.802 0 1.117-.655 2.081-1.601 2.531-.088 3.256-3.637 5.876-7.997 5.876-4.361 0-7.905-2.617-7.998-5.87-.954-.447-1.614-1.415-1.614-2.538 0-1.548 1.255-2.802 2.803-2.802.645 0 1.239.218 1.712.585 1.275-.79 2.881-1.291 4.64-1.365v-.01c0-1.663 1.263-3.034 2.88-3.207.188-.911.993-1.595 1.959-1.595Zm-8.085 8.376c-.784 0-1.459.78-1.506 1.797-.047 1.016.64 1.429 1.426 1.429.786 0 1.371-.369 1.418-1.385.047-1.017-.553-1.841-1.338-1.841Zm7.406 0c-.786 0-1.385.824-1.338 1.841.047 1.017.634 1.385 1.418 1.385.785 0 1.473-.413 1.426-1.429-.046-1.017-.721-1.797-1.506-1.797Zm-3.703 4.013c-.974 0-1.907.048-2.77.135-.147.015-.241.168-.183.305.483 1.154 1.622 1.964 2.953 1.964 1.33 0 2.47-.81 2.953-1.964.057-.137-.037-.29-.184-.305-.863-.087-1.795-.135-2.769-.135Z" fill="currentColor" />,
  amplitude: (
    <path
      d="M3 3v18h18M7 15l4-4 3 3 6-6"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  ),
  "x-pixel": (
    <path
      d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 6a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    />
  ),
  crisp: (
    <path
      d="M4 5h16v11H9l-5 4V5Z"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
    />
  ),
  "cloudflare-zaraz": (
    <path
      d="M7 18a4 4 0 0 1-.6-7.95A5.5 5.5 0 0 1 17.2 9 4.5 4.5 0 0 1 17 18H7Z"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
    />
  ),
  youtube: (
    <path
      fillRule="evenodd"
      d="M5 4.5h14A3.5 3.5 0 0 1 22.5 8v8a3.5 3.5 0 0 1-3.5 3.5H5A3.5 3.5 0 0 1 1.5 16V8A3.5 3.5 0 0 1 5 4.5Zm5 4.2v6.6l5.6-3.3L10 8.7Z"
      fill="currentColor"
    />
  ),
};

function Glyph({ slug }: { slug: string }) {
  const mask = GLYPH_MASK[slug];
  if (mask) {
    return (
      <span
        className="cy-nav-icon cy-nav-icon-mask"
        aria-hidden="true"
        style={{ "--glyph": `url("/figma-logos/${mask}")` } as CSSProperties}
      />
    );
  }
  return (
    <span className="cy-nav-icon" aria-hidden="true">
      <svg width="16" height="16" viewBox="0 0 24 24">
        {GLYPH_PATH[slug]}
      </svg>
    </span>
  );
}

function Arrow() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </svg>
  );
}

/** The groups two to a column, so three columns sit beside the aside. */
const COLUMNS = [0, 2, 4].map((start) => INTEGRATION_GROUPS.slice(start, start + 2));

/** The header's Integrations menu, filled from the catalog so it lists exactly what ships. */
export function IntegrationsMenu() {
  return (
    <NavDropdown
      label="Integrations"
      className="cy-nav-dd-wide"
      panelClassName="cy-nav-panel cy-nav-panel-int"
    >
      <div className="cy-nav-aside">
        <span className="cy-nav-eyebrow">Integrations</span>
        <span className="cy-nav-title">{integrationCount()} integrations, gated in code.</span>
        <span className="cy-nav-blurb">
          Each one is mapped to a consent category.
        </span>
        <code className="cy-nav-snippet" data-terminal="1">
          <span className="cy-nav-snippet-tag">{"<GatedScript"}</span>
          {"\n  "}
          <span className="cy-nav-snippet-attr">id</span>={'"'}
          <span className="cy-nav-snippet-str">tool</span>
          {'"\n  '}
          <span className="cy-nav-snippet-attr">src</span>={'"'}
          <span className="cy-nav-snippet-str">/tool.js</span>
          {'"\n  '}
          <span className="cy-nav-snippet-attr">category</span>={'"'}
          <span className="cy-nav-snippet-str">analytics</span>
          {'"\n'}
          <span className="cy-nav-snippet-tag">{"/>"}</span>
        </code>
        <div className="cy-nav-aside-links">
          <a href={INTEGRATIONS_HUB_HREF} className="cy-nav-foot">
            All integrations
            <Arrow />
          </a>
          <a href={CUSTOM_INTEGRATION_HREF} className="cy-nav-foot">
            {CUSTOM_INTEGRATION.name}
            <Arrow />
          </a>
        </div>
      </div>
      {COLUMNS.map((groups) => (
        <div key={groups.join()} className="cy-nav-int-col">
          {groups.map((group) => (
            <div key={group} className="cy-nav-int-group">
              <span className="cy-nav-eyebrow">{group}</span>
              {integrationsInGroup(group).map((entry) => (
                <a
                  key={entry.slug}
                  href={integrationHref(entry)}
                  className="cy-nav-item cy-nav-item-compact"
                  style={{ "--brand": entry.brand } as CSSProperties}
                >
                  <Glyph slug={entry.slug} />
                  <span className="cy-nav-item-name">{entry.name}</span>
                </a>
              ))}
            </div>
          ))}
        </div>
      ))}
    </NavDropdown>
  );
}

/** The same vendor mark, for the mobile menu's items and its category logo stacks. */
export const IntegrationGlyph = Glyph;
