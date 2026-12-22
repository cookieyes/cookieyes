#!/usr/bin/env node
// Type-checks the ts/tsx fences inside an enable-listed set of MDX doc pages against the real,
// built @cookieyes/* SDK types. Compile-only: nothing is rendered or executed.
// See ai-context/designs/getting-started-pages.md §2.5 for the design; §7 for the exact contract.
//
// The pages live in content/shared and are published once per framework
// (scripts/generate-framework-docs.mjs). A body is therefore checked once per framework it
// is published under, after the same two transformations the build applies for that
// framework: <Framework when="…"> blocks resolved, `@cookieyes/nextjs|react` swapped to the
// framework's package (src/lib/remark-framework-docs.ts; a TanStack Start page is swapped to
// `@cookieyes/tanstackstart` like a React one). A Vue, Nuxt, Svelte, SvelteKit or Astro
// page is never swapped, and fails here if a React fence (or, on a Svelte, SvelteKit or Astro
// page, a Vue one) is left in it. A swap that produced code which does not compile fails here, not in front
// of a reader.
//
// Usage: node scripts/check-examples.mjs [--framework <name>]... [<page under content/shared>]...
// With no arguments every enabled page and every skill is checked. Naming frameworks or pages
// checks only those, in a folder of its own, so several partial runs can work at once.

import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const webRoot = join(here, "..");
const contentDir = join(webRoot, "content", "shared");
const outDir = join(webRoot, ".doc-examples");
const { onlyFrameworks, onlyPages } = parseArgs(process.argv.slice(2));
const partial = onlyFrameworks.length > 0 || onlyPages.length > 0;
const runDir = partial ? join(outDir, `run-${process.pid}`) : outDir;
// The customer skills in the repository's root `skills/` folder. They are checked too, all of
// them and without an enable-list: an AI assistant copies a skill's code as written, so a
// skill that stops compiling after an API change must fail the build, not ship.
const skillsDir = join(webRoot, "..", "..", "skills");

// Enable-list. Expand this array to bring more pages under the harness: see design §2.5 for why
// this is a plain array and not a frontmatter flag.
const ENABLED_FILES = [
  "getting-started/installation.mdx",
  "getting-started/quick-start.mdx",
  "getting-started/configuration.mdx",
  "getting-started/self-hosted.mdx",
  "getting-started/which-api.mdx",
  "getting-started/vanilla.mdx",
  "self-host/quickstart.mdx",
  "self-host/databases.mdx",
  "self-host/mounting.mdx",
  "self-host/retention.mdx",
  "self-host/data-requests.mdx",
  "self-host/api-reference.mdx",
  "self-host/compatible-backends.mdx",
  "store/using-the-store.mdx",
  "store/build-your-own-ui.mdx",
  "store/build-an-adapter.mdx",
  "migration.mdx",
  "hooks/index.mdx",
  "hooks/use-consent.mdx",
  "hooks/use-consent-actions.mdx",
  "hooks/use-on-consent-change.mdx",
  "hooks/focused-hooks.mdx",
  "hooks/low-level-hooks.mdx",
  "client-functions.mdx",
  "accessibility.mdx",
  "headless/index.mdx",
  "rendering.mdx",
  "headless/banner.mdx",
  "headless/preferences.mdx",
  "headless/opt-out.mdx",
  "components/index.mdx",
  "components/cookie-banner.mdx",
  "components/cookie-preferences.mdx",
  "components/cookie-opt-out.mdx",
  "components/recall-button.mdx",
  "components/gated-script.mdx",
  "components/gated-frame.mdx",
  "components/reload-notice.mdx",
  "troubleshooting.mdx",
  "testing.mdx",
  "glossary.mdx",
  "typescript.mdx",
  "architecture.mdx",
  "network-blocking.mdx",
  "embeds.mdx",
  "styling/overview.mdx",
  "styling/css-variables.mdx",
  "styling/critical-css.mdx",
  "styling/tailwind.mdx",
  "styling/color-scheme.mdx",
  "styling/theme-tokens.mdx",
  "integrations/google-consent-mode.mdx",
  "integrations/ahrefs-analytics.mdx",
  "integrations/amplitude.mdx",
  "integrations/ga4.mdx",
  "integrations/google-tag-manager.mdx",
  "integrations/google-ads.mdx",
  "integrations/hotjar.mdx",
  "integrations/matomo.mdx",
  "integrations/microsoft-uet.mdx",
  "integrations/tiktok-pixel.mdx",
  "integrations/reddit-pixel.mdx",
  "integrations/x-pixel.mdx",
  "integrations/crisp.mdx",
  "integrations/cloudflare-zaraz.mdx",
  "integrations/plausible-analytics.mdx",
  "integrations/linkedin-insight.mdx",
  "integrations/vercel-analytics.mdx",
  "integrations/vercel-speed-insights.mdx",
  "integrations/youtube.mdx",
  "integrations/google-maps.mdx",
  "integrations/mixpanel.mdx",
  "integrations/meta-pixel.mdx",
  "integrations/microsoft-clarity.mdx",
  "integrations/posthog.mdx",
  "integrations/segment.mdx",
  "integrations/sentry.mdx",
  "integrations/custom-integration.mdx",
  // translations.mdx is not listed yet: its samples import `@cookieyes/translations`, which
  // this app does not depend on, so they cannot resolve here. Add that workspace dependency,
  // fix the `core` samples that rely on an export the page never defines, then enable the page.
];

