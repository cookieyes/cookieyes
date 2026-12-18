# @cookieyes/cli

## 0.9.0

### Minor Changes

- ed98eba: `npx @cookieyes/cli init` now sets up a TanStack Start project: it installs `@cookieyes/tanstackstart`, writes the config module to `src/lib/cookieyes.ts` and the styles route to `src/routes/cookieyes/styles[.]css.ts`, and adds the loader, `<CookieYesStyles />` and `CookieYesRoot` to `src/routes/__root.tsx`.

  **New: `--framework tanstackstart`.** A project with `@tanstack/react-start` in its dependencies is detected as TanStack Start, before React, because a Start app has no entry file for the React setup to patch. `--framework react` in such a project stops with an error and writes nothing.

  **Existing files are kept.** A config module or styles route that already exists is skipped, and a root route that already uses `CookieYesRoot` is left alone. A root route with a shape the CLI cannot patch safely is left untouched, and it prints a "Manual step needed" note with the lines to add.

## 0.8.0

### Minor Changes

- 0ffb5de: `npx @cookieyes/cli init` now sets up an Astro 6 or 7 project: it installs `@cookieyes/astro`, adds `cookieyes()` with the options you chose to the `integrations` in `astro.config`, and renders `<CookieYesRoot />` first in the `<body>` of your layout in `src/layouts`.

  **New: `--framework astro`.** A project with `astro` in its dependencies or devDependencies is detected as Astro, before Nuxt, React, Vue and Svelte, which an Astro site only has as island frameworks. It asks the same questions as for the other frameworks. A layout is the one `.astro` file in `src/layouts` that has a `<body>` tag; with several, a `Layout`, `BaseLayout`, `Base` or `MainLayout` is preferred, and a layout that already renders `<CookieYesRoot />` is kept. Extra languages are imported in `astro.config`.

  **Existing files are kept.** An `integrations` array is added to, and one that is missing is created. A project with no `astro.config`, no single layout to choose, or a config or layout with a shape the CLI cannot patch safely is left untouched, and it prints a "Manual step needed" note with the lines to add. Running `init` again does not add the integration twice. No `src/cookieyes.client.ts` is written: it holds options that are functions, such as integrations, and `init` does not ask for any.

  **Island frameworks are refused.** `--framework react`, `--framework vue` or `--framework svelte` in a project detected as Astro stops with an error and writes nothing, as `--framework vue` does in a Nuxt project: use `--framework astro`.

## 0.7.0

### Minor Changes

- 788fb9e: `npx @cookieyes/cli init` now sets up a Vite and Svelte 5 project: it installs `@cookieyes/svelte`, writes `src/lib/cookieyes.ts` and `src/lib/CookieYesRoot.svelte`, imports `@cookieyes/svelte/styles.css` in `src/main.ts` and renders `<CookieYesRoot />` in `src/App.svelte`.

  **New: `--framework svelte`.** A project with `svelte` in its dependencies is detected as Svelte, after Next.js, Nuxt, React and Vue. It asks the same questions as for the other frameworks. When `main.ts` or `App.svelte` has a shape the CLI cannot patch safely, it leaves the file untouched and prints a "Manual step needed" note with the lines to add.

  **SvelteKit is not set up as Svelte.** A project with `@sveltejs/kit` in its dependencies is still treated as vanilla JavaScript, because it has no `main.ts` or `App.svelte` to patch.

