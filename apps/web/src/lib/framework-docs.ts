/**
 * The framework dimension of the docs, shared by everything that reads it: the page route,
 * the sidebar switcher, the header, search and the raw-Markdown route.
 *
 * The docs are written once in content/shared and published under `/docs/nextjs`,
 * `/docs/react`, `/docs/vue`, `/docs/nuxt`, `/docs/svelte`, `/docs/sveltekit`, `/docs/astro`,
 * `/docs/tanstackstart` and `/docs/core`
 * (scripts/generate-framework-docs.mjs). A page's framework
 * is therefore the first path segment, and nothing else: no stored preference decides
 * what a URL shows, which is what makes a docs link mean the same thing for everyone who
 * opens it.
 */

export const FRAMEWORKS = [
  "nextjs",
  "react",
  "vue",
  "nuxt",
  "svelte",
  "sveltekit",
  "astro",
  "tanstackstart",
  "core",
] as const;

export type Framework = (typeof FRAMEWORKS)[number];

/** Where `/docs` and every old, un-prefixed docs link land. */
export const DEFAULT_FRAMEWORK: Framework = "nextjs";

/** What the switcher and the sidebar root call each framework. */
export const FRAMEWORK_LABEL: Record<Framework, string> = {
  nextjs: "Next.js",
  react: "React",
  vue: "Vue",
  nuxt: "Nuxt",
  svelte: "Svelte",
  sveltekit: "SvelteKit",
  astro: "Astro",
  tanstackstart: "TanStack Start",
  core: "JavaScript",
};

export function isFramework(value: unknown): value is Framework {
  return typeof value === "string" && (FRAMEWORKS as readonly string[]).includes(value);
}

/** The framework a docs URL or slug list sits under, or null for the changelog and `/docs`. */
export function frameworkOf(slugsOrPath: readonly string[] | string): Framework | null {
  const first =
    typeof slugsOrPath === "string"
      ? slugsOrPath.replace(/^\/docs\/?/, "").split("/")[0]
      : slugsOrPath[0];
  return isFramework(first) ? first : null;
}

/**
 * The shared body behind a framework page, as a path under content/shared: the wrapper's
 * path under content/docs with the framework segment removed. Folder indexes keep their
 * `index.mdx`, which is why this works from the file path and not from the URL.
 */
export function sharedPath(wrapperPath: string): string {
  return wrapperPath.replace(
    /^(nextjs|react|vue|nuxt|svelte|sveltekit|astro|tanstackstart|core)\//,
    "",
  );
}

/**
 * Resolves an absolute docs link written in a shared body for the framework the reader
 * is on.
 *
 * Bodies link the way they always did, `/docs/hooks/use-consent`, so that authors never
 * think about frameworks when cross-referencing. At render time that becomes
 * `/docs/<framework>/hooks/use-consent` if the page exists there. If it does not (a
 * JavaScript reader following a link to a React hook), the link goes to the first
 * framework that has the page, in a fixed order, rather than to a 404. Links that already
 * name a framework, the changelog, anchors and external URLs pass through untouched.
 */
export function resolveDocsHref(
  href: string,
  current: Framework | null,
  exists: (framework: Framework, rest: string) => boolean,
): string {
  if (!href.startsWith("/docs")) return href;

  const [pathPart, hash] = href.split("#", 2) as [string, string?];
  const rest = pathPart.replace(/^\/docs\/?/, "");
  const first = rest.split("/")[0] ?? "";
  if (rest === "" || first === "changelog" || isFramework(first)) return href;

  // The reader's own framework first; then React before Next.js, since a page missing
  // from JavaScript is a React-layer page and its plain-React form is the nearer one.
  const order: Framework[] = [
    ...new Set<Framework>([
      ...(current ? [current] : []),
      "react",
      "nextjs",
      "vue",
      "nuxt",
      "svelte",
      "sveltekit",
      "astro",
      "tanstackstart",
      "core",
    ]),
  ];
  const target = order.find((fw) => exists(fw, rest)) ?? current ?? DEFAULT_FRAMEWORK;
  return `/docs/${target}/${rest}${hash ? `#${hash}` : ""}`;
}

// ---------------------------------------------------------------------------------------
// Plain-text form of what remark-framework-docs does to the syntax tree. Used where the
// composed page is wanted as Markdown rather than HTML: the raw-Markdown route behind
// "Copy as Markdown". Kept deliberately narrow: <Framework> blocks are authored
// blank-line delimited, and kept next to the plugin's rules so the two cannot drift apart
// in what they mean.
// ---------------------------------------------------------------------------------------

