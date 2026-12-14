// Notebook, not docs: the page components are paired with the layout they render
// under, and src/app/docs/layout.tsx uses the notebook layout for its top header.
import { getBreadcrumbItems } from "fumadocs-core/breadcrumb";
import { DocsBody, DocsDescription, DocsPage, DocsTitle } from "fumadocs-ui/layouts/notebook/page";
import { createRelativeLink } from "fumadocs-ui/mdx";
import type { MDXComponents } from "mdx/types";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { type ComponentProps, Fragment } from "react";
import { MAIN_CONTENT_ID } from "@/app/SkipLink";
import {
  ComponentPropsTable,
  type ComponentPropsTableProps,
} from "@/components/docs/ComponentPropsTable";
import { LinkedDescription } from "@/components/docs/LinkedDescription";
import { PmSplit } from "@/components/docs/PmSplit";
import { SidebarBadge } from "@/components/docs/SidebarBadge";
import { TocFooter } from "@/components/docs/TocFooter";
import { JsonLd } from "@/components/JsonLd";
import { getMDXComponents } from "@/components/mdx";
import {
  FRAMEWORK_LABEL,
  type Framework,
  frameworkOf,
  resolveDocsHref,
  sharedPath,
} from "@/lib/framework-docs";
import { IS_LIVE_SITE, pageMetadata, SITE_URL } from "@/lib/site";
import { source } from "@/lib/source";
import { findNeighbourInSection, withUnlistedPagesInTheirRoot } from "@/lib/unlisted-pages";

/** A page's Markdown address: its own address plus `.md` (proxy.ts rewrites it to app/api/md). */
function markdownUrl(slugs: string[]): string {
  return `/docs${slugs.length ? `/${slugs.join("/")}` : ""}.md`;
}

const REPO = "https://github.com/cookieyes/cookieyes";

/**
 * Where a reader edits this page, and where they report a problem with it.
 *
 * A framework page's own file is a generated wrapper (scripts/generate-framework-docs.mjs),
 * so "Edit page" points at the shared body the text actually lives in.
 */
function editUrl(slugs: string[], path: string): string {
  const file = frameworkOf(slugs) ? `shared/${sharedPath(path)}` : `docs/${path}`;
  return `${REPO}/edit/main/apps/web/content/${file}`;
}

/**
 * MDX link components for a page under one framework. Bodies are written with
 * framework-less links (`/docs/hooks/use-consent`); these send the reader to that page
 * under their own framework, or under the first one that has it. `Card` needs the same
 * treatment as `a` because Fumadocs' Card renders its own Link, not the MDX `a`.
 */
function frameworkLinkComponents(
  framework: Framework | null,
  page: NonNullable<ReturnType<typeof source.getPage>>,
): MDXComponents {
  const exists = (fw: Framework, rest: string) =>
    source.getPage([fw, ...rest.split("/")]) !== undefined;
  const relative = createRelativeLink(source, page);
  const resolve = (href: string | undefined) =>
    typeof href === "string" ? resolveDocsHref(href, framework, exists) : href;

  const Card = getMDXComponents().Card as (props: ComponentProps<"a">) => React.ReactNode;

  return {
    a: (props: ComponentProps<"a">) => relative({ ...props, href: resolve(props.href) }),
    Card: (props: ComponentProps<"a">) => <Card {...props} href={resolve(props.href)} />,
  };
}

/**
 * The page's place in the docs, as schema.org breadcrumbs: Home, the framework, each
 * section above the page that is a page itself, then the page. Built from the same trail
 * the visible breadcrumb uses; a section without its own URL is left out, since every
 * item but the last must link somewhere.
 */
