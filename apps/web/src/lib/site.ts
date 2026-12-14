import type { Metadata } from "next";

/**
 * The site's public origin, used wherever an absolute URL is written into a file that
 * crawlers read (robots.txt, sitemap.xml, llms.txt, the agent catalog and skills).
 *
 * Resolution order: NEXT_PUBLIC_SITE_URL when set; otherwise the deployment's own
 * production domain, which Vercel provides at build time, so a review deployment names
 * its own host and the real project names developers.cookieyes.com; otherwise that
 * domain. A file that names another host fails every crawler's same-host check.
 */
const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ??
  (vercelHost ? `https://${vercelHost}` : "https://developers.cookieyes.com")
).replace(/\/+$/, "");

/**
 * The production origin, fixed. Unlike SITE_URL it never follows the deployment: it is
 * what a page's Markdown names as the page's address and what an AI assistant is sent to,
 * since preview deployments sit behind sign-in and local hosts are unreachable.
 */
export const LIVE_SITE_URL = "https://developers.cookieyes.com";

export const SITE_NAME = "CookieYes for Developers";

/**
 * A page's own metadata: its title (suffixed by the root layout's template), description,
 * canonical URL and the matching Open Graph and Twitter text.
 *
 * Next merges `openGraph` and `twitter` shallowly, so a page that sets either replaces the
 * layout's object whole, file-based card image included; this rebuilds both in full and
 * names the shared image (app/opengraph-image.tsx) itself, or only the homepage would
 * carry one.
 */
export function pageMetadata({
  title,
  description,
  path,
  absoluteTitle = false,
}: {
  title: string;
  description?: string;
  path: string;
  /** Use `title` as the whole <title>, without the site-name suffix. */
  absoluteTitle?: boolean;
}): Metadata {
  const fullTitle = absoluteTitle ? title : `${title} | ${SITE_NAME}`;
  const image = { url: "/opengraph-image", width: 1200, height: 630, alt: SITE_NAME };
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title: fullTitle,
      description,
      url: path,
      siteName: SITE_NAME,
      type: "website",
      locale: "en_US",
      images: [image],
    },
    twitter: { card: "summary_large_image", title: fullTitle, description, images: [image] },
  };
}

/**
 * Whether this build loads GA4 and Clarity once consent allows. Only production builds
 * do, and never a Vercel preview deployment, so review traffic stays out of the GA4
 * property. DISABLE_TRACKING=1 switches them off for any other build, such as a review
 * project's own production deployment.
 */
export const TRACKING_ENABLED =
  process.env.NODE_ENV === "production" &&
  process.env.VERCEL_ENV !== "preview" &&
  process.env.DISABLE_TRACKING !== "1";

/**
 * Whether this build is the live site. SITE_URL cannot tell: it resolves to the production
 * domain on a preview too. Off production the docs menu notes that an AI assistant link
 * opens the live page, not the page being previewed.
 */
export const IS_LIVE_SITE =
  process.env.NODE_ENV === "production" && process.env.VERCEL_ENV !== "preview";

/** The page the playground loads in its iframe, which shows the SDK's own demo banner. */
export const PLAYGROUND_PREVIEW_PATH = "/playground/preview";

/** The skill an AI agent reads to install the banner, served by the agent-skills route. */
export const INSTALL_SKILL_PATH = "/.well-known/agent-skills/install-consent-banner/SKILL.md";

export const INSTALL_SKILL_URL = `${SITE_URL}${INSTALL_SKILL_PATH}`;

/** The prompt the hero's "Install with your AI agent" pill copies. */
export const AGENT_INSTALL_PROMPT = `Install CookieYes in my app: ${INSTALL_SKILL_URL}`;