const FENCE_OPEN_RE = /^```(\w+)(.*)$/;
const HEADING_RE = /^#{1,6}\s/;
const ATTR_RE = /(?<name>[a-zA-Z0-9_-]+)(?:=(?:"([^"]*)"|'([^']*)'))?/g;

// ---------------------------------------------------------------------------------------
// Per-framework composition. Mirrors src/lib/framework-docs.ts's composeMarkdown: this is a
// plain script and cannot import the TypeScript module, so the two rules are restated here.
// Keep them identical.
// ---------------------------------------------------------------------------------------

const FRAMEWORKS = [
  "nextjs",
  "react",
  "vue",
  "nuxt",
  "svelte",
  "sveltekit",
  "astro",
  "tanstackstart",
  "core",
];
const SWAPPABLE = /@cookieyes\/(react|nextjs)(\/styles\.css|\/critical\.css)?(?![\w/-])/g;
const OPT_OUT = /(^|\s)frameworkSwap=false(\s|$)/;
const USE_CLIENT = /^"use client";\n\n?/;
const APP_DIR_TITLE = /title="app\//;
// Kept identical to VUE_FORBIDDEN in src/lib/framework-docs.ts; a test compares the two.
const VUE_FORBIDDEN = /@cookieyes\/(react|nextjs)(?![\w-])|"use client"|useSyncExternalStore/;
// Kept identical to SVELTE_FORBIDDEN in src/lib/framework-docs.ts; a test compares the two.
const SVELTE_FORBIDDEN =
  /@cookieyes\/(react|nextjs|vue|nuxt)(?![\w-])|"use client"|useSyncExternalStore/;
// Kept identical to SVELTEKIT_FORBIDDEN in src/lib/framework-docs.ts; a test compares the two.
const SVELTEKIT_FORBIDDEN =
  /@cookieyes\/(react|nextjs|vue|nuxt|svelte)(?![\w-])|"use client"|useSyncExternalStore/;
// Kept identical to ASTRO_FORBIDDEN in src/lib/framework-docs.ts; a test compares the two.
const ASTRO_FORBIDDEN =
  /@cookieyes\/(react|nextjs|vue|nuxt|svelte|sveltekit)(?![\w-])|"use client"|useSyncExternalStore/;
// Kept identical to TANSTACKSTART_FORBIDDEN in src/lib/framework-docs.ts; a test compares the two.
const TANSTACKSTART_FORBIDDEN =
  /@cookieyes\/(vue|nuxt|svelte|sveltekit|astro)(?![\w-])|@cookieyes\/nextjs\/(server|styles-route)|from "next[/"]/;
const BLOCK = /<Framework when="([^"]*)">\s*\n((?:(?!<Framework)[\s\S])*?)\n\s*<\/Framework>\n?/g;
const FENCE = /^(```[^\n]*)\n([\s\S]*?)^```[ \t]*$/gm;

function frameworksOf(source, relFile) {
  const fm = /^---\r?\n([\s\S]*?)\r?\n---/.exec(source);
  const line = fm?.[1].split(/\r?\n/).find((l) => l.startsWith("frameworks:"));
  const inner = line && /\[(.*)\]/.exec(line);
  if (!inner) throw new Error(`[check-examples] ${relFile}: frontmatter has no frameworks: [...]`);
  return inner[1]
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function composeFor(source, framework) {
  // Innermost blocks first, repeated until none remain: blocks nest.
  let out = source;
  for (;;) {
    const next = out.replace(BLOCK, (_m, when, inner) =>
      when.split(/\s+/).includes(framework) ? `${inner}\n` : "",
    );
    if (next === out) break;
    out = next;
  }
  out = out.replace(FENCE, (_m, opener, code) => {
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
          `[check-examples] a TanStack Start page has a fence for another framework (vue, svelte, ` +
            `astro, an import of @cookieyes/vue, @cookieyes/nuxt, @cookieyes/svelte, ` +
            `@cookieyes/sveltekit, @cookieyes/astro, a @cookieyes/nextjs subpath or next). ` +
            `Wrap it in <Framework when="...">:\n${code.split("\n").slice(0, 3).join("\n")}`,
        );
      }
    } else if (framework === "astro") {
      if (lang === "tsx" || lang === "vue" || lang === "svelte" || ASTRO_FORBIDDEN.test(code)) {
        throw new Error(
          `[check-examples] an Astro page has a fence for another framework (tsx, vue, svelte, an ` +
            `import of @cookieyes/react, @cookieyes/nextjs, @cookieyes/vue, @cookieyes/nuxt, ` +
            `@cookieyes/svelte or @cookieyes/sveltekit, a "use client" line or ` +
            `useSyncExternalStore). Wrap it in <Framework when="...">:\n${code.split("\n").slice(0, 3).join("\n")}`,
        );
      }
    } else if (framework === "sveltekit") {
      if (lang === "tsx" || lang === "vue" || SVELTEKIT_FORBIDDEN.test(code)) {
        throw new Error(
          `[check-examples] a SvelteKit page has a React, Vue or plain Svelte fence (tsx, vue, a ` +
            `@cookieyes/react, @cookieyes/nextjs, @cookieyes/vue, @cookieyes/nuxt or ` +
            `@cookieyes/svelte import, a "use client" line or useSyncExternalStore). Wrap it in ` +
            `<Framework when="...">:\n${code.split("\n").slice(0, 3).join("\n")}`,
        );
      }
    } else if (framework === "svelte") {
      if (lang === "tsx" || lang === "vue" || SVELTE_FORBIDDEN.test(code)) {
        throw new Error(
          `[check-examples] a Svelte page has a React or Vue fence (tsx, vue, a @cookieyes/react, ` +
            `@cookieyes/nextjs, @cookieyes/vue or @cookieyes/nuxt import, a "use client" line or ` +
            `useSyncExternalStore). Wrap it in <Framework when="...">:\n` +
            code.split("\n").slice(0, 3).join("\n"),
        );
      }
    } else if (handWritten) {
      if (lang === "tsx" || VUE_FORBIDDEN.test(code)) {
        throw new Error(
          `[check-examples] a ${framework === "vue" ? "Vue" : "Nuxt"} page has a React fence (tsx, a @cookieyes/react or ` +
            `@cookieyes/nextjs import, a "use client" line or useSyncExternalStore). Wrap it in ` +
            `<Framework when="nextjs react">:\n${code.split("\n").slice(0, 3).join("\n")}`,
        );
      }
    }
    if (framework !== "core" && !handWritten && !OPT_OUT.test(opener)) {
      swapped = swapped.replace(
        SWAPPABLE,
        (_s, _pkg, suffix) => `@cookieyes/${framework}${suffix ?? ""}`,
      );
    }
    let head = opener;
    if (framework !== "nextjs" && framework !== "nuxt") {
      swapped = swapped.replace(USE_CLIENT, "");
      head = head.replace(APP_DIR_TITLE, 'title="src/');
    }
    return `${head}\n${swapped}\`\`\``;
  });
  return out;
}

