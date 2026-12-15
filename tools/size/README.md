# Bundle size: how we measure it

Every size figure this project publishes — in CI, in a changeset, on the docs
site — comes from `measure.mjs`. There is deliberately no second way to produce
one, because two methods that disagree are worse than one method that is merely
imperfect. That is not hypothetical: the figure on the landing page and the
figure on the benchmark's leaderboard were produced by different unwritten
methods, and neither matched the SDK as it stands today.

```
node tools/size/measure.mjs            # measure, print, write size-report.json
node tools/size/measure.mjs --check    # also enforce budgets.json (CI runs this)
node tools/size/breakdown.mjs          # per-module map of where the weight is
```

`measure.mjs` needs `pnpm build --filter './sdk/*'` to have run first: it packs
the SDK from `dist/`, and packing a stale `dist/` would measure the wrong code.
It fails loudly rather than measuring nothing.

## What the number means

**The delta in compressed client JavaScript between an empty Next.js app and
the same app with one CookieYes entry point mounted.**

Four fixture apps live in `fixtures/`. They are byte-identical apart from the
one component that mounts the SDK:

| fixture | key | what it mounts |
|---|---|---|
| `baseline` | `baseline` | nothing — the control |
| `with-core` | `core` | `getOrCreateConsentRuntime()`, no UI |
| `with-react-banner` | `banner` | `<CookieBanner />` alone |
| `with-react` | `interface` | `<CookieBanner />` + `<CookiePreferences />` + `<RecallButton />` |
| `with-vanilla` | `vanilla` | `@cookieyes/vanilla`'s `start()`: banner and recall button, dialogs on first open |
| `baseline-vue` | `baseline-vue` | nothing: the control for the Vue fixture |
| `with-vue` | `vue` | `@cookieyes/vue`'s plugin, `<CookieBanner />`, `<CookiePreferences />` and `<RecallButton />` (the README's three-file setup) |
| `baseline-svelte` | `baseline-svelte` | nothing: the control for the Svelte fixture |
| `with-svelte` | `svelte` | `@cookieyes/svelte`'s `<CookieYesProvider>`, `<CookieBanner />`, `<CookiePreferences />` and `<RecallButton />` (the README's quick start) |
| `baseline-nuxt` | `baseline-nuxt` | nothing: the control for the Nuxt fixture |
| `with-nuxt` | `nuxt` | `@cookieyes/nuxt` in `modules` and `<CookieYesRoot />` in `app/app.vue` |
| `baseline-sveltekit` | `baseline-sveltekit` | nothing: the control for the SvelteKit fixture |
| `with-sveltekit` | `sveltekit` | `@cookieyes/sveltekit`'s handle, `loadConsent`, `<CookieYesRoot>` in the root layout and the styles route (the README's quick start) |
| `baseline-astro` | `baseline-astro` | nothing: the control for the Astro fixture |
| `with-astro` | `astro` | `@cookieyes/astro`'s `cookieyes()` in `astro.config.mjs` and `<CookieYesRoot />` in the layout (a static build, no router) |
| `baseline-tanstackstart` | `baseline-tanstackstart` | nothing: the control for the TanStack Start fixture |
| `with-tanstackstart` | `tanstackstart` | `@cookieyes/tanstackstart`'s `loadConsent` in the root route's loader, `<CookieYesStyles />` in the head, `<CookieYesRoot>` around the outlet and the styles route (the README's quick start) |

`baseline`, `with-core` and `with-react` mirror consentbench's own `baseline`,
`with-cookieyes-core` and `with-cookieyes-react` apps, so our figures are
directly comparable to the published leaderboard. `with-react-banner` has no
counterpart there; it exists because the landing page quotes a figure for "the
whole banner", which is a narrower claim than the full interface fixture
measures.

### The Vue fixtures have their own control

`with-vue` is not measured against `baseline`. An empty Next.js app carries React, so a delta over
it would put React's runtime into a Vue figure, or take Vue's out of it. `baseline-vue` is an empty
Vite + Vue app, and `vue` is its delta over that control. Unlike React, Vue's runtime is
tree-shaken, so the control holds only what an empty app uses: the runtime features the adapter
adds (`Teleport`, watchers, `useId`) count in `vue`, while React's whole runtime sits in the
Next.js control. The two figures are therefore not directly comparable. A `DEFAULT_APPS`
entry names its control with `control`; an entry whose `control` is `null` is a control and has no
delta of its own.

A fixture with a `vite.config.ts` is built with `vite build` into `dist/` instead of `next build`.
Its **initial** set is every `<script type="module">` and `<link rel="modulepreload">` in
`dist/index.html`; its **total** adds every other script in `dist/assets`. A Vite fixture is one
page, so there is no other route to exclude from `total`. Vite, `@vitejs/plugin-vue` and Vue are
pinned exactly in both fixtures, and `measure.mjs` fails if two copies of Vue resolve, as it does
for React.

### The Svelte fixtures

`with-svelte` is measured against `baseline-svelte`, an empty Vite + Svelte app, for the same
reason as Vue. Both are plain Vite apps with `@sveltejs/vite-plugin-svelte`, so they use the Vite
path above. Svelte's runtime is tree-shaken too: the control holds only what an empty app uses,
and the runtime the adapter's components need counts in `svelte`. `@cookieyes/svelte` ships
`.svelte` source, so the fixture's own build compiles it, and the figure includes that compiled
output. Vite, the plugin and Svelte are pinned exactly in both fixtures, and `measure.mjs` fails
if two copies of Svelte resolve. The package's tarball is packed by `measure.mjs` itself when the
peer-dependency matrix has not packed it. The report's fingerprint covers `.svelte` sources, the
package's `svelte.config.js` and its two build scripts, since they decide what reaches `dist`.

### The Nuxt fixtures

`with-nuxt` is measured against `baseline-nuxt`, an empty Nuxt app, for the same reason. A fixture
with a `nuxt.config.ts` is built with `nuxi build`. Nuxt renders pages on request, so the build
leaves no HTML to read: `measure.mjs` starts the built server, saves the HTML it renders for `/` as
`.output/index.html` and stops it. Prerendering `/` would also produce a page, but it changes the
client bundle (payload extraction adds about 2 KB to Nuxt's entry), and fixtures carry no build
tuning. **initial** is every `<script type="module">` and `<link rel="modulepreload">` in that
page; **total** adds every other script in `.output/public/_nuxt`. Nuxt marks the entry's dynamic
imports `<link rel="prefetch">`, which the browser fetches when idle, so those count in `total`
only. Nuxt's error pages are such imports, present on both sides of the subtraction. Nuxt and Vue
are pinned exactly in both fixtures.

`@cookieyes/nuxt`'s tarball is packed by `measure.mjs` itself: the peer-dependency matrix's
`pack-tarballs.mjs` packs what its example apps install, and none of them is a Nuxt app.

### The SvelteKit fixtures

`with-sveltekit` is measured against `baseline-sveltekit`, an empty SvelteKit app, for the same
reason. A fixture with a `svelte.config.js` is a SvelteKit app and is built with `vite build` and
`@sveltejs/adapter-node` into `.output`; it also has a `vite.config.ts`, so `measure.mjs` checks
for the Svelte config first. SvelteKit renders pages on request, so the build leaves no HTML to
read: `measure.mjs` starts the built server, saves the HTML it renders for `/` as
`.output/index.html` and stops it. SvelteKit sends a server-rendered page's preloads in a `Link`
header rather than in the HTML, so the saved page has them added as `<link rel="modulepreload">`
tags. **initial** is those preloads (the entry, the nodes `/` renders and the chunks they share);
**total** adds every other script in `.output/client/_app`, such as the error page's node, which
is present on both sides of the subtraction. Svelte, SvelteKit, the adapter, Vite and the plugin
are pinned exactly in both fixtures, and `measure.mjs` fails if two copies of Svelte resolve. The
package's tarball comes from the peer-dependency matrix's `pack-tarballs.mjs`. The report's
fingerprint covers `.svelte` sources, the package's `svelte.config.js` and its three build
scripts. The server code (the handle, the load function and the styles route) never reaches the
client, and the stylesheet is not a script, so neither is in the figure.

### The Astro fixtures

`with-astro` is measured against `baseline-astro`, an empty Astro site, for the same reason. A
fixture with an `astro.config.mjs` is built with `astro build` as a static site, and
`measure.mjs` reads the built `dist/index.html`. An empty Astro site loads no script, so the
control has an empty `initial` and `total`, which is a valid control and not a failed build.
**initial** is the module scripts the page references plus the code the integration writes inline
into every HTML response: the head script that decides first paint and the two styles. They are
not files, so each is compressed on its own like a chunk, and they are counted on both sides of
the subtraction. The critical styles are CSS, so the Astro figure carries about 1.8 KB of
stylesheet that the other fixtures do not count. **total** adds every other script in
`dist/_astro`, which are the preferences and opt-out dialogs and the theme runtime, loaded on first
use. Astro is pinned exactly in both fixtures. The package's tarball comes from the
peer-dependency matrix's `pack-tarballs.mjs`. The report's fingerprint covers `.astro` sources and
the package's copy script. The server code (the middleware and the styles route) never reaches the
client, and the full stylesheet, which the page loads without blocking, is not a script, so
neither is in the figure.

### The TanStack Start fixtures

`with-tanstackstart` is measured against `baseline-tanstackstart`, an empty TanStack Start app,
for the same reason. A fixture whose `vite.config.ts` loads `@tanstack/react-start` is a TanStack
Start app; `measure.mjs` checks for it before treating a `vite.config.ts` as a plain Vite app. It
is built with `vite build` into `dist`. Start's build emits a fetch handler
(`dist/server/server.js`), not a server that listens, so `measure.mjs` calls it once for `/` in a
child process and saves the HTML as `dist/index.html`. **initial** is the scripts that page
references (the entry and the route chunks it preloads with `<link rel="modulepreload">`) plus
the code written inline into it: Start's dehydrated router state on both sides, and on the
adapter side the critical CSS and the server-read state in the loader data. As for Astro, each
inline block is compressed on its own and counted on both sides, so the figure carries about
1.8 KB of critical stylesheet that the Next.js-based fixtures do not count. **total** adds every
other script in `dist/client/assets`. The control already holds React and the router, so the
figure is comparable with `interface`. React, the router, Start, the React plugin and Vite are
pinned exactly in both fixtures. The package's tarball comes from the peer-dependency matrix's
`pack-tarballs.mjs`. The report's fingerprint covers the package's sources, its Rollup config and
its stylesheet script. The server code (the server side of the loader, the server helpers and
the styles route) never reaches the client, and the full stylesheet is not a script, so neither
is in the figure.

### `with-nextjs-devtools` (AD-5 / A2)

Byte-identical to `with-nextjs` except its root layout additionally mounts
`<CookieYesDevtools />` from `@cookieyes/devtools`, installed from a packed tarball like every
other fixture. Its `budgets.json` entry is the `nextjs` entry's own ceiling plus a small
(≤100 B gzip) allowance for the stub module wrapper — package.json's conditional exports (AD-1)
resolve a production `next build` to `@cookieyes/devtools`'s stub entry, which renders `null` and
touches nothing. `measure.mjs` also greps every emitted chunk of this fixture for marker strings
that exist only in the real panel (`cyd-*` classes, tab labels, the `__COOKIEYES_DEVTOOLS_REAL__`
sentinel) and fails `--check` if any is found — the real proof that the real panel never reaches a
production bundle, independent of the byte-ceiling check. The fixture also imports
`@cookieyes/devtools/styles.css` as the docs say to, and the check scans the emitted stylesheets
too: that export resolves to an empty stub in production the same way, and before it did, the
whole panel stylesheet reached production while the JS check stayed green.

### An opt-in fixture

`with-react-all` mounts every preset at once. It is **not** in the default app
list, because the default list is what CI budgets, and it exists only to price
the opt-out dialog and the reload notice — which no other fixture mounts, so
their cost would otherwise be invisible. Measure it explicitly:

```
node tools/size/measure.mjs \
  --apps "baseline=baseline,banner=with-react-banner,interface=with-react,all=with-react-all"
```

### Competitor comparisons are run ad hoc, not committed

Competitor fixtures are **not** kept in the repo: a competitor's package in our
dependency surface ties our build to a third party's availability and licensing,
and such a fixture generally needs their public API key checked in. Neither
belongs here for a number we take occasionally.

Be careful what such a number means. Several consent SDKs ship an npm package
that is only a *loader* — it injects a script tag and downloads the real SDK
from their CDN at runtime — so a bundle-delta measurement sees the loader and
nothing else, while ours puts everything in the build output and fetches
nothing. Compared that way the loader always wins, and the comparison is only
honest if it says so.

To re-run one, copy `with-react` to a scratch directory outside the repo, swap
the dependency and the mounted component, and point `--fixtures` at it. Nothing
in the harness needs to change.

The fixed cost of the framework cancels in the subtraction. That is the whole
reason the figure is a delta and not an absolute, and it is also why incidental
routes are harmless — they are present identically on both sides.

### Two numbers, and why both

- **initial** — the scripts the prerendered HTML for `/` actually references
  (`<script src>` plus React's module preloads, which the browser fetches just
  as eagerly). This is what a first-time visitor downloads before anything is
  interactive. **It is the headline figure.**
- **total** — `initial` plus every emitted chunk that no prerendered page
  references, i.e. the ones only reachable through a runtime `import()`.

`total` exists so that code-splitting cannot flatter the headline by moving
bytes rather than removing them. A genuine deletion shows up as both falling. A
split shows up as `initial` falling while `total` stays flat — which is a real
improvement to first paint, but it is not a smaller package, and the two should
never be reported as if they were the same thing.

Chunks belonging solely to another route are excluded from `total`. That
exclusion is load-bearing, not tidiness: Next always generates `/_not-found`,
and in the control app its chunk happens to be shared with `/` while in an
SDK-mounted app it is not. Counting it showed a phantom 3.66 KB of "dynamic"
code in `@cookieyes/core`, which ships no dynamic import at all.

### Compression

**gzip level 9 is the headline basis.** That is what consentbench publishes and
what every competitor figure we quote is stated on, so it is the only basis on
which a comparison is honest.

Brotli quality 11 is reported alongside it, because brotli is what a CDN
actually serves — it is the number a reader gets if they check in devtools, and
it runs about 12–15% below gzip on this code.

Per-file compressed sizes are summed; the concatenation is never compressed as
one blob. Chunks arrive as separate HTTP responses, so a shared dictionary
across files is not something the browser ever gets, and compressing them
together would quietly under-report.

Neither figure is "transfer size", which reads ~0 on localhost. That is exactly
why the published numbers had to be measured by hand in the first place, and why
they then drifted.

### Installed the way a customer installs it

The fixtures install the SDK from **packed tarballs**, via
`matrix/scripts/pack-tarballs.mjs` — the same helper the peer-dependency matrix
uses, for the same reason.

This is not a detail. The first version of this harness resolved the SDK through
the pnpm workspace (`workspace:*`) and measured the interface layer **1.18 KB
smaller** than a real install of the identical published artifact: byte-identical
`dist/index.js`, same Next, same React, different answer. A workspace link
satisfies `@cookieyes/react`'s React peer dependency from
`sdk/react/node_modules`, which holds its own devDependency copy of React, so
the bundler saw a module graph no consumer will ever have. `measure.mjs` now
asserts that only one copy of React resolved, and fails if not.

The fixtures are therefore **outside** the pnpm workspace. Do not add them to
`pnpm-workspace.yaml`.

### Held constant

- Next **16.3.0**, React **19.2.8**, pinned exactly in every fixture.
- `next.config.ts` is empty in every fixture. No build tuning a real consumer
  would not have.
- `NEXT_TELEMETRY_DISABLED=1`, `NODE_ENV=production`.

The measurement is deterministic: repeated runs on one machine produce
byte-identical figures. Across machines, expect the *delta* to be stable even
where the control's absolute size is not.

**A version bump alone moves the figure by a few bytes.** The fixtures install
from packed tarballs, so the resolved path contains the version
(`.pnpm/@cookieyes+react@file+…+cookieyes-react-0.6.1.tgz`), and Turbopack folds
module paths into its module identifiers. Publishing 0.6.0 → 0.6.1 with no code
change at all moved the interface layer by 4 bytes and the Next.js adapter by
−2, while core — whose version did not change — moved by 0. It is 0.03% and it
is not a code change, but it is why the budgets carry headroom rather than
sitting on the measured value, and why a diff of ±a few bytes after a release
needs no investigation.

This is also why the docs site's staleness check compares a **fingerprint of the
SDK's bundle inputs** (`sdk-fingerprint.mjs`) and not package versions. A
version comparison is wrong in both directions: it fails the changesets release
PR, which bumps versions and touches no code, and it passes an ordinary pull
request that changes code without touching a version. The first of those blocked
a release before it was fixed.

### What is not in the JS delta

The stylesheet. `@cookieyes/react/styles.css` and `critical.css` are measured
and reported separately, because a real consumer does ship them and leaving
them unmeasured is a gap someone eventually fills with a guess. They are not
added into the JS figure, and a JS figure must never be quoted as though it
included them. The Nuxt module inlines `critical.css` in the HTML and serves
`styles.css` from a route; neither is a script, so neither is in its figure.

## `breakdown.mjs` — where the weight is

`measure.mjs` answers "how big is it". `breakdown.mjs` answers "what is it made
of", per module, so work goes at the biggest things rather than the most obvious
ones.

- **own** — bytes Rollup rendered for that module, **before minification**.
  Exact, and they sum to the unminified bundle total, so the column is
  auditable: the report prints the residual, and if it does not add up the
  breakdown is wrong. Pre-minification because that is the last point at which
  per-module boundaries still exist — terser rewrites across them — so read
  `own` as a proportional map, not a shipped byte count.
- **pullIn** — the compressed size of a bundle whose only entry is that module:
  what it costs *including everything it drags in*. This is the number that
  matters when deciding whether a subsystem can be made optional. A 300-byte
  module that reaches half the engine saves you 300 bytes, not half the engine.

There is deliberately no per-module gzip column. Gzip is not additive — a
module's compressed contribution depends on what surrounds it — so such a column
could only be an apportionment, which is a guess wearing a decimal point.

**The saving from an actual change is never taken from `breakdown.mjs`.** It
comes from `measure.mjs`, which builds real apps. The breakdown says where to
look; only the app measurement says what a change was worth. Splitting a module
that a bundler was already eliminating is the standard way to produce a change
that looks right and does nothing. Two measured examples from this repo: a
dynamic `import()` whose module is also barrel-exported gets flattened back
into the main chunk and emits no second chunk at all, and splitting a component
a bundler already drops when unmounted saves nothing.

## Budgets

`budgets.json` holds ceilings enforced by `--check`, plus the targets we are
aiming at and the history that justifies having budgets at all.

Budgets are **ceilings, not targets**, set just above the current measured value
so unnoticed creep fails a build. Core and the interface have separate budgets
so growth in one is not hidden by the other. `--check` also prints the change
against the previous published release, so slow creep is visible as a trend
rather than only as a threshold breach.

Raising a budget is a deliberate decision that belongs in the same change as the
growth, with a reason. It is not a fix for a red build.

`targets` are recorded but **not enforced**. A target that fails every build is
noise, not a signal.

## On a pull request

The `Bundle size` workflow (`.github/workflows/size.yml`) measures the pull
request and compares it with the base branch's committed `size-report.json`:

```
node tools/size/measure.mjs --check --base <base report> --comment <path> [--override <reason>]
```

The base report is the base branch's measurement. It does not need rebuilding,
because `pnpm build:web` fails on a report whose fingerprint no longer matches
the tree. When the fingerprints match, the pull request builds the same SDK as
the base branch, and the bundle changes are reported as 0 rather than as the
few bytes a different machine measures.

`size-comment.yml` posts the comment and edits the same one on every later
push. It is a separate workflow so that pull requests from forks get a
comment too: it reads the artifact as data and never runs the pull request's
code.

### What the comment reports

- **initial** and **total** for every entry point, and the change against the
  base. Only initial counts toward the per-change limits, so moving code behind
  a lazy `import()` is not reported as a saving. Total is still held by
  `budgets`.
- **Packages**: the packed and unpacked size of the core, react and nextjs
  tarballs, and **install**, the package plus the `@cookieyes/*` packages it
  depends on. That is what `npm install @cookieyes/react` downloads; React and
  Next are peers the consumer already has. `pnpm pack` does not compress
  byte-for-byte reproducibly, so a tarball whose unpacked size is unchanged is
  reported as unchanged.
- **No size change** when every figure matches the base. A figure the base
  report lacks shows as n/a, which is not the same as unchanged.

### Per-change limits

`perChange` in `budgets.json`: core's initial bundle may grow at most 1.5 KB
(gzip) in one pull request, the full React layer (`interface`) 4 KB, and each
tarball 10%. Going over fails the check and blocks the merge.

A deliberate increase is accepted when a maintainer adds the `size-override`
label and the description has a line `Size override: <reason>`. The reason is
quoted in the comment. The label without a reason still fails. The override
waives the per-change limits only: an absolute budget is raised in
`budgets.json`, with its reason, as above.

## Updating the published figures

`size-report.json` is the committed artifact and the single source for any size
claim. When a release changes it:

1. Re-run `node tools/size/measure.mjs` and commit the report.
2. Move `previous` in `budgets.json` to the newly published version's numbers.
3. Anything that quotes a figure reads it from the report — nothing is typed by
   hand in a second place.

You do **not** have to do this to unblock a release. The changesets release PR
changes only versions and CHANGELOGs, which the fingerprint ignores, so it
passes on its own. Refreshing the report keeps `previous` meaningful; it is not
a gate.
