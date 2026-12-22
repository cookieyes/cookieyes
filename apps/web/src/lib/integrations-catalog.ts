import { DEFAULT_FRAMEWORK, FRAMEWORKS, type Framework } from "./framework-docs";

/**
 * Every integration the docs describe, in one list: the header menu, the integrations hub and
 * the vendor count all read it, so none of them can disagree about what ships.
 *
 * `exports` names the `@cookieyes/scripts` exports behind an entry; a test fails when this list
 * and that package, or this list and the pages under content/shared/integrations, drift apart.
 * `frameworks` repeats each page's own `frameworks` front matter, and the same test compares them.
 */

export type IntegrationGroup =
  | "Google"
  | "Site analytics"
  | "Product analytics & data"
  | "Session replay & monitoring"
  | "Advertising pixels"
  | "Chat & embeds";

/** The order the groups appear in, in the header menu and on the hub. */
export const INTEGRATION_GROUPS: readonly IntegrationGroup[] = [
  "Google",
  "Site analytics",
  "Product analytics & data",
  "Session replay & monitoring",
  "Advertising pixels",
  "Chat & embeds",
];

/** The default categories the scripts package gates its integrations on. */
export type ConsentCategory = "analytics" | "advertisement" | "performance" | "functional";

export type Integration = {
  /** The page's slug under `integrations/`. */
  readonly slug: string;
  readonly name: string;
  /** One line for the hub card. */
  readonly blurb: string;
  readonly group: IntegrationGroup;
  /** `integration` is loaded by `@cookieyes/scripts`; `embed` is a component that gates its own content. */
  readonly kind: "integration" | "embed";
  /**
   * The consent category the script waits for when the site names none: its default in
   * `@cookieyes/scripts`. Null for embeds, for Google Consent Mode, which is a signal to
   * Google's tags rather than a script of its own, and for Cloudflare Zaraz, which follows
   * every category the site maps to a Zaraz purpose.
   */
  readonly category: ConsentCategory | null;
  /** The vendor's brand colour, which its glyph in the menu takes on hover. */
  readonly brand: string;
  /** The `@cookieyes/scripts` exports behind this entry. Empty for embeds. */
  readonly exports: readonly string[];
  readonly frameworks: readonly Framework[];
};

const ALL: readonly Framework[] = FRAMEWORKS;
const NO_ASTRO_OR_CORE: readonly Framework[] = [
  "nextjs",
  "react",
  "vue",
  "nuxt",
  "svelte",
  "sveltekit",
  "tanstackstart",
];
const REACT_ONLY: readonly Framework[] = ["nextjs", "react", "tanstackstart", "core"];

