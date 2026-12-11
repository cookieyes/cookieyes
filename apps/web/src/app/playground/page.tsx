import type { Metadata } from "next";
import Link from "next/link";
import { InstallStrip } from "@/components/playground/InstallStrip";
import { PlaygroundSandbox } from "@/components/playground/PlaygroundSandbox";
import { BANNER_SIZE } from "@/lib/bundle-size";
import { pageMetadata } from "@/lib/site";
// The nav, footer and install section are markup ported from the design; their layout lives
// here. Without it they render as unstyled text with the logo on top of the wordmark.
import "../landing.css";
import sdkManifest from "../../../../../sdk/react/package.json";
import { MobileMenu } from "../MobileMenu";
import { MobileMenuGitHub } from "../MobileMenuGitHub";
import { SearchTriggers } from "../SearchTriggers";
import { MAIN_CONTENT_ID } from "../SkipLink";
import { SiteFooter } from "../sections/SiteFooter";
import { SiteNav } from "../sections/SiteNav";
import { StartWithInstall } from "../sections/StartWithInstall";

export const metadata: Metadata = pageMetadata({
  title: "Playground",
  description:
    "Change the banner's colours, wording and categories, watch it update live, and copy the setup code. No install, no account.",
  path: "/playground",
});

/**
 * The same shell as the landing page: nav, footer, and the install call to action, so the
 * playground reads as part of the site rather than a bare panel on a blank page.
 *
 * `MobileMenu` and `SearchTriggers` are the client components that give that ported markup
 * its behaviour: the burger and the search button. Without them those controls render but
 * do nothing.
 */
export default function PlaygroundPage() {
  return (
    <div className="cy-page cy-light cy-nolines">
      <SearchTriggers />
      <MobileMenu github={<MobileMenuGitHub />} />
      <SiteNav />

      <main id={MAIN_CONTENT_ID} className="cy-pg-main">
        <div className="cy-pg-glow" aria-hidden="true">
          <div className="cy-pg-glow-blob" data-glow-blob="1" />
          <div className="cy-pg-glow-dots" />
        </div>

        <nav className="cy-pg-crumbs" aria-label="Breadcrumb">
          <Link href="/">home</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">playground</span>
        </nav>

        <header className="cy-pg-intro">
          <h1>Playground</h1>
          <p>
            Try the banner before you install it. Change the config or use the controls, and see the
            result in the preview.
          </p>
        </header>

        <PlaygroundSandbox version={sdkManifest.version} />

        <InstallStrip
          proof={`Apache 2.0 licence \u00b7 ${BANNER_SIZE} gzip \u00b7 Zero-dependency core \u00b7 No account`}
        />
      </main>

      <StartWithInstall />
      <SiteFooter />
    </div>
  );
}