// ---------------------------------------------------------------------------------------

function parseMeta(meta) {
  const attrs = {};
  for (const m of meta.matchAll(ATTR_RE)) attrs[m.groups.name] = m[2] ?? m[3] ?? true;
  return attrs;
}

/**
 * Splits a composed page into the groups of files that compile together. `componentLang` adds
 * the fences of that language (`vue` on Vue and Nuxt pages, `svelte` on Svelte pages).
 * `untitledDir` is where a fence without a title is written: a Nuxt file must sit in the app's
 * source folder to get its auto-imports.
 */
function extractGroups(mdxSource, componentLang = null, untitledDir = "") {
  const lines = mdxSource.split("\n");
  const groups = [];
  let currentGroup = null;
  let sectionId = 0;
  let inFence = false;
  let fenceLang = "";
  let fenceMeta = {};
  let fenceBuf = [];
  let fenceStartLine = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!inFence && HEADING_RE.test(line)) {
      sectionId++;
      currentGroup = null;
      continue;
    }
    const open = !inFence && FENCE_OPEN_RE.exec(line);
    if (open) {
      inFence = true;
      fenceLang = open[1];
      fenceMeta = parseMeta(open[2]);
      fenceBuf = [];
      fenceStartLine = i + 1;
      continue;
    }
    if (inFence && line.trim() === "```") {
      inFence = false;
      // `vue` and `svelte` fences are single-file components. They join the groups of their own
      // variants only, where vue-tsc or svelte-check compiles them next to the `ts` fences that
      // import them.
      const isTs =
        fenceLang === "ts" ||
        fenceLang === "tsx" ||
        (componentLang !== null && fenceLang === componentLang);
      const skipped = fenceMeta.check === "false";
      if (isTs && !skipped) {
        // Fences under one heading compile together, so they can import each other. A
        // fence with group="name" joins that named group instead, for a walkthrough whose
        // files sit under separate step headings.
        const named = typeof fenceMeta.group === "string" ? fenceMeta.group : null;
        if (named) {
          currentGroup = groups.find((g) => g.name === named) ?? null;
          if (!currentGroup) {
            currentGroup = { sectionId, name: named, files: [] };
            groups.push(currentGroup);
          }
        } else if (!currentGroup || currentGroup.sectionId !== sectionId || currentGroup.name) {
          currentGroup = { sectionId, files: [] };
          groups.push(currentGroup);
        }
        const relPath =
          typeof fenceMeta.title === "string"
            ? fenceMeta.title
            : `${untitledDir}example-${fenceStartLine}.${fenceLang}`;
        currentGroup.files.push({ relPath, content: fenceBuf.join("\n"), line: fenceStartLine });
      }
      continue;
    }
    if (inFence) fenceBuf.push(line);
  }
  return groups;
}

/**
 * A fence's `title=` becomes the on-disk filename for that example, so it is attacker-controlled
 * in the same sense any committed content is. `join()` happily resolves `../` out of the output
 * directory, which would let a title like `../../../src/app/page.tsx` overwrite real source when
 * the harness runs. Contain it: resolve the path and require it to stay under `groupDir`.
 */
function resolveContained(groupDir, relPath, relFile, line) {
  const target = resolve(groupDir, relPath);
  const rel = relative(groupDir, target);
  if (rel === "" || rel === ".." || rel.startsWith(`..${sep}`)) {
    throw new Error(
      `[check-examples] ${relFile}:${line}: fence title ${JSON.stringify(relPath)} resolves ` +
        `outside the example directory. Titles must be relative paths inside the example, ` +
        `e.g. "app/layout.tsx".`,
    );
  }
  return target;
}

/**
 * The Vue variant's compiler settings: no Next types, and JSX left to Vue. Unlike the
 * React base, nothing here declares `*.css`; the harness adds that to each group (see
 * checkVariant) because the stylesheet import is the reader's bundler's job, not the SDK's.
 */
function writeVueTsconfig() {
  const base = {
    compilerOptions: {
      target: "ESNext",
      lib: ["dom", "dom.iterable", "esnext"],
      jsx: "preserve",
      module: "esnext",
      moduleResolution: "bundler",
      strict: true,
      noEmit: true,
      esModuleInterop: true,
      forceConsistentCasingInFileNames: true,
      skipLibCheck: true,
      isolatedModules: true,
      resolveJsonModule: true,
      types: ["node"],
    },
  };
  const path = join(runDir, "tsconfig.vue.json");
  writeFileSync(path, JSON.stringify(base, null, 2));
  return path;
}

