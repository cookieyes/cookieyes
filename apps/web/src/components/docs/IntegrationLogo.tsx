import type { ReactNode } from "react";

/**
 * Marks the logo folder has no usable file for, drawn here in the current colour: Google
 * Consent Mode and the two embeds take their brand colour from the catalog, and the custom
 * integration and Amplitude take the ink around it. Amplitude's brand rules ask to be
 * contacted before its logo goes on a website, so it shows a plain chart instead.
 */
const DRAWN: Record<string, ReactNode> = {
  "google-consent-mode": (
    <path
      d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5l-8-3Zm-1.2 13.6-3.6-3.6 1.4-1.4 2.2 2.2 4.8-4.8 1.4 1.4-6.2 6.2Z"
      fill="currentColor"
    />
  ),
  youtube: (
    <path
      fillRule="evenodd"
      d="M5 4.5h14A3.5 3.5 0 0 1 22.5 8v8a3.5 3.5 0 0 1-3.5 3.5H5A3.5 3.5 0 0 1 1.5 16V8A3.5 3.5 0 0 1 5 4.5Zm5 4.2v6.6l5.6-3.3L10 8.7Z"
      fill="currentColor"
    />
  ),
  "google-maps": (
    <path
      fillRule="evenodd"
      d="M12 1.5a7.5 7.5 0 0 0-7.5 7.5c0 5.6 7.5 13.5 7.5 13.5s7.5-7.9 7.5-13.5A7.5 7.5 0 0 0 12 1.5Zm0 10.2a2.7 2.7 0 1 0 0-5.4 2.7 2.7 0 0 0 0 5.4Z"
      fill="currentColor"
    />
  ),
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
  "custom-integration": (
    <path
      d="m8 7-5 5 5 5M16 7l5 5-5 5M13.5 5l-3 14"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  ),
};

const DRAWN_COLOR: Record<string, string> = {
  "google-consent-mode": "#34A853",
  youtube: "#FF0000",
  "google-maps": "#34A853",
};

/**
 * One integration's mark. Every other mark is a file in public/figma-logos that the
 * `.cy-int-logo[data-cy-logo]` rules in components.css paint, so the hub cards, the sidebar
 * rail and the mobile drawer all show the same logo, in both themes.
 */
export function IntegrationLogo({ slug }: { slug: string }) {
  const drawn = DRAWN[slug];
  const color = DRAWN_COLOR[slug];
  return (
    <span
      className="cy-int-logo"
      data-cy-logo={slug}
      aria-hidden="true"
      style={color ? { color } : undefined}
    >
      {drawn ? (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          {drawn}
        </svg>
      ) : null}
    </span>
  );
}