const SWAPPABLE = /@cookieyes\/(react|nextjs)(\/styles\.css|\/critical\.css)?(?![\w/-])/g;
const OPT_OUT = /(^|\s)frameworkSwap=false(\s|$)/;
const USE_CLIENT = /^"use client";\n\n?/;
const APP_DIR_TITLE = /title="app\//;
/**
 * What must never reach a Vue or Nuxt page's code: a React or Next.js import, the
 * `"use client"` directive or a React-only hook. Vue and Nuxt code is written by hand in
 * `<Framework when="vue">` and `<Framework when="nuxt">` blocks and is never produced by
 * rewriting a shared React fence, so one of these in such a fence means a React example was
 * left outside a `when` block.
 */
const VUE_FORBIDDEN = /@cookieyes\/(react|nextjs)(?![\w-])|"use client"|useSyncExternalStore/;
/**
 * What must never reach a Svelte page's code: everything the Vue guard rejects, plus a Vue or
 * Nuxt import. Svelte code is written by hand in `<Framework when="svelte">` blocks, so one of
 * these in a Svelte fence means another framework's example was left outside a `when` block.
 * `tsx` and `vue` fences are rejected by language.
 */
const SVELTE_FORBIDDEN =
  /@cookieyes\/(react|nextjs|vue|nuxt)(?![\w-])|"use client"|useSyncExternalStore/;
/**
 * What must never reach a SvelteKit page's code: everything the Svelte guard rejects, plus an
 * `@cookieyes/svelte` import. `@cookieyes/sveltekit` re-exports what an app needs from it, and
 * under pnpm's strict layout an app that installed only `@cookieyes/sveltekit` cannot import
 * `@cookieyes/svelte` at all.
 */
const SVELTEKIT_FORBIDDEN =
  /@cookieyes\/(react|nextjs|vue|nuxt|svelte)(?![\w-])|"use client"|useSyncExternalStore/;
/**
 * What must never reach an Astro page's code: an import of any other adapter, which includes
 * `@cookieyes/svelte` and `@cookieyes/vue` because an Astro app installs `@cookieyes/astro`
 * alone and, under pnpm's strict layout, cannot resolve them. `tsx`, `vue` and `svelte` fences
 * are rejected by language.
 */
const ASTRO_FORBIDDEN =
  /@cookieyes\/(react|nextjs|vue|nuxt|svelte|sveltekit)(?![\w-])|"use client"|useSyncExternalStore/;
/**
 * What must never reach a TanStack Start page's code. Start pages take the shared React
 * examples, with `@cookieyes/react` and `@cookieyes/nextjs` rewritten to
 * `@cookieyes/tanstackstart`, so the guard rejects what no rewrite can fix: an import of a
 * non-React adapter, of a Next.js-only entry (`@cookieyes/nextjs/server`, `/styles-route`) or
 * of Next.js itself. `vue`, `svelte` and `astro` fences are rejected by language.
 */
const TANSTACKSTART_FORBIDDEN =
  /@cookieyes\/(vue|nuxt|svelte|sveltekit|astro)(?![\w-])|@cookieyes\/nextjs\/(server|styles-route)|from "next[/"]/;