/**
 * The Svelte variant's compiler settings: no Next types and no JSX. `verbatimModuleSyntax` is on,
 * as in a new Svelte project, so an example that imports a type without `import type` fails
 * here and not in the reader's editor. As for Vue, `*.css` is declared per group by the harness.
 */
function writeSvelteTsconfig() {
  const base = {
    compilerOptions: {
      target: "ESNext",
      lib: ["dom", "dom.iterable", "esnext"],
      module: "esnext",
      moduleResolution: "bundler",
      strict: true,
      noEmit: true,
      esModuleInterop: true,
      forceConsistentCasingInFileNames: true,
      skipLibCheck: true,
      isolatedModules: true,
      verbatimModuleSyntax: true,
      resolveJsonModule: true,
      types: ["node"],
    },
  };
  const path = join(runDir, "tsconfig.svelte.json");
  writeFileSync(path, JSON.stringify(base, null, 2));
  return path;
}

function writeBaseTsconfig() {
  const base = {
    compilerOptions: {
      target: "ESNext",
      lib: ["dom", "dom.iterable", "esnext"],
      jsx: "react-jsx",
      module: "esnext",
      moduleResolution: "bundler",
      strict: true,
      noEmit: true,
      esModuleInterop: true,
      forceConsistentCasingInFileNames: true,
      skipLibCheck: true,
      isolatedModules: true,
      resolveJsonModule: true,
      // Pulls in next/types/global.d.ts (declare module '*.css' {}): see design §2.5.
      types: ["next"],
    },
  };
  const path = join(runDir, "tsconfig.base.json");
  writeFileSync(path, JSON.stringify(base, null, 2));
  return path;
}

// Some examples import the reader's own tooling rather than ours: a
// design-system component (conventionally `@/components/ui/*`) in the
// `asChild` demos, a test runner in the end-to-end ones, or Testing Library in
// the `test-consent` skill. Those belong to the reader and cannot resolve
// here, but the examples are still worth checking for their CookieYes usage.
// Ambient declarations type only those imports as `any`, so the rest of each
// file is checked for real.
// The test-runner stub carries just enough of a signature that destructured
// fixtures (`{ page }`) are contextually typed rather than implicitly `any`,
// which `strict` would otherwise reject.
// The Self-host pages mount `@cookieyes/backend` in the reader's own server and
// database client; those, and the Bun and Deno globals, are stubbed the same way.
// The Vercel Web Analytics and Speed Insights pages start the reader's own `@vercel/analytics`
// and `@vercel/speed-insights`. Their stubs type the event, so each page's own-beforeSend
// example is checked; the subpaths are untyped. The Amplitude and Plausible pages load the
// reader's own Amplitude packages and `@plausible-analytics/tracker`, untyped here as well.
// The Sentry page starts the reader's own Sentry SDK, a different `@sentry/*` package per
// framework; they are untyped, and the options are checked against `sentryOptions()`.
const READER_TOOLING = [
  'declare module "@/*";',
  'declare module "@testing-library/react";',
  'declare module "@playwright/test" {',
  "  type Fixtures = Record<string, any>;",
  "  export const test: (name: string, fn: (fixtures: Fixtures) => unknown) => void;",
  "  export const expect: (actual: unknown) => Record<string, any>;",
  "}",
  'declare module "pg";',
  'declare module "postgres";',
  'declare module "@neondatabase/serverless";',
  'declare module "better-sqlite3";',
  'declare module "express";',
  'declare module "fastify" {',
  "  export type FastifyRequest = any;",
  "  export type FastifyReply = any;",
  "  const Fastify: any;",
  "  export default Fastify;",
  "}",
  'declare module "hono" {',
  "  export type Context = any;",
  "  export const Hono: any;",
  "}",
  'declare module "bun:sqlite";',
  'declare module "vitest";',
  'declare module "@vercel/analytics" {',
  '  export type BeforeSendEvent = { type: "pageview" | "event"; url: string };',
  "  export const inject: (props?: Record<string, unknown>) => void;",
  "}",
  'declare module "@vercel/analytics/*";',
  'declare module "@vercel/speed-insights" {',
  '  type BeforeSendEvent = { type: "vital"; url: string; route?: string };',
  "  export type BeforeSendMiddleware = (",
  "    event: BeforeSendEvent,",
  "  ) => BeforeSendEvent | null | undefined | false;",
  "  export const injectSpeedInsights: (props?: Record<string, unknown>) => void;",
  "}",
  'declare module "@vercel/speed-insights/*";',
  'declare module "@plausible-analytics/tracker";',
  'declare module "@amplitude/analytics-browser";',
  'declare module "@amplitude/plugin-session-replay-browser";',
  'declare module "@sentry/*";',
  "declare const Bun: { serve(options: { fetch: (request: Request) => Promise<Response> }): unknown };",
  "declare const Deno: { serve(handler: (request: Request) => Promise<Response>): unknown };",
  "",
].join("\n");

function reportFailure(error, relFile, variant, group) {
  process.stderr.write(String(error.stdout ?? ""));
  process.stderr.write(String(error.stderr ?? ""));
  process.stderr.write(
    `\n[check-examples] FAILED: ${relFile} as ${variant} (heading group ${group.sectionId}); ` +
      `${group.files.map((f) => f.relPath).join(", ")}\n`,
  );
}

/**
 * Type-checks every fence group of one composed source. Returns false when any group fails;
 * the compiler output is already written to stderr by then.
 */