function breadcrumbData(
  page: NonNullable<ReturnType<typeof source.getPage>>,
  framework: Framework | null,
): Record<string, unknown> {
  const crumbs: { name: string; url: string }[] = [{ name: "Home", url: "/" }];
  if (framework) {
    crumbs.push({
      name: FRAMEWORK_LABEL[framework],
      url: `/docs/${framework}/getting-started/installation`,
    });
  } else if (page.slugs[0] === "changelog" && page.slugs.length > 1) {
    crumbs.push({ name: "Changelog", url: "/docs/changelog" });
  }
  const trail = getBreadcrumbItems(page.url, source.pageTree, { includePage: false });
  for (const item of trail) {
    if (typeof item.name === "string" && item.url && !crumbs.some((c) => c.url === item.url)) {
      crumbs.push({ name: item.name, url: item.url });
    }
  }
  if (!crumbs.some((c) => c.url === page.url))
    crumbs.push({ name: page.data.title, url: page.url });

  return {
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: `${SITE_URL}${crumb.url === "/" ? "" : crumb.url}`,
    })),
  };
}

/**
 * A neighbour's name as plain text. The sidebar tree carries a NEW / BETA chip inside
 * `name`, which the footer link must not show, so the page's own title is used when the
 * name is not already a string.
 */
function plainName(item: { name: React.ReactNode; url: string }): React.ReactNode {
  if (typeof item.name === "string") return item.name;
  const slugs = item.url
    .replace(/^\/docs\/?/, "")
    .split("/")
    .filter(Boolean);
  return source.getPage(slugs)?.data.title ?? item.name;
}

function issueUrl(title: string, url: string): string {
  const params = new URLSearchParams({
    title: `Docs: ${title}`,
    body: `Page: ${url}\n\n`,
  });
  return `${REPO}/issues/new?${params}`;
}

