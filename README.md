<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/cookieyes/cookieyes/main/.github/assets/banner-dark.svg">
    <img src="https://raw.githubusercontent.com/cookieyes/cookieyes/main/.github/assets/banner-light.svg" alt="CookieYes Consent SDK" width="820">
  </picture>
</p>

# CookieYes Consent SDK

[![CI](https://github.com/cookieyes/cookieyes/actions/workflows/ci.yml/badge.svg)](https://github.com/cookieyes/cookieyes/actions/workflows/ci.yml)
[![License: Apache-2.0](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](./LICENSE)
[![npm](https://img.shields.io/npm/v/@cookieyes/core?label=%40cookieyes%2Fcore)](https://www.npmjs.com/package/@cookieyes/core)

**[Documentation](https://developers.cookieyes.com)** · [Roadmap](https://github.com/orgs/cookieyes/projects/3) · [Contributing](./CONTRIBUTING.md)

Open-source cookie consent SDK for developers. Build consent banners and manage GDPR, CCPA, and privacy compliance. Guides, API reference and a live playground are at **[developers.cookieyes.com](https://developers.cookieyes.com)**.

## Packages

| Package | Description | Version |
|---------|-------------|---------|
| [`@cookieyes/core`](./sdk/core) | Headless consent engine — zero UI, zero deps | [![npm](https://img.shields.io/npm/v/@cookieyes/core)](https://www.npmjs.com/package/@cookieyes/core) |
| [`@cookieyes/ui`](./sdk/ui) | Framework-free banner layer: styles, tokens, markup and accessibility behaviour every adapter shares | [![npm](https://img.shields.io/npm/v/@cookieyes/ui)](https://www.npmjs.com/package/@cookieyes/ui) |
| [`@cookieyes/react`](./sdk/react) | React adapter — components and hooks | [![npm](https://img.shields.io/npm/v/@cookieyes/react)](https://www.npmjs.com/package/@cookieyes/react) |
| [`@cookieyes/vue`](./sdk/vue) | Vue 3 adapter: a plugin, components and composables | [![npm](https://img.shields.io/npm/v/@cookieyes/vue)](https://www.npmjs.com/package/@cookieyes/vue) |
| [`@cookieyes/vanilla`](./sdk/vanilla) | The banner for any page with no framework | [![npm](https://img.shields.io/npm/v/@cookieyes/vanilla)](https://www.npmjs.com/package/@cookieyes/vanilla) |
| [`@cookieyes/scripts`](./sdk/scripts) | Ready-made, consent-gated third-party integrations (Segment, custom scripts, …) | [![npm](https://img.shields.io/npm/v/@cookieyes/scripts)](https://www.npmjs.com/package/@cookieyes/scripts) |
| [`@cookieyes/nextjs`](./sdk/nextjs) | Next.js App Router adapter | [![npm](https://img.shields.io/npm/v/@cookieyes/nextjs)](https://www.npmjs.com/package/@cookieyes/nextjs) |
| [`@cookieyes/nuxt`](./sdk/nuxt) | Nuxt 4 module over the Vue adapter, with server-rendered consent | [![npm](https://img.shields.io/npm/v/@cookieyes/nuxt)](https://www.npmjs.com/package/@cookieyes/nuxt) |
| [`@cookieyes/svelte`](./sdk/svelte) | Svelte 5 adapter: a provider, components and hooks | [![npm](https://img.shields.io/npm/v/@cookieyes/svelte)](https://www.npmjs.com/package/@cookieyes/svelte) |
| [`@cookieyes/sveltekit`](./sdk/sveltekit) | SvelteKit package over the Svelte adapter, with server-rendered consent | [![npm](https://img.shields.io/npm/v/@cookieyes/sveltekit)](https://www.npmjs.com/package/@cookieyes/sveltekit) |
| [`@cookieyes/astro`](./sdk/astro) | Astro 6 and 7 integration: the banner decided before first paint, server-rendered consent and `<ClientRouter />` support | [![npm](https://img.shields.io/npm/v/@cookieyes/astro)](https://www.npmjs.com/package/@cookieyes/astro) |
| [`@cookieyes/tanstackstart`](./sdk/tanstackstart) | TanStack Start package over the React adapter, with server-rendered consent | [![npm](https://img.shields.io/npm/v/@cookieyes/tanstackstart)](https://www.npmjs.com/package/@cookieyes/tanstackstart) |
| [`@cookieyes/translations`](./sdk/translations) | Curated, per-locale translation catalog | [![npm](https://img.shields.io/npm/v/@cookieyes/translations)](https://www.npmjs.com/package/@cookieyes/translations) |
| [`@cookieyes/backend`](./sdk/backend) | Self-hosted consent server: stores each consent record once, in your own database | [![npm](https://img.shields.io/npm/v/@cookieyes/backend)](https://www.npmjs.com/package/@cookieyes/backend) |
| [`@cookieyes/cli`](./sdk/cli) | Scaffolder — wire the SDK into an existing app | [![npm](https://img.shields.io/npm/v/@cookieyes/cli)](https://www.npmjs.com/package/@cookieyes/cli) |
| [`@cookieyes/test`](./sdk/test) | Headless test double (+ `/react`) — unit-test consent code with no browser | [![npm](https://img.shields.io/npm/v/@cookieyes/test)](https://www.npmjs.com/package/@cookieyes/test) |
| [`@cookieyes/devtools`](./sdk/devtools) | In-page debugging panel for React and Next.js, absent from production bundles | [![npm](https://img.shields.io/npm/v/@cookieyes/devtools)](https://www.npmjs.com/package/@cookieyes/devtools) |

## Architecture

```
@cookieyes/nextjs
    └── @cookieyes/react
            └── @cookieyes/core   (zero deps)
```

All business logic lives in `@cookieyes/core`. Framework adapters are thin wrappers — no logic, only wiring.

**Not sure which API reads consent status in your case?** See the
[decision tree](https://developers.cookieyes.com/docs/nextjs/getting-started/which-api) — there's one recommended
path per platform; everything else is a documented low-level option for a
specific edge case.

## Compatibility

<!-- PEER-MATRIX:START: generated by apps/web/scripts/generate-peer-matrix-reference.mjs from
     matrix/matrix-results.json. Do not hand-edit between these markers; run
     `pnpm generate:peer-matrix-readme` instead. -->
| Next.js | React | React DOM | Verified | Build + typecheck | SSR (HTML + cookie value) | Behaviour (jsdom) |
|---|---|---|---|---|---|---|
| 14.0.0 (declared floor) | 18.0.0 (declared floor) | 18.0.0 | 2026-12-04 | pass | pass | pass |
| 15.5.24 | 18.3.1 | 18.3.1 | 2026-12-04 | pass | pass | pass |
| 16.3.0 | 19.2.8 | 19.2.8 | 2026-12-04 | pass | pass | pass |

Verified by installing the exact versions above, building a real Next.js app, server-rendering it and asserting the banner's HTML (and a returning visitor's cookie value) is correct, then running behaviour assertions in `jsdom` via [`@cookieyes/test`](./sdk/test). Node 20, pnpm. See [rationale](https://github.com/cookieyes/cookieyes#compatibility) for why this stops short of a real browser.

| Vue | Verified | Build + typecheck | SSR (HTML + cookie value) | Behaviour (jsdom) |
|---|---|---|---|---|
| 3.5.0 (declared floor) | 2026-12-04 | pass | pass | pass |
| 3.5.45 | 2026-12-04 | pass | pass | pass |

Verified by installing the exact Vue versions above, building a real Vite app, rendering it on the server with `vue/server-renderer` and asserting the banner's HTML (and a returning visitor's cookie value) is correct, then running behaviour and hydration assertions in `jsdom`. Node 20, pnpm. See [rationale](https://github.com/cookieyes/cookieyes#compatibility) for why this stops short of a real browser.

| Nuxt | Vue | Verified | Build + typecheck | SSR (HTML + cookie value) | Behaviour (jsdom) |
|---|---|---|---|---|---|
| 4.0.0 (declared floor) | 3.5.47 | 2026-12-04 | pass | pass | pass |
| 4.7.1 | 3.5.47 | 2026-12-04 | pass | pass | pass |

Verified by installing the exact Nuxt versions above (Vue is the version Nuxt resolved), building a real Nuxt app with the module, starting its server and asserting over HTTP the banner's HTML for first-time, returning and California visitors (and the consent value the server read for the returning one), then running behaviour assertions in Nuxt's test environment in `jsdom`. Node 22, pnpm. See [rationale](https://github.com/cookieyes/cookieyes#compatibility) for why this stops short of a real browser.

| Svelte | Vite | Vite plugin | Verified | Build + typecheck | SSR (HTML + cookie value) | Behaviour (jsdom) |
|---|---|---|---|---|---|---|
| 5.20.0 (declared floor) | 7.3.8 | 6.2.4 | 2026-12-04 | pass | pass | pass |
| 5.57.3 | 8.3.7 | 7.3.1 | 2026-12-04 | pass | pass | pass |

Verified by installing the exact Svelte versions above, building a real Vite app, rendering it on the server with `svelte/server` and asserting the banner's HTML (and a returning visitor's cookie value) is correct, then running behaviour and hydration assertions in `jsdom`. Node 20, pnpm. See [rationale](https://github.com/cookieyes/cookieyes#compatibility) for why this stops short of a real browser.

| SvelteKit | Svelte | Vite | Vite plugin | Verified | Build + typecheck | SSR (HTTP + static build) | Behaviour (jsdom) |
|---|---|---|---|---|---|---|---|
| 2.62.0 (declared floor) | 5.20.0 | 7.3.8 | 6.2.4 | 2026-12-04 | pass | pass | pass |
| 2.70.4 | 5.57.3 | 8.3.7 | 7.3.1 | 2026-12-04 | pass | pass | pass |
| 3.2.0 | 5.57.3 | 8.3.7 | 7.3.1 | 2026-12-04 | pass | pass | pass |

Verified by installing the exact SvelteKit and Svelte versions above, building a real SvelteKit app with the package and its adapter-node server, starting it and asserting over HTTP the banner's HTML for first-time, returning and California visitors (the consent value the server read for the returning one, the order of the head tags and the stylesheet route), then building the same app once with adapter-static and checking its prerendered page and stylesheet file, and running behaviour assertions in `jsdom`. Node 20 for SvelteKit 2 and Node 22 for SvelteKit 3, pnpm. See [rationale](https://github.com/cookieyes/cookieyes#compatibility) for why this stops short of a real browser.

| Astro | Node adapter | Verified | Build + typecheck | SSR (HTTP + prerendered page) | Behaviour (jsdom) |
|---|---|---|---|---|---|
| 6.0.0 (declared floor) | 10.0.2 | 2026-12-04 | pass | pass | pass |
| 7.4.13 | 11.1.14 | 2026-12-04 | pass | pass | pass |

Verified by installing the exact Astro versions above, building a real Astro app with the integration and the Node adapter, starting its server and asserting over HTTP the banner's HTML for first-time, returning and California visitors (the consent value the server read for the returning one, the order of the head tags and the stylesheet route), checking the app's prerendered page on disk, and running behaviour assertions in `jsdom`. Node 22, pnpm. See [rationale](https://github.com/cookieyes/cookieyes#compatibility) for why this stops short of a real browser.

| TanStack Start | Router | React | Verified | Build + typecheck | SSR (HTTP + prerendered page) | Behaviour (jsdom) |
|---|---|---|---|---|---|---|
| 1.169.0 (declared floor) | 1.170.43 | 18.0.0 | 2026-12-14 | pass | pass | pass |
| 1.170.1 | 1.171.0 | 19.2.8 | 2026-12-14 | pass | pass | pass |

Verified by installing the exact TanStack Start, router and React versions above, building a real Start app with the package and DevTools, serving the production build and asserting over HTTP the banner's HTML for first-time, returning and California visitors (the consent value the server read for the returning one, the head tags and the stylesheet route), checking the app's prerendered page on disk, and running behaviour assertions in `jsdom`. Node 22, pnpm. See [rationale](https://github.com/cookieyes/cookieyes#compatibility) for why this stops short of a real browser.

**Not verified by this table:**
- Any Next.js/React version outside the rows above.
- Any Vue version outside the rows above.
- Any Nuxt version outside the rows above.
- Any Svelte version outside the rows above.
- Any SvelteKit or Svelte version outside the rows above.
- Any SvelteKit adapter other than adapter-node and adapter-static, and any host.
- Any Astro version outside the rows above.
- Any Astro adapter other than the Node adapter, and any host.
- Any TanStack Start, router or React version outside the rows above.
- Any Start deployment target other than the production build served by `vite preview`, and any host.
- npm/yarn as the install client.
- No real browser paint or hydration: SSR is asserted via server-rendered HTML/fetch only; client behaviour is asserted in jsdom, not a browser DOM (no Playwright).
- Node, package-manager and module-resolution dimensions are not yet varied within a framework: Next.js on Node 20, Vue on Node 20, Nuxt on Node 22, Svelte on Node 20, SvelteKit on Node 20 and 22, Astro on Node 22, TanStack Start on Node 22, all with pnpm and moduleResolution=bundler.
- Server rendering of the Vue rows is asserted on the Vite SSR build's render function, not a live server, so it does not prove a particular server framework forwards the Cookie header.
- Server rendering of the Svelte rows is asserted on the Vite SSR build's render function, not a live server, so it does not prove a particular server framework forwards the Cookie header.
<!-- PEER-MATRIX:END -->

## Quick start

You configure the SDK once with a single config object, then drop in the banner
and dialog components. Every package — core, React, and Next.js — accepts the
exact same `initCookieYes(config)` shape. Full options are documented in
[Configuration](https://developers.cookieyes.com/docs/nextjs/getting-started/configuration).

### React

```bash
npm install @cookieyes/react
```

```tsx
// components/consent-manager.tsx
"use client";

import {
  CookieBanner,
  CookiePreferences,
  RecallButton,
  initCookieYes,
} from "@cookieyes/react";

initCookieYes({
  mode: "cookie-only",    // "cookie-only" | "self-hosted"
  regulation: "GDPR",     // "GDPR" | "CCPA"
  colorScheme: "system",  // "light" | "dark" | "system"
});

export function CookieYesRoot() {
  return (
    <>
      <CookieBanner />
      <CookiePreferences />
      <RecallButton />
    </>
  );
}
```

Render `<CookieYesRoot />` once near the root of your app.

### Next.js App Router

```bash
npm install @cookieyes/nextjs
```

Create the same `"use client"` consent-manager component (import from
`@cookieyes/nextjs` instead), then mount it in your root layout:

```tsx
// app/layout.tsx
import { CookieYesRoot } from "@/components/consent-manager";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        <CookieYesRoot />
      </body>
    </html>
  );
}
```

### Scaffold into an existing project

The CLI detects your framework and package manager, installs the right adapter,
and generates the consent-manager component for you:

```bash
npx @cookieyes/cli init
```

## Repository layout

```
sdk/
  core/          @cookieyes/core         headless engine
  ui/            @cookieyes/ui           framework-free banner layer
  react/         @cookieyes/react        React components + hooks
  vue/           @cookieyes/vue          Vue 3 plugin + components + composables
  vanilla/       @cookieyes/vanilla      banner with no framework
  scripts/       @cookieyes/scripts      consent-gated third-party integrations
  nextjs/        @cookieyes/nextjs       Next.js App Router adapter
  nuxt/          @cookieyes/nuxt         Nuxt 4 module
  svelte/        @cookieyes/svelte       Svelte 5 provider + components + hooks
  sveltekit/     @cookieyes/sveltekit    SvelteKit handle, load and root component
  astro/         @cookieyes/astro        Astro integration, middleware and components
  tanstackstart/ @cookieyes/tanstackstart TanStack Start root loader, root component and server helpers
  translations/  @cookieyes/translations per-locale catalog
  backend/       @cookieyes/backend      self-hosted consent server
  cli/           @cookieyes/cli          scaffolder
  test/          @cookieyes/test         headless test double (+ /react, /conformance, /backend)
  devtools/      @cookieyes/devtools     in-page debugging panel
```

## Local development

**Prerequisites:** Node.js ≥ 20, [pnpm](https://pnpm.io) ≥ 10

```bash
git clone https://github.com/cookieyes/cookieyes.git
cd cookieyes
pnpm install
pnpm build       # build all packages (Turborepo)
pnpm test        # run the test suites (Vitest)
pnpm typecheck   # TypeScript across all packages
pnpm lint        # Biome lint + format check
pnpm dev         # watch mode for all packages
```

## Contributing

We welcome contributions! Please read [CONTRIBUTING.md](./CONTRIBUTING.md) and our
[Code of Conduct](./CODE_OF_CONDUCT.md) before opening a pull request. Releases are
automated with [Changesets](https://github.com/changesets/changesets) — run
`pnpm changeset` to describe your change.

## Security

To report a vulnerability, see [SECURITY.md](./SECURITY.md). Please do not open public issues for security reports.

## License

[Apache-2.0](./LICENSE) © CookieYes