function checkVariant(relFile, variant, source, baseTsconfigPath, rootDir = runDir) {
  const variantId = `${relFile.replace(/[\\/]/g, "__")}__${variant}`;
  const isVue = variant === "vue";
  const isSvelte = variant === "svelte";
  let ok = true;
  extractGroups(source, isVue ? "vue" : isSvelte ? "svelte" : null).forEach((group, idx) => {
    const groupDir = join(rootDir, variantId, `group-${idx}`);
    mkdirSync(groupDir, { recursive: true });
    for (const f of group.files) {
      const target = resolveContained(groupDir, f.relPath, relFile, f.line);
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, f.content);
    }

    writeFileSync(join(groupDir, "reader-tooling.d.ts"), READER_TOOLING);
    if (rootDir === startHarness)
      writeFileSync(join(groupDir, "route-tree.d.ts"), START_ROUTE_TREE);
    // Every Start example imports the config module from Installation; a group may replace it.
    if (variant === "tanstackstart" && !group.files.some((f) => f.relPath === START_CONFIG_PATH)) {
      mkdirSync(join(groupDir, "src", "lib"), { recursive: true });
      writeFileSync(join(groupDir, START_CONFIG_PATH), START_CONFIG);
    }
    // The stylesheet import (`@cookieyes/vue/styles.css`) is resolved by the reader's bundler.
    // Next's own types declare `*.css` for the other variants; the Vue and Svelte variants need
    // it said here, and only here, so the user-facing example stays exactly what a reader writes.
    if (isVue || isSvelte || variant === "tanstackstart") {
      writeFileSync(join(groupDir, "harness-env.d.ts"), 'declare module "*.css";\n');
    }
    writeFileSync(
      join(groupDir, "tsconfig.json"),
      JSON.stringify(
        {
          extends: baseTsconfigPath,
          // A bare `**/*` leaves `.vue` and `.svelte` files out of the program.
          include: isVue
            ? ["**/*.ts", "**/*.vue"]
            : isSvelte
              ? ["**/*.ts", "**/*.svelte"]
              : ["**/*"],
        },
        null,
        2,
      ),
    );

    // svelte-check compiles `.svelte` files and the `.ts` files next to them in one program,
    // as vue-tsc does for `.vue` files. Warnings (accessibility hints) do not fail the check.
    const command = isSvelte
      ? ["svelte-check", "--workspace", groupDir, "--tsconfig", join(groupDir, "tsconfig.json")]
      : [isVue ? "vue-tsc" : "tsc", "--noEmit", "-p", groupDir];
    try {
      execFileSync("pnpm", ["exec", ...command], {
        cwd: webRoot,
        stdio: ["ignore", "pipe", "pipe"],
      });
    } catch (error) {
      ok = false;
      reportFailure(error, relFile, variant, group);
    }
  });
  return ok;
}

// ---------------------------------------------------------------------------------------
// Nuxt. A Nuxt example has no imports: `defineNuxtConfig`, `defineAppConfig`, the composables
// and the components are auto-imported, and the `cookieyes` keys of nuxt.config.ts and
// app.config.ts are typed by the module. A plain vue-tsc program knows none of that, so the
// Nuxt variant is checked inside a real Nuxt app that installs @cookieyes/nuxt. Its types are
// generated once with `nuxi prepare`; each group's files are then written into the app under
// their titles (a fence titled `nuxt.config.ts` or `app/app.config.ts` is checked as that file)
// and vue-tsc runs on the app's own project references, as `nuxi typecheck` does.
// ---------------------------------------------------------------------------------------

const NUXT_DEFAULT_CONFIG = 'export default defineNuxtConfig({ modules: ["@cookieyes/nuxt"] });\n';
/** What `nuxi prepare` and the harness own. Everything else in the app is one group's files. */
const NUXT_KEEP = new Set([".nuxt", "node_modules", "package.json", "tsconfig.json"]);

let nuxtHarness = null;

function prepareNuxtHarness() {
  const dir = join(runDir, "nuxt-app");
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "package.json"), '{ "private": true, "type": "module" }\n');
  writeFileSync(join(dir, "nuxt.config.ts"), NUXT_DEFAULT_CONFIG);
  writeFileSync(
    join(dir, "tsconfig.json"),
    JSON.stringify(
      {
        files: [],
        references: ["app", "server", "shared", "node"].map((name) => ({
          path: `./.nuxt/tsconfig.${name}.json`,
        })),
      },
      null,
      2,
    ),
  );
  execFileSync("pnpm", ["exec", "nuxi", "prepare", dir], {
    cwd: webRoot,
    stdio: ["ignore", "pipe", "pipe"],
  });
  return dir;
}

function checkNuxtVariant(relFile, source) {
  nuxtHarness ??= prepareNuxtHarness();
  const appDir = nuxtHarness;
  let ok = true;
  for (const group of extractGroups(source, "vue", "app/")) {
    for (const entry of readdirSync(appDir)) {
      if (!NUXT_KEEP.has(entry)) rmSync(join(appDir, entry), { recursive: true, force: true });
    }
    writeFileSync(join(appDir, "nuxt.config.ts"), NUXT_DEFAULT_CONFIG);
    // In `shared/`, the one folder Nuxt's app, server and shared tsconfigs all include, so the
    // stubs reach a server route as well as a component.
    mkdirSync(join(appDir, "shared"), { recursive: true });
    writeFileSync(join(appDir, "shared", "reader-tooling.d.ts"), READER_TOOLING);
    for (const f of group.files) {
      const target = resolveContained(appDir, f.relPath, relFile, f.line);
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, f.content);
    }
    try {
      // `--force`: every group reuses the same project, so nothing may count as up to date.
      execFileSync("pnpm", ["exec", "vue-tsc", "-b", appDir, "--force", "--noEmit"], {
        cwd: webRoot,
        stdio: ["ignore", "pipe", "pipe"],
      });
    } catch (error) {
      ok = false;
      reportFailure(error, relFile, "nuxt", group);
    }
  }
  return ok;
}

