import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { notFound } from "next/navigation";
import { toConfigMarkdownRows } from "@/components/docs/config-reference-render";
import type { BackendReferenceData } from "@/lib/backend-reference-types";
import type { ComponentName, ComponentReferenceData } from "@/lib/component-reference-types";
import type {
  ConfigGroupId,
  ConfigReferenceData,
  NestedConfigPath,
} from "@/lib/config-reference-types";
import type { CssVariablesReferenceData } from "@/lib/css-variables-reference-types";
import {
  absolutiseLinks,
  archArrowMarkdown,
  backendEndpointsMarkdown,
  backendFieldsMarkdown,
  backendOptionsMarkdown,
  composeMarkdown,
  cssBlockMarkdown,
  cssTokensMarkdown,
  DEFAULT_FRAMEWORK,
  type DocTables,
  expandPackageManagers,
  type Framework,
  flattenDocComponents,
  frameworkOf,
  hardcodedColorsMarkdown,
  ifOmittedSentence,
  linkListMarkdown,
  markdownHeader,
  markdownTable,
  resolveDocsHref,
  sharedPath,
  stripMdxComments,
} from "@/lib/framework-docs";
import {
  CUSTOM_INTEGRATION,
  INTEGRATIONS,
  type Integration,
  integrationHref,
} from "@/lib/integrations-catalog";
import { LIVE_SITE_URL } from "@/lib/site";
import { source } from "@/lib/source";
import astro from "../../../../../../../sdk/astro/package.json";
import core from "../../../../../../../sdk/core/package.json";
import nextjs from "../../../../../../../sdk/nextjs/package.json";
import nuxt from "../../../../../../../sdk/nuxt/package.json";
import react from "../../../../../../../sdk/react/package.json";
import svelte from "../../../../../../../sdk/svelte/package.json";
import sveltekit from "../../../../../../../sdk/sveltekit/package.json";
import tanstackstart from "../../../../../../../sdk/tanstackstart/package.json";
import vue from "../../../../../../../sdk/vue/package.json";
import releaseDates from "../../../../../../../tools/changelog/release-dates.json";
import backendReference from "../../../../../.generated/backend-reference.json";
import componentReference from "../../../../../.generated/component-reference.json";
import configReference from "../../../../../.generated/config-reference.json";
import cssVariablesReference from "../../../../../.generated/css-variables-reference.json";

const VERSIONS: Record<Framework, string> = {
  nextjs: nextjs.version,
  react: react.version,
  vue: vue.version,
  nuxt: nuxt.version,
  svelte: svelte.version,
  sveltekit: sveltekit.version,
  astro: astro.version,
  tanstackstart: tanstackstart.version,
  core: core.version,
};

/**
 * Serves a docs page as raw Markdown.
 *
 * Reached at `<page address>.md` (proxy.ts rewrites it here) and by `Accept: text/markdown`
 * on the page address. "Copy as Markdown" fetches the `.md` address and "View as Markdown"
 * opens it. Markdown is served rather than the rendered DOM re-serialised, so the code
 * fences stay intact, which is what someone pasting this into an LLM wants.
 *
 * A framework page's own file is a generated wrapper around a shared body
 * (scripts/generate-framework-docs.mjs), so the file itself would be one <include> line.
 * The body is composed for that framework instead: <Framework> blocks resolved and package
 * names swapped (composeMarkdown mirrors remark-framework-docs).
 *
 * The page is then cleaned up for reading outside the site, in this order: `/docs` links
 * are pointed at the reader's framework, MDX comments are stripped, ```npm fences become
 * one command per package manager, and the JSX components are flattened (cards to links,
 * the generated reference tables, lists and arrows to plain Markdown, other components to
 * their text). The wrapper's frontmatter is replaced by a header with the title, the live
 * page address and the package version, every root-relative link is made absolute, and the
 * response carries a `Link: rel="canonical"` header to the HTML page.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ slug?: string[] }> }) {
  const { slug } = await params;
  const page = source.getPage(slug);
  if (!page?.absolutePath) notFound();

  const wrapper = await readFile(page.absolutePath, "utf8");
  const framework = frameworkOf(page.slugs);

  // The header replaces the wrapper's frontmatter: the title is the first thing a reader
  // or an agent sees, with the page's live address and the package version it describes.
  const pageUrl = `${LIVE_SITE_URL}/docs${page.slugs.length ? `/${page.slugs.join("/")}` : ""}`;
  const version = framework ? VERSIONS[framework] : undefined;
  const released = framework
    ? (releaseDates as Record<string, string | undefined>)[`@cookieyes/${framework}@${version}`]
    : undefined;
  const header = markdownHeader({
    title: page.data.title,
    url: pageUrl,
    pkg: framework ?? undefined,
    version,
    released,
  });
  const frontmatterOf = (text: string) => /^---\r?\n[\s\S]*?\r?\n---\r?\n/.exec(text)?.[0] ?? "";

  let content = wrapper.slice(frontmatterOf(wrapper).length);
  if (framework) {
    // `page.path` is the wrapper's path under content/docs, e.g. `core/integrations/index.mdx`;
    // the body sits at the same path under content/shared, framework segment removed.
    const body = await readFile(
      join(process.cwd(), "content", "shared", sharedPath(page.path)),
      "utf8",
    );
    content = composeMarkdown(body, framework);
  }
  // Markdown has no tabs, comments or components: what the HTML page builds from them is
  // written out as plain Markdown, and every link made absolute so the page reads the same
  // wherever it is pasted.
  content = frameworkLinks(content, framework);
  content = stripMdxComments(content);
  content = expandPackageManagers(content);
  content = flattenDocComponents(content, docTables(framework));
  content = absolutiseLinks(`${header}\n${content.replace(/^\s+/, "")}`, LIVE_SITE_URL);

  return new Response(content, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      // Served at the page's own URL too, by Accept (see proxy.ts).
      Vary: "Accept",
      // The HTML page is the one address search engines should index; no noindex, which
      // some assistant crawlers read as "skip this content".
      Link: `<${pageUrl}>; rel="canonical"`,
      "Cache-Control": "public, max-age=0, must-revalidate",
    },
  });
}

/**
 * The shared bodies link framework-less (`/docs/hooks/use-consent`). The HTML page sends
 * each link to the reader's own framework (see frameworkLinkComponents in the docs page);
 * this does the same for the Markdown, both in Markdown links and in the `href` of a
 * component like <Card>. Without it, a React page's Markdown led an agent into the
 * Next.js docs, and a JavaScript-only page such as the store guide into a 404.
 */
