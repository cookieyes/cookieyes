import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

export type Layout = "src" | "root";
export type NextRouter = "app" | "pages";

const NEXT_APP_FILES = ["app/layout.tsx", "app/layout.jsx", "app/layout.ts", "app/layout.js"];

const NEXT_PAGES_FILES = ["pages/_app.tsx", "pages/_app.jsx", "pages/_app.ts", "pages/_app.js"];

const REACT_ENTRY_FILES = ["main.tsx", "main.jsx", "main.ts", "main.js", "index.tsx", "index.jsx"];

function anyExists(base: string, files: string[]): boolean {
  return files.some((f) => existsSync(join(base, f)));
}

export function detectNextLayout(cwd: string = process.cwd()): Layout {
  const srcBase = join(cwd, "src");
  if (anyExists(srcBase, NEXT_APP_FILES) || anyExists(srcBase, NEXT_PAGES_FILES)) {
    return "src";
  }
  return "root";
}

export function detectNextRouter(cwd: string, layout: Layout): NextRouter {
  const base = layout === "src" ? join(cwd, "src") : cwd;
  if (anyExists(base, NEXT_APP_FILES)) return "app";
  if (anyExists(base, NEXT_PAGES_FILES)) return "pages";
  return "app";
}

export function detectReactLayout(cwd: string = process.cwd()): Layout {
  if (anyExists(join(cwd, "src"), REACT_ENTRY_FILES)) return "src";
  if (anyExists(cwd, REACT_ENTRY_FILES)) return "root";
  return "src";
}

export type NextProjectPaths = {
  layout: Layout;
  router: NextRouter;
  baseDir: string;
  providerPath: string;
  indexPath: string;
  appLayoutPath: string;
  pagesAppPath: string;
};

export function nextProjectPaths(cwd: string): NextProjectPaths {
  const layout = detectNextLayout(cwd);
  const router = detectNextRouter(cwd, layout);
  const baseDir = layout === "src" ? join(cwd, "src") : cwd;
  return {
    layout,
    router,
    baseDir,
    providerPath: join(baseDir, "components", "consent-manager", "provider.tsx"),
    indexPath: join(baseDir, "components", "consent-manager", "index.tsx"),
    appLayoutPath: join(baseDir, "app", "layout.tsx"),
    pagesAppPath: join(baseDir, "pages", "_app.tsx"),
  };
}

export type ReactEntryCandidate = { path: string; label: string };

export type ReactProjectPaths = {
  layout: Layout;
  baseDir: string;
  providerPath: string;
  indexPath: string;
  entryCandidates: ReactEntryCandidate[];
};

export function reactProjectPaths(cwd: string): ReactProjectPaths {
  const layout = detectReactLayout(cwd);
  const baseDir = layout === "src" ? join(cwd, "src") : cwd;
  const labelPrefix = layout === "src" ? "src/" : "";
  return {
    layout,
    baseDir,
    providerPath: join(baseDir, "components", "consent-manager", "provider.tsx"),
    indexPath: join(baseDir, "components", "consent-manager", "index.tsx"),
    entryCandidates: [
      { path: join(baseDir, "main.tsx"), label: `${labelPrefix}main.tsx` },
      { path: join(baseDir, "main.jsx"), label: `${labelPrefix}main.jsx` },
      { path: join(baseDir, "index.tsx"), label: `${labelPrefix}index.tsx` },
      { path: join(baseDir, "index.jsx"), label: `${labelPrefix}index.jsx` },
    ],
  };
}

export type VueProjectPaths = {
  /** Whether the project's entry file is TypeScript; JavaScript only when `main.js` alone exists. */
  typescript: boolean;
  consentManagerPath: string;
  consentManagerLabel: string;
  rootPath: string;
  entryPath: string;
  entryLabel: string;
  appPath: string;
};

export function vueProjectPaths(cwd: string): VueProjectPaths {
  const src = join(cwd, "src");
  const typescript = existsSync(join(src, "main.ts")) || !existsSync(join(src, "main.js"));
  const ext = typescript ? "ts" : "js";
  return {
    typescript,
    consentManagerPath: join(src, `consent-manager.${ext}`),
    consentManagerLabel: `src/consent-manager.${ext}`,
    rootPath: join(src, "components", "CookieYesRoot.vue"),
    entryPath: join(src, `main.${ext}`),
    entryLabel: `src/main.${ext}`,
    appPath: join(src, "App.vue"),
  };
}