// ---------------------------------------------------------------------------------------
// SvelteKit. A SvelteKit example spreads over the app's own files (`src/hooks.server.ts`,
// `src/routes/+layout.server.ts`, `src/routes/+layout.svelte`) and reads route types, so the
// SvelteKit variant is checked inside a real SvelteKit app that installs @cookieyes/sveltekit,
// as Nuxt's is. Each group's files are written into the app under their titles,
// `svelte-kit sync` generates the route types for exactly those files, and
// svelte-check runs on the app. Warnings (accessibility hints) do not fail the check.
// ---------------------------------------------------------------------------------------

/** What the harness owns. Everything else in the app is one group's files, or a default. */
const KIT_KEEP = new Set([".svelte-kit", "package.json", "svelte.config.js", "tsconfig.json"]);
/**
 * The files every SvelteKit app has, written before each group so a group may replace them: a
 * page that shows only the root layout still imports the config from `src/lib/cookieyes.ts`, and
 * its `data.consent` is typed by the `load` every app has.
 */
const KIT_DEFAULT_FILES = {
  "src/app.html":
    '<!doctype html>\n<html lang="en">\n  <head>\n    <meta charset="utf-8" />\n    %sveltekit.head%\n  </head>\n  <body>\n    <div>%sveltekit.body%</div>\n  </body>\n</html>\n',
  "src/app.d.ts": '/// <reference types="@cookieyes/sveltekit" />\nexport {};\n',
  // `svelte-kit sync` refuses an app with no route at all.
  "src/routes/+page.svelte": "<h1>Your app</h1>\n",
  "src/routes/+layout.server.ts":
    'import { loadConsent } from "@cookieyes/sveltekit";\n\nexport const load = loadConsent;\n',
  "src/lib/cookieyes.ts":
    'import type { CookieYesConfig } from "@cookieyes/sveltekit";\n\nexport const config: CookieYesConfig = { mode: "cookie-only" };\n',
};
const svelteKitBin = join(webRoot, "node_modules", "@sveltejs", "kit", "svelte-kit.js");

let kitHarness = null;

function prepareKitHarness() {
  const dir = join(runDir, "sveltekit-app");
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "package.json"), '{ "private": true, "type": "module" }\n');
  writeFileSync(join(dir, "svelte.config.js"), "export default { kit: {} };\n");
  // As in a new SvelteKit project: the config `svelte-kit sync` generates (route types,
  // `verbatimModuleSyntax`) under the options `npx sv create` writes.
  writeFileSync(
    join(dir, "tsconfig.json"),
    JSON.stringify(
      {
        extends: "./.svelte-kit/tsconfig.json",
        compilerOptions: {
          esModuleInterop: true,
          forceConsistentCasingInFileNames: true,
          resolveJsonModule: true,
          skipLibCheck: true,
          strict: true,
          moduleResolution: "bundler",
        },
      },
      null,
      2,
    ),
  );
  return dir;
}

function checkKitVariant(relFile, source) {
  kitHarness ??= prepareKitHarness();
  const appDir = kitHarness;
  let ok = true;
  for (const group of extractGroups(source, "svelte", "src/lib/")) {
    for (const entry of readdirSync(appDir)) {
      if (!KIT_KEEP.has(entry)) rmSync(join(appDir, entry), { recursive: true, force: true });
    }
    for (const [file, content] of Object.entries(KIT_DEFAULT_FILES)) {
      mkdirSync(dirname(join(appDir, file)), { recursive: true });
      writeFileSync(join(appDir, file), content);
    }
    writeFileSync(join(appDir, "src", "reader-tooling.d.ts"), READER_TOOLING);
    for (const f of group.files) {
      const target = resolveContained(appDir, f.relPath, relFile, f.line);
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, f.content);
    }
    try {
      execFileSync(process.execPath, [svelteKitBin, "sync"], {
        cwd: appDir,
        stdio: ["ignore", "pipe", "pipe"],
      });
      execFileSync(
        "pnpm",
        [
          "exec",
          "svelte-check",
          "--workspace",
          appDir,
          "--tsconfig",
          join(appDir, "tsconfig.json"),
        ],
        { cwd: webRoot, stdio: ["ignore", "pipe", "pipe"] },
      );
    } catch (error) {
      ok = false;
      reportFailure(error, relFile, "sveltekit", group);
    }
  }
  return ok;
}

// ---------------------------------------------------------------------------------------
// Astro. An Astro example spreads over the app's own files (`astro.config.ts`, a layout, a page)
// and reads `Astro.locals.cookieyes`, which the integration types through `injectTypes`, so the
// Astro variant is checked inside a real Astro app that installs @cookieyes/astro, as Nuxt's and
// SvelteKit's are. `astro check` syncs the generated types for exactly the files of the group and
// then type-checks the `.astro` and `.ts` files together. Warnings and hints do not fail it.
// ---------------------------------------------------------------------------------------

/** What the harness owns. Everything else in the app is one group's files, or a default. */
const ASTRO_KEEP = new Set([".astro", "node_modules", "package.json", "tsconfig.json"]);
/**
 * The files every Astro app has, written before each group so a group may replace them: a page
 * that shows only the layout still imports it from `src/layouts/Layout.astro`, and the config
 * is replaced by a fence titled `astro.config.ts`.
 */