// biome-ignore format: one entry per line keeps the list scannable and its drift test simple
export const INTEGRATIONS: readonly Integration[] = [
  { slug: "ga4", name: "Google Analytics 4", blurb: "Load GA4 and keep its Consent Mode signals up to date.", group: "Google", kind: "integration", category: "analytics", brand: "#E37400", exports: ["ga4"], frameworks: ALL },
  { slug: "google-tag-manager", name: "Google Tag Manager", blurb: "Load your container and keep its Consent Mode signals up to date.", group: "Google", kind: "integration", category: "analytics", brand: "#4285F4", exports: ["googleTagManager"], frameworks: ALL },
  { slug: "google-ads", name: "Google Ads", blurb: "Load conversion tracking and keep its Consent Mode signals up to date.", group: "Google", kind: "integration", category: "advertisement", brand: "#4285F4", exports: ["googleAds"], frameworks: ALL },
  { slug: "google-consent-mode", name: "Google Consent Mode v2", blurb: "Tell Google tags what the visitor allowed, with one default snippet.", group: "Google", kind: "integration", category: null, brand: "#34A853", exports: ["bootstrapGoogleConsentMode", "googleConsentModeSnippet"], frameworks: ALL },
  { slug: "ahrefs-analytics", name: "Ahrefs Web Analytics", blurb: "Load Ahrefs only after analytics consent.", group: "Site analytics", kind: "integration", category: "analytics", brand: "#FF7A00", exports: ["ahrefsAnalytics"], frameworks: ALL },
  { slug: "cloudflare-zaraz", name: "Cloudflare Zaraz", blurb: "Keep Zaraz's consent purposes in step with the visitor's choice, so your banner is the only consent pop-up.", group: "Site analytics", kind: "integration", category: null, brand: "#F38020", exports: ["cloudflareZaraz"], frameworks: ALL },
  { slug: "matomo", name: "Matomo", blurb: "Load Matomo only after analytics consent, or count visits cookie-free until then.", group: "Site analytics", kind: "integration", category: "analytics", brand: "#3152A0", exports: ["matomoAnalytics", "matomoEvent", "matomoPageView"], frameworks: ALL },
  { slug: "plausible-analytics", name: "Plausible Analytics", blurb: "Load Plausible only after analytics consent, and stop it sending after a withdrawal.", group: "Site analytics", kind: "integration", category: "analytics", brand: "#5850EC", exports: ["plausibleAnalytics", "plausibleEvent"], frameworks: ALL },
  { slug: "vercel-analytics", name: "Vercel Web Analytics", blurb: "Start Vercel's own package only after analytics consent, and drop everything after a withdrawal.", group: "Site analytics", kind: "integration", category: "analytics", brand: "var(--cy-fg)", exports: ["vercelAnalytics", "vercelBeforeSend"], frameworks: ALL },
  { slug: "posthog", name: "PostHog", blurb: "Turn PostHog capture on and off with consent.", group: "Product analytics & data", kind: "integration", category: "analytics", brand: "#F54E00", exports: ["posthog", "posthogSync"], frameworks: ALL },
  { slug: "mixpanel", name: "Mixpanel", blurb: "Load Mixpanel only after analytics consent, or keep it silent until then.", group: "Product analytics & data", kind: "integration", category: "analytics", brand: "#7856FF", exports: ["mixpanel", "mixpanelIdentify", "mixpanelPeopleSet", "mixpanelRegister", "mixpanelReset", "mixpanelSync", "mixpanelTrack"], frameworks: ALL },
  { slug: "segment", name: "Segment", blurb: "Load Segment only after analytics consent.", group: "Product analytics & data", kind: "integration", category: "analytics", brand: "#52BD94", exports: ["segment"], frameworks: ALL },
  { slug: "amplitude", name: "Amplitude", blurb: "Start Amplitude only after analytics consent, and delete its cookies and storage after a withdrawal.", group: "Product analytics & data", kind: "integration", category: "analytics", brand: "var(--cy-fg)", exports: ["amplitudeAnalytics", "amplitudeIdentify", "amplitudeReset", "amplitudeSetUserId", "amplitudeTrack"], frameworks: ALL },
  { slug: "hotjar", name: "Hotjar", blurb: "Load Hotjar only after analytics consent.", group: "Session replay & monitoring", kind: "integration", category: "analytics", brand: "#FF3C00", exports: ["hotjar", "hotjarEvent", "hotjarIdentify", "hotjarStateChange"], frameworks: REACT_ONLY },
  { slug: "microsoft-clarity", name: "Microsoft Clarity", blurb: "Load Clarity only after analytics consent.", group: "Session replay & monitoring", kind: "integration", category: "analytics", brand: "#0078D4", exports: ["clarity"], frameworks: ALL },
  { slug: "sentry", name: "Sentry", blurb: "Match Sentry's error reports, tracing and Session Replay to the visitor's consent.", group: "Session replay & monitoring", kind: "integration", category: "performance", brand: "var(--cy-fg)", exports: ["sentry", "sentryOptions", "sentryReplay"], frameworks: ALL },
  { slug: "vercel-speed-insights", name: "Vercel Speed Insights", blurb: "Start Speed Insights only after performance consent, and stop it sending after a withdrawal.", group: "Session replay & monitoring", kind: "integration", category: "performance", brand: "var(--cy-fg)", exports: ["speedInsightsBeforeSend", "vercelSpeedInsights"], frameworks: ALL },
  { slug: "meta-pixel", name: "Meta Pixel", blurb: "Load the pixel only after advertising consent.", group: "Advertising pixels", kind: "integration", category: "advertisement", brand: "#0866FF", exports: ["metaPixel"], frameworks: ALL },
  { slug: "linkedin-insight", name: "LinkedIn Insight Tag", blurb: "Load the Insight Tag only after advertising consent, with conversions dropped after a withdrawal.", group: "Advertising pixels", kind: "integration", category: "advertisement", brand: "#0A66C2", exports: ["linkedinInsight", "linkedinSetUserData", "linkedinTrack"], frameworks: ALL },
  { slug: "tiktok-pixel", name: "TikTok Pixel", blurb: "Load the pixel only after advertising consent, with TikTok's consent signal.", group: "Advertising pixels", kind: "integration", category: "advertisement", brand: "#FE2C55", exports: ["tiktokIdentify", "tiktokPage", "tiktokPixel", "tiktokTrack"], frameworks: ALL },
  { slug: "microsoft-uet", name: "Microsoft Advertising", blurb: "Load the UET tag only after advertising consent, with Microsoft's consent signal.", group: "Advertising pixels", kind: "integration", category: "advertisement", brand: "#00A4EF", exports: ["microsoftUet", "uetEvent", "uetPageLoad"], frameworks: ALL },
  { slug: "reddit-pixel", name: "Reddit Pixel", blurb: "Load the pixel only after advertising consent, and stop it after a withdrawal.", group: "Advertising pixels", kind: "integration", category: "advertisement", brand: "#FF4500", exports: ["redditPixel", "redditTrack"], frameworks: ALL },
  { slug: "x-pixel", name: "X (Twitter) Pixel", blurb: "Load the pixel only after advertising consent, and stop its calls and cookies after a withdrawal.", group: "Advertising pixels", kind: "integration", category: "advertisement", brand: "var(--cy-fg)", exports: ["xPixel", "xTrack"], frameworks: ALL },
  { slug: "crisp", name: "Crisp", blurb: "Load the chat only after functional consent, or when the visitor opens it, and hide it after a withdrawal.", group: "Chat & embeds", kind: "integration", category: "functional", brand: "#1972F5", exports: ["crisp", "crispClose", "crispEvent", "crispHide", "crispIdentify", "crispOpen", "crispReset", "crispShow"], frameworks: ALL },
  { slug: "youtube", name: "YouTube", blurb: "Embed a video that contacts YouTube only after the visitor allows it.", group: "Chat & embeds", kind: "embed", category: null, brand: "#FF0000", exports: [], frameworks: NO_ASTRO_OR_CORE },
  { slug: "google-maps", name: "Google Maps", blurb: "Embed a map that contacts Google only after the visitor allows it.", group: "Chat & embeds", kind: "embed", category: null, brand: "#34A853", exports: [], frameworks: NO_ASTRO_OR_CORE },
];