export type SvelteProjectPaths = {
  /** Whether the project's entry file is TypeScript; JavaScript only when `main.js` alone exists. */
  typescript: boolean;
  configPath: string;
  configLabel: string;
  rootPath: string;
  entryPath: string;
  entryLabel: string;
  appPath: string;
};

export function svelteProjectPaths(cwd: string): SvelteProjectPaths {
  const src = join(cwd, "src");
  const typescript = existsSync(join(src, "main.ts")) || !existsSync(join(src, "main.js"));
  const ext = typescript ? "ts" : "js";
  return {
    typescript,
    configPath: join(src, "lib", `cookieyes.${ext}`),
    configLabel: `src/lib/cookieyes.${ext}`,
    rootPath: join(src, "lib", "CookieYesRoot.svelte"),
    entryPath: join(src, `main.${ext}`),
    entryLabel: `src/main.${ext}`,
    appPath: join(src, "App.svelte"),
  };
}

export type NuxtProjectPaths = {
  /** The existing `nuxt.config.*`, or null when the project has none. */
  configPath: string | null;
  configLabel: string;
  /** Where a new app config goes, in Nuxt's source directory. */
  appConfigPath: string;
  appConfigLabel: string;
  /** An `app.config.*` the project already has, which is never overwritten. */
  existingAppConfigLabel: string | null;
  appPath: string;
  appLabel: string;
};

const NUXT_CONFIG_FILES = ["nuxt.config.ts", "nuxt.config.js", "nuxt.config.mjs"];
const NUXT_APP_CONFIG_FILES = ["app.config.ts", "app.config.js", "app.config.mjs"];

export function nuxtProjectPaths(cwd: string): NuxtProjectPaths {
  const config = NUXT_CONFIG_FILES.find((f) => existsSync(join(cwd, f)));
  // JavaScript only when the Nuxt config is a `.js` or `.mjs` file, as the Vue setup does.
  const typescript = config === undefined || config.endsWith(".ts");
  // Nuxt 4 takes `app/` as its source directory when it exists, and the project root otherwise.
  // A Nuxt 3 layout keeps `app.vue` in the root even when an `app/` folder holds other files.
  const rootApp = existsSync(join(cwd, "app.vue")) && !existsSync(join(cwd, "app", "app.vue"));
  const prefix = existsSync(join(cwd, "app")) && !rootApp ? "app/" : "";
  const appConfig = `app.config.${typescript ? "ts" : "js"}`;
  const existing = NUXT_APP_CONFIG_FILES.find((f) => existsSync(join(cwd, prefix, f)));
  return {
    configPath: config === undefined ? null : join(cwd, config),
    configLabel: config ?? "nuxt.config.ts",
    appConfigPath: join(cwd, prefix, appConfig),
    appConfigLabel: `${prefix}${appConfig}`,
    existingAppConfigLabel: existing === undefined ? null : `${prefix}${existing}`,
    appPath: join(cwd, prefix, "app.vue"),
    appLabel: `${prefix}app.vue`,
  };
}

export type SveltekitProjectPaths = {
  /** Whether the new files are TypeScript; decided by the hooks file or, failing that, a tsconfig. */
  typescript: boolean;
  configPath: string;
  configLabel: string;
  /** The `hooks.server.*` the project has, or the one to create. */
  hooksPath: string;
  hooksLabel: string;
  hooksExists: boolean;
  /** The `+layout.server.*` the project already has, which is never overwritten. */
  existingLayoutServerLabel: string | null;
  layoutServerPath: string;
  layoutServerLabel: string;
  stylesRoutePath: string;
  stylesRouteLabel: string;
  layoutPath: string;
  appDtsPath: string;
  /** Whether `svelte.config.*` names `adapter-static`, so no server runs and the page is built once. */
  staticAdapter: boolean;
};

const SVELTEKIT_CONFIG_FILES = ["svelte.config.js", "svelte.config.ts", "svelte.config.mjs"];