const ASTRO_DEFAULT_FILES = {
  "astro.config.ts":
    'import cookieyes from "@cookieyes/astro";\nimport { defineConfig } from "astro/config";\n\nexport default defineConfig({ integrations: [cookieyes()] });\n',
  "src/layouts/Layout.astro":
    '---\nimport { CookieYesRoot } from "@cookieyes/astro/components";\n---\n<html lang="en">\n  <head><meta charset="utf-8" /></head>\n  <body>\n    <CookieYesRoot />\n    <slot />\n  </body>\n</html>\n',
  "src/pages/index.astro": "<h1>Your app</h1>\n",
};
const astroBin = join(webRoot, "node_modules", ".bin", "astro");

/**
 * Whether this Node meets the installed astro's `engines.node` floor (22.23.4 for 7.4). The repo
 * still supports Node 20, where `astro check` refuses to start, so the Astro variants are skipped
 * there with a warning instead of failing every Astro fence; Node 22 and 24 check them.
 */
function canRunAstro() {
  const pkg = JSON.parse(
    readFileSync(join(webRoot, "node_modules", "astro", "package.json"), "utf8"),
  );
  const want = /(\d+)\.(\d+)\.(\d+)/
    .exec(pkg.engines?.node ?? "")
    ?.slice(1)
    .map(Number) ?? [0, 0, 0];
  const have = process.versions.node.split(".").map(Number);
  for (let i = 0; i < 3; i++) {
    if ((have[i] ?? 0) !== (want[i] ?? 0)) return (have[i] ?? 0) > (want[i] ?? 0);
  }
  return true;
}

let astroSupported = null;
let astroHarness = null;

function prepareAstroHarness() {
  const dir = join(runDir, "astro-app");
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "package.json"), '{ "private": true, "type": "module" }\n');
  // As in a new Astro project: the strict preset, with the types `astro sync` generates.
  writeFileSync(
    join(dir, "tsconfig.json"),
    JSON.stringify(
      {
        extends: "astro/tsconfigs/strict",
        include: [".astro/types.d.ts", "**/*"],
        exclude: ["dist"],
      },
      null,
      2,
    ),
  );
  return dir;
}

function checkAstroVariant(relFile, source) {
  if (astroSupported === null) {
    astroSupported = canRunAstro();
    if (!astroSupported) {
      console.warn(
        `[check-examples] WARNING: skipping Astro variants: astro does not run on Node ${process.versions.node}.`,
      );
    }
  }
  if (!astroSupported) return true;
  astroHarness ??= prepareAstroHarness();
  const appDir = astroHarness;
  let ok = true;
  for (const group of extractGroups(source, "astro", "src/lib/")) {
    for (const entry of readdirSync(appDir)) {
      if (!ASTRO_KEEP.has(entry)) rmSync(join(appDir, entry), { recursive: true, force: true });
    }
    const titled = new Set(group.files.map((f) => f.relPath));
    for (const [file, content] of Object.entries(ASTRO_DEFAULT_FILES)) {
      if (titled.has(file)) continue;
      mkdirSync(dirname(join(appDir, file)), { recursive: true });
      writeFileSync(join(appDir, file), content);
    }
    mkdirSync(join(appDir, "src"), { recursive: true });
    writeFileSync(join(appDir, "src", "reader-tooling.d.ts"), READER_TOOLING);
    for (const f of group.files) {
      const target = resolveContained(appDir, f.relPath, relFile, f.line);
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, f.content);
    }
    try {
      execFileSync(astroBin, ["check", "--root", appDir], {
        cwd: appDir,
        stdio: ["ignore", "pipe", "pipe"],
      });
    } catch (error) {
      ok = false;
      reportFailure(error, relFile, "astro", group);
    }
  }
  return ok;
}

// ---------------------------------------------------------------------------------------
// TanStack Start. A Start page is the React page with the import swapped, plus the Start-only
// files (`src/routes/__root.tsx`, a server route, a server function). Those import
// `@tanstack/react-router` and `@tanstack/react-start`, which this app does not depend on, so
// the Start variant compiles inside a folder whose `node_modules` links the built
// `@cookieyes/tanstackstart` and the Start packages it is built against. Everything else
// (React and its types) resolves from this app, one level up, as for the React variant.
// ---------------------------------------------------------------------------------------

/**
 * What the route generator writes into every Start app's `routeTree.gen.ts`: the file routes
 * by path, which `createFileRoute(path)` checks its argument against, and the import that adds
 * Start's `server` option to a route. Only the paths the docs use are listed.
 */
const START_ROUTE_TREE = [
  'import type { AnyRoute } from "@tanstack/react-router";',
  'import type {} from "@tanstack/react-start";',
  "",
  "type FileRoute<P extends string> = {",
  "  id: P;",
  "  path: P;",
  "  fullPath: P;",
  "  preLoaderRoute: AnyRoute;",
  "  parentRoute: AnyRoute;",
  "};",
  "",
  'declare module "@tanstack/react-router" {',
  "  interface FileRoutesByPath {",
  '    "/": FileRoute<"/">;',
  '    "/cookieyes/styles.css": FileRoute<"/cookieyes/styles.css">;',
  '    "/api/consent": FileRoute<"/api/consent">;',
  '    "/api/cron/prune": FileRoute<"/api/cron/prune">;',
  '    "/api/consent/$": FileRoute<"/api/consent/$">;',
  "  }",
  "}",
  "",
].join("\n");