/** An innermost block: one whose body opens no further <Framework>. Resolved repeatedly. */
const BLOCK = /<Framework when="([^"]*)">\s*\n((?:(?!<Framework)[\s\S])*?)\n\s*<\/Framework>\n?/g;
const FENCE = /^(```[^\n]*)\n([\s\S]*?)^```[ \t]*$/gm;
const FRONTMATTER = /^---\r?\n[\s\S]*?\r?\n---\r?\n/;

/** A shared body, as the reader on `framework` sees it, as Markdown. */
export function composeMarkdown(body: string, framework: Framework): string {
  let out = body.replace(FRONTMATTER, "");

  // Blocks nest (a React-and-Next section with a Next-only recipe inside), so resolve from
  // the inside out until none are left: the same result the tree-based plugin produces.
  for (;;) {
    const next = out.replace(BLOCK, (_m, when: string, inner: string) =>
      when.split(/\s+/).includes(framework) ? `${inner}\n` : "",
    );
    if (next === out) break;
    out = next;
  }

  out = out.replace(FENCE, (_m, opener: string, code: string) => {
    let swapped = code;
    const handWritten =
      framework === "vue" ||
      framework === "nuxt" ||
      framework === "svelte" ||
      framework === "sveltekit" ||
      framework === "astro";
    const lang = /^```(\w*)/.exec(opener)?.[1];
    if (framework === "tanstackstart") {
      if (
        lang === "vue" ||
        lang === "svelte" ||
        lang === "astro" ||
        TANSTACKSTART_FORBIDDEN.test(code)
      ) {
        throw new Error(
          "A TanStack Start page has a fence for another framework (vue, svelte, astro, an import " +
            "of @cookieyes/vue, @cookieyes/nuxt, @cookieyes/svelte, @cookieyes/sveltekit, " +
            "@cookieyes/astro, a @cookieyes/nextjs subpath or next). " +
            'Wrap it in <Framework when="...">.',
        );
      }
    } else if (framework === "astro") {
      if (lang === "tsx" || lang === "vue" || lang === "svelte" || ASTRO_FORBIDDEN.test(code)) {
        throw new Error(
          "An Astro page has a fence for another framework (tsx, vue, svelte, an import of " +
            "@cookieyes/react, @cookieyes/nextjs, @cookieyes/vue, @cookieyes/nuxt, @cookieyes/svelte or " +
            '@cookieyes/sveltekit, a "use client" line or useSyncExternalStore). ' +
            'Wrap it in <Framework when="...">.',
        );
      }
    } else if (framework === "svelte" || framework === "sveltekit") {
      const forbidden = framework === "svelte" ? SVELTE_FORBIDDEN : SVELTEKIT_FORBIDDEN;
      if (lang === "tsx" || lang === "vue" || forbidden.test(code)) {
        throw new Error(
          `A ${FRAMEWORK_LABEL[framework]} page has a React or Vue fence (tsx, vue, a @cookieyes/react, @cookieyes/nextjs, ` +
            `@cookieyes/vue or @cookieyes/nuxt import${framework === "sveltekit" ? ", a @cookieyes/svelte import" : ""}, ` +
            'a "use client" line or useSyncExternalStore). Wrap it in <Framework when="...">.',
        );
      }
    } else if (handWritten) {
      if (lang === "tsx" || VUE_FORBIDDEN.test(code)) {
        throw new Error(
          `A ${FRAMEWORK_LABEL[framework]} page has a React fence (tsx, a @cookieyes/react or @cookieyes/nextjs import, ` +
            'a "use client" line or useSyncExternalStore). Wrap it in <Framework when="nextjs react">.',
        );
      }
    }
    if (framework !== "core" && !handWritten && !OPT_OUT.test(opener)) {
      swapped = swapped.replace(SWAPPABLE, (_s, _pkg, suffix: string | undefined) => {
        return `@cookieyes/${framework}${suffix ?? ""}`;
      });
    }
    let head = opener;
    if (framework !== "nextjs" && framework !== "nuxt") {
      // Next.js conventions neither a plain React app nor a plain JavaScript one has. Nuxt keeps
      // its own `app/` directory, so its titles are left as written.
      swapped = swapped.replace(USE_CLIENT, "");
      head = head.replace(APP_DIR_TITLE, 'title="src/');
    }
    return `${head}\n${swapped}\`\`\``;
  });

  return out.replace(/\n{3,}/g, "\n\n");
}

/**
 * The lines a page's Markdown opens with: its title, where the page lives on the web, and
 * the package version the page describes. The release date comes from the changelog's
 * release data; when none is known for the version it is left out rather than guessed.
 * Pages that describe no package (the changelog) omit the package line.
 */
export function markdownHeader({
  title,
  url,
  pkg,
  version,
  released,
}: {
  title: string;
  url: string;
  pkg?: string | undefined;
  version?: string | undefined;
  released?: string | undefined;
}): string {
  const lines = [`# ${title}`, "", `URL: ${url}`];
  if (pkg && version) {
    lines.push(`Package: @cookieyes/${pkg} ${version}${released ? ` (released ${released})` : ""}`);
  }
  return `${lines.join("\n")}\n`;
}

// ---------------------------------------------------------------------------------------
// Clean-up steps for the raw-Markdown route. Each is a pure string-to-string function over
// a composed page; none of them touches the inside of a code fence, because the examples
// there are exactly what an assistant must copy unchanged.
// ---------------------------------------------------------------------------------------

type Segment = { code: boolean; text: string };

/** Splits Markdown into prose and fenced-code segments, keeping every character. */
function splitFences(md: string): Segment[] {
  const segments: Segment[] = [];
  let current = "";
  let inFence = false;
  const flush = (code: boolean) => {
    if (current) segments.push({ code, text: current });
    current = "";
  };
  for (const line of md.split(/(?<=\n)/)) {
    if (!inFence && /^```/.test(line)) {
      flush(false);
      inFence = true;
      current = line;
    } else if (inFence && /^```[ \t]*\r?\n?$/.test(line)) {
      current += line;
      flush(true);
      inFence = false;
    } else {
      current += line;
    }
  }
  flush(inFence);
  return segments;
}

/** Runs `fn` over the prose of a page only, leaving fenced code exactly as it was. */
function mapProse(md: string, fn: (prose: string) => string): string {
  return splitFences(md)
    .map((s) => (s.code ? s.text : fn(s.text)))
    .join("");
}

/** Like `mapProse`, and also leaves inline code spans alone. */
function mapProseOutsideCode(md: string, fn: (text: string) => string): string {
  return mapProse(md, (prose) => {
    const spans: string[] = [];
    const masked = prose.replace(/(`+)(?!`)[^\n]*?[^`\n]\1(?!`)|``/g, (m) => {
      spans.push(m);
      return `\uE000${spans.length - 1}\uE000`;
    });
    return fn(masked).replace(/\uE000(\d+)\uE000/g, (_m, i: string) => spans[Number(i)] ?? "");
  });
}

type PackageManager = "npm" | "pnpm" | "yarn" | "bun";
const PACKAGE_MANAGERS: PackageManager[] = ["npm", "pnpm", "yarn", "bun"];

/**
 * One line of an `npm` fence for another package manager. Covers the forms the docs use
 * (`npm install`, `npx`, `npm run`, `npm uninstall`); a line in none of those forms is
 * returned unchanged. Written here because the converter fumadocs uses for the tab groups
 * is not a direct dependency of this app.
 */
function convertNpmLine(line: string, pm: PackageManager): string {
  if (pm === "npm") return line;
  const indent = /^\s*/.exec(line)?.[0] ?? "";
  const body = line.slice(indent.length);

  const npx = /^npx\s+(.*)$/.exec(body);
  if (npx) {
    const runner = pm === "pnpm" ? "pnpm dlx" : pm === "yarn" ? "yarn dlx" : "bunx";
    return `${indent}${runner} ${npx[1]}`;
  }

  const run = /^npm\s+(run|test|start)\b\s*(.*)$/.exec(body);
  if (run) {
    const rest = run[2] ? ` ${run[2]}` : "";
    return `${indent}${pm} ${run[1]}${rest}`;
  }

  const remove = /^npm\s+(?:uninstall|remove|rm|un)\b\s*(.*)$/.exec(body);
  if (remove) return `${indent}${pm} remove${remove[1] ? ` ${remove[1]}` : ""}`;

  const install = /^npm\s+(?:install|i|add)\b\s*(.*)$/.exec(body);
  if (install) {
    const tokens = (install[1] ?? "").split(/\s+/).filter(Boolean);
    const flags: string[] = [];
    const packages: string[] = [];
    let dev = false;
    let global = false;
    for (const token of tokens) {
      if (token === "-D" || token === "--save-dev") dev = true;
      else if (token === "-g" || token === "--global") global = true;
      else if (token.startsWith("-")) flags.push(token);
      else packages.push(token);
    }
    if (packages.length === 0 && !dev && !global) {
      return `${indent}${[pm, "install", ...flags].join(" ")}`;
    }
    const verb = pm === "yarn" && global ? "global add" : "add";
    const parts = [pm, verb];
    if (dev) parts.push(pm === "bun" ? "--dev" : "-D");
    if (global && pm !== "yarn") parts.push("-g");
    parts.push(...flags, ...packages);
    return `${indent}${parts.join(" ")}`;
  }
  return line;
}

/**
 * Turns each ```npm fence, which the HTML page shows as a package-manager tab group, into
 * four labelled `bash` fences for npm, pnpm, yarn and bun. Markdown has no tabs, so an
 * agent would otherwise get one command and no way to know which manager the project uses.
 */
export function expandPackageManagers(md: string): string {
  return splitFences(md)
    .map((segment) => {
      if (!segment.code || !/^```npm(?=\s|$)/.test(segment.text)) return segment.text;
      const lines = segment.text.split("\n");
      const meta = (lines[0] ?? "").replace(/^```npm/, "");
      const hasCloser = /^```[ \t]*$/.test(lines[lines.length - 2] ?? "");
      const body = lines.slice(1, hasCloser ? -2 : -1);
      return PACKAGE_MANAGERS.map(
        (pm) =>
          `${pm}:\n\n\`\`\`bash${meta}\n${body.map((l) => convertNpmLine(l, pm)).join("\n")}\n\`\`\`\n`,
      ).join("\n");
    })
    .join("");
}

/** Removes MDX comments (`{/* ... *\/}`, also across lines) from the prose of a page. */
export function stripMdxComments(md: string): string {
  return mapProse(md, (prose) =>
    prose
      .replace(/^[ \t]*\{\/\*[\s\S]*?\*\/\}[ \t]*(?:\r?\n(?:[ \t]*\r?\n)*)?/gm, "")
      .replace(/\{\/\*[\s\S]*?\*\/\}/g, "")
      .replace(/\n{3,}/g, "\n\n"),
  );
}

/**
 * Renders a GFM table. Cells are flattened to one line and have their pipes escaped, since
 * option types such as `"a" | "b"` would otherwise add columns. Backslashes are escaped in the
 * same pass, so a backslash already in a cell cannot undo the escape of the pipe after it.
 */
export function markdownTable(headers: string[], rows: string[][]): string {
  const cell = (text: string) =>
    text
      .replace(/\r?\n+/g, " ")
      .replace(/[\\|]/g, "\\$&")
      .trim();
  const line = (cells: string[]) => `| ${cells.map(cell).join(" | ")} |`;
  return [line(headers), line(headers.map(() => "---")), ...rows.map(line)].join("\n");
}

/**
 * Renders a docs table component, by tag name and attributes, as a Markdown table. Returns
 * undefined for a component with no Markdown form, which is then dropped.
 */
export type DocTables = (tag: string, attrs: Record<string, string>) => string | undefined;

const ATTRS = `(?:"[^"]*"|'[^']*'|\\{(?:[^{}]|\\{[^{}]*\\})*\\}|[^>"'{}])*`;
const COMPONENT_TAG = new RegExp(`<(\\/?)(?:([A-Z][\\w.]*)|(span))(${ATTRS}?)(\\/?)>`, "g");

function parseAttrs(source: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  for (const m of source.matchAll(
    /([\w-]+)=(?:"([^"]*)"|'([^']*)'|\{\s*(?:"([^"]*)"|'([^']*)')\s*\}|\{([^}]*)\})/g,
  )) {
    attrs[m[1] as string] = (m[2] ?? m[3] ?? m[4] ?? m[5] ?? m[6] ?? "").trim();
  }
  return attrs;
}

/**
 * Replaces the page's JSX components with what an assistant can read: a <Card> becomes a
 * Markdown link, the generated reference tables become real tables, a <HookCard> becomes
 * its name and text, and any other component loses its tags and keeps its inner text.
 * Code fences and inline code are never touched.
 */
export function flattenDocComponents(md: string, tables: DocTables): string {
  return mapProseOutsideCode(md, (prose) => {
    let out = prose.replace(
      new RegExp(`<Card(${ATTRS}?)>([\\s\\S]*?)<\\/Card>`, "g"),
      (_m, attrSource: string, inner: string) => {
        const href = parseAttrs(attrSource).href;
        const text = inner.replace(/\s+/g, " ").trim();
        return href ? `[${text}](${href})` : text;
      },
    );

    // The leading spaces before a tag were JSX indentation; left in, four of them would make
    // the text after the tag an indented code block.
    out = out.replace(/^[ \t]+(?=<\/?(?:[A-Z]|span\b))/gm, "");

    out = out.replace(
      COMPONENT_TAG,
      (
        _m,
        closing: string,
        name: string | undefined,
        _span,
        attrSource: string,
        selfClosing: string,
      ) => {
        if (closing || !name) return "";
        const attrs = parseAttrs(attrSource);
        if (selfClosing) {
          const table = tables(name, attrs);
          return table ? `\n${table}\n` : "";
        }
        if (name === "HookCard" && attrs.name) {
          const returns = attrs.returns ? ` returns \`${attrs.returns}\`` : "";
          return `**\`${attrs.name}\`**${returns}\n`;
        }
        if (name === "Callout" && attrs.title) return `**${attrs.title}**\n\n`;
        return "";
      },
    );

    // A closing tag alone on an indented line leaves spaces behind once it is removed.
    return out.replace(/^[ \t]+$/gm, "").replace(/\n{3,}/g, "\n\n");
  });
}

/**
 * Rewrites root-relative Markdown links (`](/docs/...)`) to the full live address, since a
 * page read outside the site, which is the point of the Markdown, has no origin to resolve
 * them against. Anchors, external links and code are left alone.
 */
export function absolutiseLinks(md: string, origin: string): string {
  return mapProseOutsideCode(md, (prose) =>
    prose
      .replace(/\]\(\/(?!\/)/g, `](${origin}/`)
      .replace(/^(\[[^\]\n]+\]:[ \t]*)\/(?!\/)/gm, `$1${origin}/`),
  );
}