function frameworkLinks(markdown: string, framework: Framework | null): string {
  const exists = (fw: Framework, rest: string) =>
    source.getPage([fw, ...rest.split("/")]) !== undefined;
  const resolve = (href: string) => resolveDocsHref(href, framework, exists);
  return markdown
    .replace(/\]\((\/docs[^)\s]*)\)/g, (_m, href: string) => `](${resolve(href)})`)
    .replace(/href="(\/docs[^"]*)"/g, (_m, href: string) => `href="${resolve(href)}"`);
}

const configData = configReference as ConfigReferenceData;
const componentData = componentReference as ComponentReferenceData;
const backendData = backendReference as BackendReferenceData;
const cssData = cssVariablesReference as CssVariablesReferenceData;

/**
 * The generated reference tables as Markdown, from the same JSON the HTML page renders them
 * from. A group or component with no rows throws, as the HTML components do, so a typo in an
 * MDX file fails here too rather than serving an empty section.
 */
function docTables(framework: Framework | null): DocTables {
  const adapter =
    framework === "vue" || framework === "nuxt"
      ? "vue"
      : framework === "svelte" || framework === "sveltekit"
        ? "svelte"
        : framework === "astro"
          ? "astro"
          : "react";
  const configTable = (
    options: ConfigReferenceData["groups"][ConfigGroupId] | undefined,
    what: string,
  ) => {
    const rows = options ? toConfigMarkdownRows(options) : [];
    if (rows.length === 0)
      throw new Error(`${what} has no options in the generated config reference.`);
    return markdownTable(["Option", "Type", "Required", "Default", "Description"], rows);
  };
  return (tag, attrs) => {
    if (tag === "ConfigOptionsTable") {
      return configTable(
        configData.groups[attrs.group as ConfigGroupId],
        `<ConfigOptionsTable group="${attrs.group}">`,
      );
    }
    if (tag === "ConfigNestedTable") {
      return configTable(
        configData.nested[attrs.path as NestedConfigPath],
        `<ConfigNestedTable path="${attrs.path}">`,
      );
    }
    if (tag === "ComponentPropsTable") {
      const options = componentData[adapter][attrs.component as ComponentName] ?? [];
      if (options.length === 0) {
        throw new Error(`<ComponentPropsTable component="${attrs.component}"> has no props.`);
      }
      return markdownTable(
        ["Prop", "Type", "Required", "Default", "Description"],
        options.map((o) => [
          `\`${o.path}\``,
          `\`${o.type}\``,
          o.required ? "Yes" : "No",
          o.default ? `\`${o.default}\`` : "-",
          `${o.description}${ifOmittedSentence(o.ifOmitted)}`,
        ]),
      );
    }
    if (tag === "BackendOptionsTable") return backendOptionsMarkdown(backendData.options);
    if (tag === "BackendEndpointsTable") return backendEndpointsMarkdown(backendData.endpoints);
    if (tag === "BackendFieldsTable") {
      return backendFieldsMarkdown(
        attrs.of === "payload" ? backendData.payload : backendData.record,
      );
    }
    if (tag === "CssVariableReferenceTable") return cssTokensMarkdown(cssData.tokens);
    if (tag === "HardcodedColorsTable") return hardcodedColorsMarkdown(cssData.hardcoded);
    if (tag === "TokenDefaultsBlock") {
      const block = cssData.defaultsBlocks[attrs.scheme === "dark" ? "dark" : "light"];
      if (!block) throw new Error(`<TokenDefaultsBlock scheme="${attrs.scheme}"> has no block.`);
      return cssBlockMarkdown(block);
    }
    if (tag === "IntegrationCards") return integrationList(attrs.section, framework);
    if (tag === "ArchArrow") return archArrowMarkdown(attrs);
    return undefined;
  };
}

/** The entries an <IntegrationCards> section shows, as the same links the cards are. */
function integrationList(section: string | undefined, framework: Framework | null): string {
  const fw = framework ?? DEFAULT_FRAMEWORK;
  if (section === "custom") {
    return linkListMarkdown([
      {
        name: CUSTOM_INTEGRATION.name,
        href: `/docs/${fw}/integrations/${CUSTOM_INTEGRATION.slug}`,
        blurb: CUSTOM_INTEGRATION.blurb,
      },
    ]);
  }
  const entries: readonly Integration[] =
    section === "embeds"
      ? INTEGRATIONS.filter((e) => e.kind === "embed" && e.frameworks.includes(fw))
      : INTEGRATIONS.filter((e) => e.kind === "integration");
  return linkListMarkdown(
    entries.map((e) => ({ name: e.name, href: integrationHref(e, fw), blurb: e.blurb })),
  );
}

export function generateStaticParams() {
  return source.generateParams();
}