- 055244a: `npx @cookieyes/cli init` now sets up a SvelteKit project: it installs `@cookieyes/sveltekit`, writes `src/lib/cookieyes.ts`, adds `cookieyesHandle(config)` to `src/hooks.server.ts`, exports `loadConsent` from `src/routes/+layout.server.ts`, serves the stylesheet from `src/routes/cookieyes/styles.css/+server.ts`, wraps the page in `<CookieYesRoot>` in `src/routes/+layout.svelte` and references the package's types in `src/app.d.ts`.

  **New: `--framework sveltekit`.** A project with `@sveltejs/kit` in its dependencies is detected as SvelteKit, before Nuxt, React, Vue and Svelte. It asks the same questions as for the other frameworks. A project without a `tsconfig.json` gets `.js` files without types, and a project built with `adapter-static` gets no `+layout.server` file, a `<CookieYesRoot>` without `state`, and `export const prerender = true;` in the stylesheet route.

  **Existing files are kept.** A `handle` already in `hooks.server` is composed with `sequence(cookieyesHandle(config), yourHandle)` when its shape is recognised. A `+layout.server` file the project already has is never overwritten, and a `hooks.server` or `+layout.svelte` with a shape the CLI cannot patch safely is left untouched. In each case it prints a "Manual step needed" note with the lines to add. Running `init` again changes nothing.

  **SvelteKit is no longer treated as vanilla JavaScript.** `--framework svelte` in a SvelteKit project exits with an error pointing to `--framework sveltekit`.

## 0.6.0

### Minor Changes

- 3294566: `npx @cookieyes/cli init` now sets up a Nuxt 4 project: it installs `@cookieyes/nuxt`, adds it to the `modules` in `nuxt.config.ts`, writes the options you chose under `cookieyes` in `app/app.config.ts` and renders `<CookieYesRoot />` first in `app/app.vue`.

  **New: `--framework nuxt`.** A project with `nuxt` in its dependencies or devDependencies is detected as Nuxt, before Vue or React. It asks the same questions as for the other frameworks. A project without an `app/` directory gets `app.config.ts` and `app.vue` in its root, and a project with a JavaScript `nuxt.config` gets `app.config.js`.

  **Existing files are kept.** An `app.config` the project already has is never overwritten, and a `nuxt.config` or `app.vue` with a shape the CLI cannot patch safely is left untouched. In each case it prints a "Manual step needed" note with the lines to add. Running `init` again does not add the module twice.

  **Nuxt is no longer treated as vanilla JavaScript.** `--framework vue` in a Nuxt project still exits with an error, now pointing to `--framework nuxt`.

- 0e3e0e5: `npx @cookieyes/cli init` now sets up a Vue 3 project: it installs `@cookieyes/vue`, writes `src/consent-manager.ts` and `src/components/CookieYesRoot.vue`, calls `setupConsent(app)` in `src/main.ts` and renders `<CookieYesRoot />` in `src/App.vue`.

  **New: `--framework vue`.** A project with `vue` in its dependencies is detected as Vue, a project that also has `react` stays React. It asks the same questions as for React. When `main.ts` or `App.vue` has a shape the CLI cannot patch safely, it leaves the file untouched and prints a "Manual step needed" note with the lines to add.

  **Nuxt is not set up as Vue.** A project with `nuxt` in its dependencies is still treated as vanilla JavaScript. Picking Vue there prints a manual step and writes nothing, and `--framework vue` exits with an error.

## 0.5.0

### Minor Changes

- 106f75a: The SDK is now licensed under the Apache License 2.0. You can still use, change, bundle and sell it in open or closed source products, as before.

  **What changes for you.** Keep the `LICENSE` file with any copy you redistribute, and mark the files you change. Apache 2.0 also gives you an explicit patent licence from every contributor, and it does not grant use of the CookieYes name or logo.

  **Earlier versions stay MIT.** Every version published before this one remains under the MIT licence.

## 0.4.0

### Minor Changes

- cc3029a: `init` can now run without questions, for scripts, CI and AI coding tools: pass the answers as flags.

  ```bash
  npx @cookieyes/cli init --yes --api-url /api/consent --no-install
  ```

  Each of `--framework`, `--mode`, `--api-url`, `--regulation`, `--color-scheme`, `--locales` and `--install` / `--no-install` answers one question, and `--yes` takes the default for the rest. With no terminal to ask in, `init` now stops with exit code 1 and names the flag it needs, instead of waiting for input that never comes. An unknown flag or value also stops it.

  **Fixed: `npx @cookieyes/cli init --help` started the setup questions.** It now prints the help text and exits, as `npx @cookieyes/cli --help` already did.

  **Fixed: `--version` always printed `1.0.0`.** It now prints the version of the installed package.