export function sveltekitProjectPaths(cwd: string): SveltekitProjectPaths {
  const src = join(cwd, "src");
  const hooks = ["ts", "js"].find((e) => existsSync(join(src, `hooks.server.${e}`)));
  const typescript = hooks === undefined ? existsSync(join(cwd, "tsconfig.json")) : hooks === "ts";
  const ext = typescript ? "ts" : "js";
  const routes = join(src, "routes");
  const existingLayoutServer = ["ts", "js"].find((e) =>
    existsSync(join(routes, `+layout.server.${e}`)),
  );
  const staticAdapter = SVELTEKIT_CONFIG_FILES.some((f) => {
    const path = join(cwd, f);
    return existsSync(path) && /adapter-static/.test(readFileSync(path, "utf-8"));
  });
  return {
    typescript,
    configPath: join(src, "lib", `cookieyes.${ext}`),
    configLabel: `src/lib/cookieyes.${ext}`,
    hooksPath: join(src, `hooks.server.${hooks ?? ext}`),
    hooksLabel: `src/hooks.server.${hooks ?? ext}`,
    hooksExists: hooks !== undefined,
    existingLayoutServerLabel:
      existingLayoutServer === undefined
        ? null
        : `src/routes/+layout.server.${existingLayoutServer}`,
    layoutServerPath: join(routes, `+layout.server.${ext}`),
    layoutServerLabel: `src/routes/+layout.server.${ext}`,
    stylesRoutePath: join(routes, "cookieyes", "styles.css", `+server.${ext}`),
    stylesRouteLabel: `src/routes/cookieyes/styles.css/+server.${ext}`,
    layoutPath: join(routes, "+layout.svelte"),
    appDtsPath: join(src, "app.d.ts"),
    staticAdapter,
  };
}

export type AstroProjectPaths = {
  /** The existing `astro.config.*`, or null when the project has none. */
  configPath: string | null;
  configLabel: string;
  /** The layout to render `<CookieYesRoot />` in, or null when none could be chosen. */
  layoutPath: string | null;
  layoutLabel: string | null;
};

const ASTRO_CONFIG_FILES = [
  "astro.config.mjs",
  "astro.config.ts",
  "astro.config.js",
  "astro.config.mts",
];
// Names an Astro site gives its one page shell, most common first.
const ASTRO_LAYOUT_NAMES = ["Layout.astro", "BaseLayout.astro", "Base.astro", "MainLayout.astro"];

export function astroProjectPaths(cwd: string): AstroProjectPaths {
  const config = ASTRO_CONFIG_FILES.find((f) => existsSync(join(cwd, f)));
  const layouts = join(cwd, "src", "layouts");
  // Only a layout with its own `<body>` can hold the root. With several, a rule picks one, and
  // when none applies the choice is left to the developer: a root in the wrong layout shows the
  // banner on some pages only.
  const shells = existsSync(layouts)
    ? readdirSync(layouts)
        .filter((f) => f.endsWith(".astro"))
        .sort()
        .filter((f) => /<body\b/.test(readFileSync(join(layouts, f), "utf-8")))
    : [];
  const rooted = shells.filter((f) =>
    /CookieYesRoot/.test(readFileSync(join(layouts, f), "utf-8")),
  );
  const chosen =
    rooted.length === 1
      ? rooted[0]
      : shells.length === 1
        ? shells[0]
        : ASTRO_LAYOUT_NAMES.find((f) => shells.includes(f));
  return {
    configPath: config === undefined ? null : join(cwd, config),
    configLabel: config ?? "astro.config.mjs",
    layoutPath: chosen === undefined ? null : join(layouts, chosen),
    layoutLabel: chosen === undefined ? null : `src/layouts/${chosen}`,
  };
}

export type TanstackstartProjectPaths = {
  configPath: string;
  configLabel: string;
  /** The server route that serves the banner stylesheet, at the path its link points to. */
  stylesRoutePath: string;
  stylesRouteLabel: string;
  rootPath: string;
  rootLabel: string;
};

/** Start apps are TypeScript, so the files the CLI writes are too. */
export function tanstackstartProjectPaths(cwd: string): TanstackstartProjectPaths {
  const src = join(cwd, "src");
  return {
    configPath: join(src, "lib", "cookieyes.ts"),
    configLabel: "src/lib/cookieyes.ts",
    stylesRoutePath: join(src, "routes", "cookieyes", "styles[.]css.ts"),
    stylesRouteLabel: "src/routes/cookieyes/styles[.]css.ts",
    rootPath: join(src, "routes", "__root.tsx"),
    rootLabel: "src/routes/__root.tsx",
  };
}