/** The page that teaches a reader to load any other script behind consent. */
export const CUSTOM_INTEGRATION = {
  slug: "custom-integration",
  name: "Build your own",
  blurb: "Load any other script after consent in a few lines.",
  exports: ["customScript"],
} as const;

/** Value exports of `@cookieyes/scripts` that are plumbing, not an integration. */
export const SCRIPTS_INTERNALS: readonly string[] = ["createQueue", "flushQueue", "safeCall"];

/**
 * How many entries the header menu lists, embeds included, so the number above the list always
 * matches the list. Counting script integrations alone once left it short by the embeds.
 */
export function integrationCount(): number {
  return INTEGRATIONS.length;
}

/** The entry behind an integrations page slug, or undefined for the hub and the custom page. */
export function integrationBySlug(slug: string): Integration | undefined {
  return INTEGRATIONS.find((entry) => entry.slug === slug);
}

export function integrationsInGroup(group: IntegrationGroup): readonly Integration[] {
  return INTEGRATIONS.filter((entry) => entry.group === group);
}

/**
 * Where an integration's page lives for a framework. Defaults to the framework the docs open on;
 * an integration that framework lacks falls back to the first one that has it.
 */
export function integrationHref(
  entry: Pick<Integration, "slug" | "frameworks">,
  framework: Framework = DEFAULT_FRAMEWORK,
): string {
  const target = entry.frameworks.includes(framework)
    ? framework
    : (entry.frameworks[0] ?? framework);
  return `/docs/${target}/integrations/${entry.slug}`;
}

export const INTEGRATIONS_HUB_HREF = `/docs/${DEFAULT_FRAMEWORK}/integrations`;
export const CUSTOM_INTEGRATION_HREF = `/docs/${DEFAULT_FRAMEWORK}/integrations/${CUSTOM_INTEGRATION.slug}`;

/**
 * The integrations page slug a docs page path names, for any framework: `integrations/<slug>`
 * under `<framework>/`, with or without a file extension. Null for every other page and the hub.
 */
export function integrationSlugOf(path: string): string | null {
  const match = /(?:^|\/)integrations\/([^/.]+)(?:\.mdx?)?$/.exec(path);
  return match?.[1] ?? null;
}