const START_CONFIG_PATH = "src/lib/cookieyes.ts";
const START_CONFIG = [
  'import type { CookieYesConfig } from "@cookieyes/tanstackstart";',
  "",
  'export const config: CookieYesConfig = { mode: "cookie-only", regulation: "GDPR" };',
  "",
].join("\n");

let startHarness = null;

function prepareStartHarness() {
  const dir = join(runDir, "tanstackstart-app");
  const adapter = join(webRoot, "..", "..", "sdk", "tanstackstart");
  mkdirSync(join(dir, "node_modules", "@cookieyes"), { recursive: true });
  mkdirSync(join(dir, "node_modules", "@tanstack"), { recursive: true });
  symlinkSync(adapter, join(dir, "node_modules", "@cookieyes", "tanstackstart"), "dir");
  for (const name of ["react-router", "react-start"]) {
    const target = realpathSync(join(adapter, "node_modules", "@tanstack", name));
    symlinkSync(target, join(dir, "node_modules", "@tanstack", name), "dir");
  }
  return dir;
}

/** The React settings without Next's types: a Start app declares `*.css` through Vite. */
function writeStartTsconfig() {
  const base = JSON.parse(readFileSync(join(runDir, "tsconfig.base.json"), "utf8"));
  base.compilerOptions.types = ["node"];
  const path = join(runDir, "tsconfig.tanstackstart.json");
  writeFileSync(path, JSON.stringify(base, null, 2));
  return path;
}

function parseArgs(args) {
  const onlyFrameworks = [];
  const onlyPages = [];
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === "--framework") onlyFrameworks.push(args[++i]);
    else if (arg.startsWith("--framework=")) onlyFrameworks.push(arg.slice("--framework=".length));
    else onlyPages.push(arg.replace(/^content\/shared\//, ""));
  }
  return { onlyFrameworks, onlyPages };
}

function main() {
  for (const fw of onlyFrameworks) {
    if (!FRAMEWORKS.includes(fw)) throw new Error(`[check-examples] unknown framework "${fw}"`);
  }
  for (const page of onlyPages) {
    if (!ENABLED_FILES.includes(page)) {
      throw new Error(`[check-examples] "${page}" is not in ENABLED_FILES`);
    }
  }
  rmSync(runDir, { recursive: true, force: true });
  mkdirSync(runDir, { recursive: true });
  const reactTsconfigPath = writeBaseTsconfig();
  const vueTsconfigPath = writeVueTsconfig();
  const svelteTsconfigPath = writeSvelteTsconfig();
  const startTsconfigPath = writeStartTsconfig();
  startHarness = prepareStartHarness();

  let checkedFiles = 0;
  let checkedVariants = 0;
  let checkedSkills = 0;
  let skippedFences = 0;
  let failed = false;

  for (const relFile of ENABLED_FILES) {
    if (onlyPages.length > 0 && !onlyPages.includes(relFile)) continue;
    const absFile = join(contentDir, relFile);
    // A page can be enable-listed before it exists (the list is written against the
    // design's page plan). That is not an error in the harness: the missing page is
    // skipped with a clear warning rather than crashing the whole run. Once
    // the page lands it is picked up automatically on the next run.
    if (!existsSync(absFile)) {
      console.warn(`[check-examples] WARNING: skipping "${relFile}"; file does not exist yet.`);
      continue;
    }
    const source = readFileSync(absFile, "utf8");
    skippedFences += (source.match(/check="false"/g) ?? []).length;

    const frameworks = frameworksOf(source, relFile).filter(
      (fw) =>
        FRAMEWORKS.includes(fw) && (onlyFrameworks.length === 0 || onlyFrameworks.includes(fw)),
    );
    for (const framework of frameworks) {
      const composed = composeFor(source, framework);
      const ok =
        framework === "nuxt"
          ? checkNuxtVariant(relFile, composed)
          : framework === "sveltekit"
            ? checkKitVariant(relFile, composed)
            : framework === "astro"
              ? checkAstroVariant(relFile, composed)
              : framework === "tanstackstart"
                ? checkVariant(relFile, framework, composed, startTsconfigPath, startHarness)
                : checkVariant(
                    relFile,
                    framework,
                    composed,
                    framework === "vue"
                      ? vueTsconfigPath
                      : framework === "svelte"
                        ? svelteTsconfigPath
                        : reactTsconfigPath,
                  );
      if (!ok) failed = true;
      checkedVariants++;
    }
    checkedFiles++;
  }

  // Skills are plain Markdown: no frontmatter frameworks and no <Framework> blocks, so each
  // is checked once, exactly as an assistant reads it. A partial run leaves them out.
  for (const skill of partial ? [] : readdirSync(skillsDir).sort()) {
    const absFile = join(skillsDir, skill, "SKILL.md");
    if (!existsSync(absFile)) continue;
    const relFile = `skills/${skill}/SKILL.md`;
    const source = readFileSync(absFile, "utf8");
    skippedFences += (source.match(/check="false"/g) ?? []).length;
    // Inside the Start harness, so a skill's TanStack Start section resolves its imports too.
    if (!checkVariant(relFile, "skill", source, reactTsconfigPath, startHarness)) failed = true;
    checkedSkills++;
  }

  console.log(
    `[check-examples] checked ${checkedFiles} page(s) as ${checkedVariants} framework variant(s) ` +
      `and ${checkedSkills} skill(s), skipped ${skippedFences} opted-out fence(s).`,
  );
  if (failed) {
    console.error("[check-examples] one or more examples failed to type-check.");
    process.exit(1);
  }
}

main();
