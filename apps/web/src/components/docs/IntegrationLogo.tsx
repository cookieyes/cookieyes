import type { ReactNode } from "react";

/**
 * Marks the logo folder has no usable file for, drawn here in the current colour: Google
 * Consent Mode takes its brand colour, and the custom integration and Amplitude take the ink
 * around it. Amplitude's brand rules ask to be
 * contacted before its logo goes on a website, so it shows a plain chart instead. The brand
 * rules of X, Crisp and Cloudflare are not checked yet, so they show a plain target, chat
 * bubble and cloud until they are.
 */
const DRAWN: Record<string, ReactNode> = {
  "google-consent-mode": (
    <path
      d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5l-8-3Zm-1.2 13.6-3.6-3.6 1.4-1.4 2.2 2.2 4.8-4.8 1.4 1.4-6.2 6.2Z"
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