// ---------------------------------------------------------------------------------------
// Markdown forms of the generated reference components. They take the plain rows the HTML
// components render from, so the two outputs stay in step; the structural types keep this
// file free of the generated-data imports.
// ---------------------------------------------------------------------------------------

/** The "If omitted" sentence of a props row, or nothing when the data holds no value. */
export function ifOmittedSentence(ifOmitted: string | null | undefined): string {
  const text = ifOmitted?.trim();
  return text ? ` If omitted: ${text}` : "";
}

export function backendOptionsMarkdown(
  options: {
    path: string;
    type: string;
    required: boolean;
    default: string | null;
    description: string;
  }[],
): string {
  return markdownTable(
    ["Option", "Type", "Required", "Default", "Description"],
    options.map((o) => [
      `\`${o.path}\``,
      `\`${o.type}\``,
      o.required ? "Yes" : "No",
      o.default ? `\`${o.default}\`` : "-",
      o.description,
    ]),
  );
}

export function backendEndpointsMarkdown(
  endpoints: {
    method: string;
    path: string;
    access: string;
    summary: string;
    description: string;
  }[],
): string {
  return markdownTable(
    ["Route", "Access", "What it does"],
    endpoints.map((e) => [
      `\`${e.method} ${e.path}\``,
      e.access,
      e.description ? `${e.summary}. ${e.description}` : e.summary,
    ]),
  );
}