## 0.3.5

### Patch Changes

- 83e09e8: Apps set up in self-hosted mode by `cookieyes init` now retry a consent record that their server failed to store.

  **Fixed: failed records were treated as stored.** For self-hosted mode, `init` wrote a `backend.persist` adapter that sent the record with `fetch` but never threw when the server answered with an error, so the SDK took every record as stored and never sent it again. `init` now writes `apiUrl: "<your URL>"` instead, and the SDK's own sender checks the response and retries. If you set up self-hosted mode with an earlier version, replace the `backend` block in your config with `apiUrl` and the same URL.

## 0.3.4

### Patch Changes

- 8459865: The READMEs now link to the documentation site, [developers.cookieyes.com](https://developers.cookieyes.com). Their "Docs", "Configuration" and "Which API should I use?" links pointed at Markdown files on GitHub that had moved, so they no longer opened anything; they now open the matching page on the site, for the package's own framework. No code change.

## 0.3.3

### Patch Changes

- 1a28d56: Fix the stylesheet import for pnpm users: `@cookieyes/nextjs` now exports its own `styles.css` and `critical.css`.

  **The bug.** Every piece of our documentation told a Next.js consumer to write:

  ```ts
  import "@cookieyes/react/styles.css";
  ```

  That resolves under npm and Yarn Classic, which hoist `@cookieyes/react` to the app's `node_modules` root. **Under pnpm it does not.** pnpm's strict layout puts `@cookieyes/react` in the virtual store — reachable from `@cookieyes/nextjs`, not from the app — so an app that installed only `@cookieyes/nextjs` got `MODULE_NOT_FOUND`, and the fix was not obvious from the error. This is the same resolution rule that already forced `registerNetworkBlocker` to be re-exported from `@cookieyes/react`, applied to a stylesheet.

  Verified with clean installs of the same tarballs: `@cookieyes/react` present at the app root under npm, absent under pnpm.

  **The fix.** `@cookieyes/nextjs` now exports `./styles.css` and `./critical.css`:

  ```ts
  import "@cookieyes/nextjs/styles.css";
  ```

  Each is a one-line `@import` of the real sheet in `@cookieyes/react`, generated by `scripts/emit-css-proxies.mjs`. The specifier is resolved from inside `node_modules/@cookieyes/nextjs`, where the sibling is always reachable, so it works under every package manager — and there is still exactly one copy of the CSS on disk and one source of truth for its contents. Confirmed end to end: a pnpm app depending only on `@cookieyes/nextjs` now builds and serves the full 17 KB sheet.

  **`@cookieyes/react/styles.css` still works** and is unchanged. React consumers should keep using it; Next.js consumers should switch, and must switch if they use pnpm.

  **Both packages now declare `sideEffects: ["**/\*.css"]`instead of`false`.** A package that ships CSS cannot claim to be entirely side-effect-free: a bundler is entitled to drop a side-effect-only import from such a package, which would unstyle the banner with no error and no build failure. Every JS module in both packages is still pure, so tree-shaking is unaffected — `pnpm size` reports the same figures either way.

  The CLI's Next.js scaffold, the README, the quick-start, the installation page and the styling pages now all emit the `nextjs` path. Three doc statements were outright wrong for pnpm users and are corrected — installation.mdx previously said the path "is `@cookieyes/react/styles.css` even in a Next.js app that installed `@cookieyes/nextjs`".

## 0.3.2

### Patch Changes

- e2baba4: Correct two inaccuracies in the CLI README. The example transcript showed the backend-mode option as `Offline — no backend, cookie-only`, but the prompt has been labelled `Cookie-only` for some time. The troubleshooting note also said the CLI "skips files that already exist (it won't overwrite your work)" without qualification — that is true of the files it generates, but your layout or entry file is patched in place and reported as `Updated <file>`. Documentation only; no behaviour change.
- ae888a9: Give every documentation link a working destination.

  Three deprecation warnings previously gave a reader nowhere useful to go: the `mode: "offline"` rename and the `builtInIntegrations` warning carried no link at all, and the builder deprecation pointed at a raw Markdown file in the GitHub repository. All three now link to the [migration guide](https://github.com/cookieyes/cookieyes/blob/main/apps/web/content/docs/migration.mdx).

  The package READMEs linked to a repository copy of the "Which API should I use?" decision tree that had drifted out of date — it still told Next.js users to read server-side consent with `parseCookie()` from `@cookieyes/core`, when the correct API is `getServerConsent()` from `@cookieyes/nextjs/server`. Every README now links to the maintained copy, and the older repository copy is a pointer rather than a second source of truth.

  Links point at the documentation sources in this repository. They will move to the documentation site once it is published.

  Documentation links only; no behaviour or API changes.

## 0.3.1

### Patch Changes

- 779cc07: Point the generated Next.js layout at the returning-visitor setup

  The scaffolded `app/layout.tsx` is a Server Component, which is where a returning visitor's stored
  consent has to be read. It now carries a short comment explaining that by default the banner is
  rendered for everyone and removed after hydration — which returning visitors see as it appearing and
  then vanishing — and linking to the `@cookieyes/nextjs` README section that shows how to avoid it
  with `getServerConsent()`.

  No change to what the scaffold does; the generated app behaves exactly as before.

## 0.3.0

### Minor Changes

- 3332f0d: Add a GitHub star nudge to `init`. Every `npx @cookieyes/cli init` run now prints a short, non-intrusive note before the final summary inviting developers to star the repo at https://github.com/cookieyes/cookieyes.

## 0.2.1

### Patch Changes

- 9ce2fad: Update runtime dependency `@clack/prompts` from 1.5.0 to 1.7.0.

## 0.2.0

### Minor Changes

- 10c922e: Add `mode: "cookie-only"` as the clearer, self-explanatory replacement for `mode: "offline"`.

  Both values behave identically today. `"offline"` is now marked `@deprecated` in
  TypeScript (shows as struck-through in editor autocomplete) and logs a one-time,
  per-page-load console warning pointing to `"cookie-only"`. `"offline"` will be
  removed 3 releases from now; there is no urgency to migrate today, but new
  code and docs should use `"cookie-only"`.

  The CLI (`@cookieyes/cli init`) now scaffolds new projects with `"cookie-only"`
  by default.

  ```diff
   createCookieYes()
  -  .mode("offline")
  +  .mode("cookie-only")
     .mount();
  ```

- 8fdea17: Standardize the configuration API across packages with a single canonical
  `CookieYesConfig` object and one setup function, `initCookieYes(config)`.

  - **`initCookieYes(config)`** is the new setup entry point in `@cookieyes/core`,
    `@cookieyes/react`, and `@cookieyes/nextjs`. A config object is copy-pasteable
    between packages with zero edits.
  - **`CookieYesConfig`** (exported from core, re-exported everywhere) is a flat,
    strictly-typed discriminated union on `mode` — backend keys under
    `mode: "offline"` are now a compile-time error.
  - **`regulation`** is a top-level key everywhere. The nested
    `overrides.regulation` still works (deprecated) and maps to it.
  - **`apiUrl`** replaces `backendURL` as the canonical self-hosted key;
    `backendURL` still works (deprecated) and maps to it.
  - The **`createCookieYes()` builder is deprecated** in favour of
    `initCookieYes`. It keeps working and emits a one-time console warning; it
    will be removed after three release cycles.
  - Non-breaking: the builder, `overrides.regulation`, and `backendURL` all keep
    working through the deprecation window. `ConsentRuntimeOptions` is retained as
    a deprecated alias of `CookieYesConfig`.
  - The `@cookieyes/cli` `init` command now scaffolds `initCookieYes({...})` and
    top-level `regulation`, so fresh projects don't hit the deprecation warnings.

### Patch Changes

- 8a9ea78: Fix the banner, dialogs, and theme colors breaking under a strict
  `style-src` Content Security Policy (e.g. `style-src 'self'`, with no
  `unsafe-inline` and no nonce):

  - The static stylesheet is now a real file, exposed as
    `@cookieyes/react/styles.css` — import it once per app. It no longer
    gets auto-injected as a `<style>` block, which is what a strict CSP
    blocked.
  - Theme colors from `.theme(...)` are applied via `element.style.setProperty(...)`
    instead of a generated `<style>` block, so custom colors and dark/light
    mode keep working under any `style-src` policy, with no nonce needed.
  - If some other style on the page is still blocked, a console warning
    now explains what happened instead of failing silently.
  - The CLI's scaffolded projects (`react` and `nextjs` flows) now include
    the required stylesheet import.

  **Action required:** add `import "@cookieyes/react/styles.css";` once in
  your app (wherever you mount `<CookieYesRoot />`) — without it, the
  banner and dialogs render unstyled.

- 364051f: Overhaul all five package READMEs onto one consistent house template (DEVP-3).

  - **Consistent structure** across core/react/nextjs/translations/cli: hero + tagline, live
    shields.io badges, key features, prerequisites, numbered quick start (all four package
    managers), inline API reference, troubleshooting, and a shared community/support/contributing/
    security footer.
  - **CLI README rewritten** to best-in-class depth: why-vs-manual, the `init` command, global
    flags, a step-by-step expected-output transcript, what-happens-next, and a "no telemetry" note.
  - **Troubleshooting** added to every package (top-3 failure modes each).
  - **Accuracy fixes:** attribution note moved near the top of react/nextjs; pnpm/yarn/bun install
    added to translations; core links to the react/nextjs adapters; regulation coverage stated as
    GDPR + CCPA (the engine does not implement LGPD/TCF); `mode: "offline"` explained in plain
    English. All setup examples use the canonical `initCookieYes(config)` API.
  - **CLI:** the post-`init` docs link now points to the GitHub README until the docs site is live.

  Docs and README-facing strings only; no behavioral logic changed.

## 0.1.1

### Patch Changes

- 8a0a8b0: Faster, smaller-footprint, deterministic banner + first-party minified bundles.

  - **Server-rendered banner (first-byte paint):** `<CookieBanner />` is now present in
    server-rendered HTML and on every load instead of waiting for client hydration. The
    runtime's server snapshot is regulation-aware so GDPR/CCPA markup hydrates without
    mismatch.
  - **Smaller measured footprint:** the full-screen positioning wrapper is now
    `display: contents` (generates no box); fixed positioning and the canonical
    `data-cky-banner` + `role="dialog"` move onto the visible `.cy-banner` card, so the
    banner's reported bounding box equals what the user sees. `Banner.Root` no longer emits
    a default `role` (pass it via props if needed).
  - **Stable selector contract:** `[data-cky-banner]`, `.cy-banner`, `.cy-banner-wrap` are
    now documented, regression-tested public selectors.
  - **Zero layout shift / no load-time network:** the banner uses fixed positioning with a
    transform-only entry animation (CLS 0); offline mode makes no network request on load
    and self-hosted mode only POSTs consent on the user's accept/reject/save.
  - **Build:** migrated from `tsup` to **Rollup**, emitting minified first-party ESM + CJS +
    type declarations with no external runtime URLs. Public APIs and the visual design are
    unchanged.