export default async function Page(props: PageProps<"/docs/[[...slug]]">) {
  const params = await props.params;
  // `/docs` is the neutral landing page (content/docs/index.mdx) that sends each reader
  // to their framework; every other section lives under a framework root. Old
  // un-prefixed links are redirected in next.config.mjs.
  const page = source.getPage(params.slug);
  if (!page) notFound();

  const framework = frameworkOf(page.slugs);
  const MDX = page.data.body;
  const md = markdownUrl(page.slugs);

  // Where in the changelog this page sits. Purely structural, from the slugs: the index
  // is `["changelog"]`, a release page `["changelog", "2026-09-18"]`.
  //
  // - the whole section drops Fumadocs' previous/next footer, navigating instead by the
  //   index's cards and the sidebar's release list;
  // - a release page puts badges and summary directly under its h1, with no generic
  //   chrome in between, and a "Changelog" back link above it in place of the
  //   breadcrumb;
  // - no changelog page offers "Copy as Markdown": the design draws no title actions
  //   on the index or on a release;
  // - the index has no folder above it, so its breadcrumb would only repeat its own
  //   title (the same rule hides the trail on every such page below);
  // - no changelog page offers "Edit page" or "Report issue": every one of them is
  //   generated, so there is no file on GitHub to edit, and the text they carry comes
  //   from the packages' own CHANGELOG.md rather than from anything a reader could
  //   correct here. The design draws no feedback footer on the changelog either.
  const isChangelogSection = page.slugs[0] === "changelog";
  const isReleasePage = isChangelogSection && page.slugs.length === 2;
  // The trail Fumadocs would draw, with the same options as below. A page with nothing
  // above it but the tab root (a framework root's Translations, the Integrations overview
  // and its Google Consent Mode page, the changelog index) gets a one-item trail that only
  // repeats the h1, so the trail is drawn only when it adds a parent. The Integrations
  // tab is a root folder the SDK menus do not list, which Fumadocs keeps in `fallback`.
  const breadcrumbOptions = { includePage: true, includeSeparator: true };
  // The same tree the layout hands the sidebar, so the trail counted here is the one drawn.
  const tree = withUnlistedPagesInTheirRoot(source.pageTree);
  const trailItems = (() => {
    const own = getBreadcrumbItems(page.url, tree, breadcrumbOptions);
    if (own.length) return own;
    return tree.fallback ? getBreadcrumbItems(page.url, tree.fallback, breadcrumbOptions) : [];
  })();
  const trail = trailItems.length;
  const showBreadcrumb = trail > 1 && !isReleasePage;

  // The design's previous/next links carry only a literal "Previous"/"Next" caption and
  // the neighbouring page's title, never its description.
  // Fumadocs' own Footer, left to compute previous/next itself, renders the real
  // frontmatter description there instead (verified against fumadocs-ui@16.15.1's
  // layouts/notebook/page/slots/footer.js: `item.description ?? t("Previous Page")`).
  // findNeighbourInSection looks this up server-side with fumadocs-core's findNeighbour,
  // and keeps an unlisted page's or an Integrations page's neighbours inside its own
  // framework or tab (see src/lib/unlisted-pages.ts). So `items` can be passed through
  // DocsPage's real prop with the description forced to the design's literal caption.
  const { previous, next } = findNeighbourInSection(source.pageTree, page.url);

  // "react 0.9.0: Critical CSS, …" -> "react 0.9.0". Colon split, falling back to the whole
  // title if a release page is ever authored without one.
  const releaseVersionLabel = page.data.title.split(":")[0]?.trim() ?? page.data.title;

  return (
    <>
      {/* Next.js scrolls to the top after a navigation only if the page segment's first
          element is a real, non-sticky box that is off-screen. Fumadocs' notebook page
          starts with <main class="contents"> (zero-size, skipped) followed by the sticky
          TOC (skipped), so without this 1px anchor the new page opened at the old scroll
          position. */}
      <div className="cy-doc-scroll-anchor" aria-hidden="true" />
      <JsonLd data={breadcrumbData(page, framework)} />
      <DocsPage
        toc={page.data.toc}
        full={page.data.full}
        // The design shows the full trail including the current page
        // ("Getting Started › Quickstart") rather than the parent alone.
        breadcrumb={{
          enabled: showBreadcrumb,
          // Drawn here rather than by Fumadocs' own trail: its names come from the sidebar
          // tree, where a page's NEW / BETA chip is part of the name.
          component: (
            <div className="cy-doc-bc flex items-center gap-1.5">
              {trailItems.map((item, index) => {
                const key = `${index}-${item.url ?? ""}`;
                const name = item.url ? plainName({ name: item.name, url: item.url }) : item.name;
                return (
                  <Fragment key={key}>
                    {index !== 0 && (
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="shrink-0"
                        aria-hidden="true"
                      >
                        <path d="m9 18 6-6-6-6" />
                      </svg>
                    )}
                    {item.url ? (
                      <Link href={item.url} className="truncate">
                        {name}
                      </Link>
                    ) : (
                      <span className="truncate">{name}</span>
                    )}
                  </Fragment>
                );
              })}
            </div>
          ),
        }}
        tableOfContent={{
          // TOCItemsProps spreads unrecognized keys onto the rendered container
          // <div> (verified in fumadocs-ui's default.js), but its type is typed
          // as ComponentProps<'div'>, which has no index signature for data-*
          // attributes. The cast reflects a real, verified runtime prop, not a
          // type escape hatch for unrelated code.
          list: { "data-cy-toc-list": "" } as ComponentProps<"div">,
          footer: isChangelogSection ? undefined : (
            <TocFooter
              editUrl={editUrl(page.slugs, page.path)}
              issueUrl={issueUrl(page.data.title, page.url)}
            />
          ),
        }}
        // Fumadocs' own default Footer renders unconditionally today with no class of
        // its own (verified: neither <footer> nor [data-footer] exist anywhere in its
        // render tree, so the theme.css selectors that used to target those matched
        // nothing). This restyles Fumadocs' own element, the same "restyle, don't
        // rebuild" call the TOC rail and Steps rail already made. `items` (below)
        // supplies previous/next explicitly instead of leaving Footer to compute them,
        // and render their descriptions, itself.
        footer={{
          enabled: !isChangelogSection,
          className: "cy-doc-pnav",
          items: {
            previous: previous
              ? { ...previous, name: plainName(previous), description: "Previous" }
              : undefined,
            next: next ? { ...next, name: plainName(next), description: "Next" } : undefined,
          },
        }}
      >
        {/* Header order: breadcrumb (prop, above), then the title row (h1 and actions), then
          the description. */}
        {/* The skip link's target. Fumadocs' own <main> is display: contents, which cannot
            be scrolled to, so the page title stands in for it. */}
        {isReleasePage && (
          <Link href="/docs/changelog" className="cy-doc-rl-back">
            <svg
              width="12"
              height="12"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <polyline points="15 6 9 12 15 18" />
            </svg>
            Changelog
          </Link>
        )}
        <div className="cy-doc-ptitle" id={MAIN_CONTENT_ID}>
          {/* A release page's frontmatter title carries "react X.Y.Z: Headline" so the sidebar
            and breadcrumb read like a changelog nav, but its own <h1> shows
            the bare version (the headline is already the summary's lead-in just below). */}
          {/* A framework page's h1 names its framework ("CSP for Next.js"), so the copies of a
            page under each framework don't share a heading. The sidebar and breadcrumb keep
            the short title; the suffix is muted so the topic still leads. */}
          <DocsTitle>
            {isReleasePage ? releaseVersionLabel : page.data.title}
            {framework && <span className="cy-doc-h1-fw"> for {FRAMEWORK_LABEL[framework]}</span>}
            {/* A visual chip: out of the heading's accessible name. */}
            <span aria-hidden="true">
              <SidebarBadge status={page.data.status} />
            </span>
          </DocsTitle>

          {/* Split button: Copy as Markdown, then a caret opening the menu. */}
          {!isChangelogSection && (
            <div className="cy-doc-page-actions">
              <PmSplit
                markdownUrl={md}
                title={page.data.title}
                framework={framework}
                frameworkLabel={framework ? FRAMEWORK_LABEL[framework] : "CookieYes SDK"}
                hasMarkdown
                isLiveSite={IS_LIVE_SITE}
                agentSetupHref={framework ? `/docs/${framework}/ai-agents` : undefined}
              />
            </div>
          )}
        </div>

        {/* Suppressed on a release detail page: frontmatter `description` is
          retained there only for generateMetadata's SEO/social tags, never rendered,
          and <DocsBody> begins immediately after the h1 with <ReleaseBadges> etc. */}
        {!isReleasePage && (
          <>
            {/* The design hyperlinks "Keep a Changelog" and "Semantic Versioning" inside the
              description. `description` is a plain frontmatter string reused as the SEO
              meta description below, so the anchors are applied at render (see
              LinkedDescription). A description with no known phrase renders unchanged. */}
            <DocsDescription className="cy-doc-pd">
              <LinkedDescription text={page.data.description ?? ""} />
            </DocsDescription>
          </>
        )}

        <DocsBody>
          <MDX
            components={getMDXComponents({
              ...frameworkLinkComponents(framework, page),
              // The props tables differ per adapter; the page knows which one it is.
              ComponentPropsTable: (props: ComponentPropsTableProps) => (
                <ComponentPropsTable {...props} framework={framework} />
              ),
            })}
          />
        </DocsBody>
      </DocsPage>
    </>
  );
}

export function generateStaticParams() {
  return source.generateParams();
}

export async function generateMetadata(props: PageProps<"/docs/[[...slug]]">): Promise<Metadata> {
  const params = await props.params;
  const page = source.getPage(params.slug);
  if (!page) notFound();

  // The same page exists under each framework, so its title and description name the one
  // it is for: "Installation · Next.js", "Next.js: Install the packages…". Otherwise the
  // React and Next.js copies of every page share both, and search engines treat them as
  // duplicates. The changelog belongs to no framework and keeps its own.
  const framework = frameworkOf(page.slugs);
  const label = framework ? FRAMEWORK_LABEL[framework] : null;
  const description = page.data.description;
  // A release page's frontmatter title carries "react 0.3.0: <headline>", often past 60
  // characters on its own, so it goes out without the site-name suffix.
  const isRelease = page.slugs[0] === "changelog" && page.slugs.length === 2;
  return pageMetadata({
    title: label ? `${page.data.title} · ${label}` : page.data.title,
    absoluteTitle: isRelease,
    description: label && description ? `${label}: ${description}` : description,
    path: page.url,
  });
}