export function backendFieldsMarkdown(
  fields: { name: string; type: string; personalData: string; description: string }[],
): string {
  return markdownTable(
    ["Field", "Type", "Personal data", "Meaning"],
    fields.map((f) => [`\`${f.name}\``, `\`${f.type}\``, f.personalData, f.description]),
  );
}

export function cssTokensMarkdown(
  tokens: {
    name: string;
    type: string;
    configKey: string | null;
    description: string;
    defaultLight: string;
    defaultDark: string | null;
  }[],
): string {
  return markdownTable(
    ["Variable", "Type", "Theme key", "Default", "Dark default", "Description"],
    tokens.map((t) => [
      `\`${t.name}\``,
      `\`${t.type}\``,
      t.configKey ? `\`${t.configKey}\`` : "derived",
      `\`${t.defaultLight}\``,
      t.defaultDark === null ? "unchanged" : `\`${t.defaultDark}\``,
      t.description,
    ]),
  );
}

export function hardcodedColorsMarkdown(
  entries: {
    selector: string;
    property: string;
    value: string;
    plainLanguageName: string;
    overrideSelector: string;
    overrideNote: string;
    followUpCandidate?: boolean | undefined;
  }[],
): string {
  return markdownTable(
    ["Element", "Declaration", "Override selector"],
    entries.map((e) => [
      `${e.plainLanguageName}${e.followUpCandidate ? " (no dedicated token yet)" : ""}`,
      `\`${e.selector} { ${e.property}: ${e.value}; }\``,
      `\`${e.overrideSelector}\` ${e.overrideNote}`,
    ]),
  );
}

/** A pre-rendered block of CSS as a fenced code block. */
export function cssBlockMarkdown(block: string): string {
  return `\`\`\`css\n${block.replace(/\n+$/, "")}\n\`\`\``;
}

/** A bullet list of links with their one-line descriptions. */
export function linkListMarkdown(items: { name: string; href: string; blurb: string }[]): string {
  return items.map((i) => `- [${i.name}](${i.href}): ${i.blurb}`).join("\n");
}

/** What an architecture-diagram arrow reads as in prose: the glyph and its label. */
export function archArrowMarkdown(attrs: { direction?: string; label?: string }): string {
  const glyph = attrs.direction === "down" ? "↓" : "→";
  return attrs.label ? `${glyph} ${attrs.label}` : glyph;
}
