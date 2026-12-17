# Banner first-paint: what to protect and why

This documents the guarantees the consent banner is supposed to hold at first paint, why they matter,
and — importantly — **how they have been broken before**, so the next person changing this code knows
what to be careful with.

> **Internal. Not published.** The customer-facing version of the *facts* below — the guarantees, the
> measured figures with their conditions, and which selector to measure — lives at
> <https://developer.cookieyes.com/docs/rendering-and-selector-contract>.
>
> That page deliberately carries none of the regression history or the review tripwires from this
> file: those are for whoever changes this code next, and sanding them down for a customer audience
> would cost the thing that makes them useful. **If you change a guarantee or re-take a measurement
> here, update that page too** — it quotes the figures and states the version they were taken against.

## Why this file exists

The banner is the first thing a visitor sees, and it is the part of a page most often blamed for a
poor performance score. Two properties matter:

1. **It should be visible in the same frame as the rest of the page.** A banner that appears a
   fraction of a second later feels bolted on, and it means the page has visually "started" before
   the visitor was asked anything about tracking.
2. **It should not move anything.** A banner that pushes content around as it arrives costs real
   Cumulative Layout Shift, which search engines measure.

Both have been true, then quietly stopped being true, twice:

| Commit | What happened |
|---|---|
| `8a0a8b0` (Jun 2026) | Made the banner server-rendered so it paints with the page. Roughly halved the delay. |
| `8a9ea78` (Jul 2026) | Fixed a real CSP bug by moving the stylesheet to a static file — and, in doing so, dropped the `--cy-*` **theme token defaults**. Every `var(--cy-bg)` in the sheet then had no value, so the server-rendered banner painted **transparent and unstyled until hydration**. Undid much of `8a0a8b0`, and went unnoticed for weeks. |
| present from `8a0a8b0` | `Banner.Root` renders inline on the server, then moves into a `<body>` portal after an effect — which replaces the DOM node and re-ran the entry animation. Invisible on a fast machine; on a slow device it made an already-visible banner disappear and fade in again. |

Neither was caught by a test, for one reason: **jsdom cannot measure paint.** The unit tests could
confirm the markup existed. Nothing confirmed a visitor could actually *see* it.

## The invariants, and what guards each one

These run in the ordinary `pnpm test` job — no browser needed.

| Invariant | Guard |
|---|---|
| Every `var(--cy-*)` in the stylesheet has a declaration | `ui/src/__tests__/styles-parity.test.ts` — **this is the test that would have caught `8a9ea78`** |
| The `:root` defaults match `computeThemeVars` exactly | same file |
| The entry animation mutates opacity only — no `transform`, no layout properties | `ui/src/__tests__/banner-footprint.test.ts` |
| The entry animation is ≤ 0.2s | same file |
| A re-parented banner does not re-run the entry animation | same file (`data-cy-entered`) |
| The banner card is `position: fixed`, out of flow, footprint capped | same file |
| `critical.css` is byte-identical to the full sheet, ≤ 2 KB gzipped | `ui/src/__tests__/critical-css.test.ts` |
| Minifying the shipped CSS changes no declaration | `ui/src/__tests__/minify-css.test.ts` |
| The banner is present in server-rendered HTML | `react/src/__tests__/ssr-first-paint.test.tsx` |
| A returning visitor's HTML contains no banner | `react/src/__tests__/ssr-returning-visitor.test.tsx` |
| The consent decision is committed and broadcast before any side effect runs | `core/src/__tests__/persist-ordering.test.ts` |
| A throwing third-party tag cannot strand the banner or block mounting | same file |
| `readServerConsent` agrees with the client about the same cookie | `core/src/__tests__/server-consent.test.ts` |
| The Astro head script's verdict on a cookie equals `readServerConsent(...) !== null`, under the default, a custom and an invalid category list, for a table of edge cases and 5,000 generated cookies, in source and in the built script | `astro/src/__tests__/prepaint-parity.test.ts` |
| A static Astro build opens its head with the Consent Mode default, the head script, `critical.css` and the wait rule, holds the banner marked `data-cy-wait`, and admits every inline head tag by hash when the site turns on Astro's CSP | `astro/src/__tests__/fixture.test.ts` (skipped below Astro's Node floor) |
| The server-rendered banner carries no inline `style` attribute, so a strict `style-src` cannot strip its screen-reader styling | `react/src/__tests__/ssr-first-paint.test.tsx` |
| Svelte hydrates the server's banner into the same DOM for a first visit, a returning visitor, CCPA and GPC. Svelte repairs a mismatch silently, so the test compares the DOM right after `hydrate()` with the server's HTML instead of waiting for a warning, and a control case proves it sees a difference | `svelte/src/__tests__/hydration.test.ts` |

These checks run in a real browser, in the CI job `conformance` (`pnpm test:browser`):

| Invariant | Guard |
|---|---|
| Every adapter's banner has the same parts, focus, keyboard and announcement as React's | `@cookieyes/test/conformance`, run by `test/src/__tests__/conformance-react.browser.test.tsx`, `vanilla/src/__tests__/conformance.browser.test.ts`, `vue/src/__tests__/conformance.browser.test.ts` and `svelte/src/__tests__/conformance.browser.test.ts` |
| The vanilla first-paint snippet (`renderShell` plus `critical.css`) is styled, fixed and visible with no script running | `vanilla/src/__tests__/first-paint.browser.test.ts` |
| The Vue server-rendered banner plus `critical.css` is styled and visible with no script, and hydration keeps the same node | `vue/src/__tests__/first-paint.browser.test.ts` |
| The Svelte server-rendered banner plus `critical.css` is styled and visible with no script, and hydration keeps the same node | `svelte/src/__tests__/first-paint.browser.test.ts` |
| A Nuxt production build: the banner in a first visit's HTML and none in a returning visitor's, the CCPA banner from the geo headers, the head opening with the Consent Mode default and `critical.css`, no hydration mismatch for any of them (with a control page proving a mismatch is caught), and the stylesheet switched on | `nuxt/src/__tests__/ssr.browser.test.ts` |
| A SvelteKit production build: the banner in a first visit's HTML and none in a returning visitor's, the CCPA banner from the geo headers, the head opening with the Consent Mode default and `critical.css`, the nonce SvelteKit wrote copied onto the Consent Mode script, the critical CSS admitted by hash alone under a strict `style-src`, the banner markup after hydration equal to the server's (with a control page proving a difference is caught), a prerendered route that stays visitor-neutral, an `ssr = false` route that mounts live, and the stylesheet switched on | `sveltekit/src/__tests__/ssr.browser.test.ts` |
| An Astro build: a static page shows a first visit the banner and a returning visitor none with only the head script running, the runtime takes the shell over marked `data-cy-entered`, an on-request page holds the CCPA banner from the geo headers and no banner for a returning visitor, and under `<ClientRouter />` the banner, an open dialog and the head script's verdict survive navigation while gated content on the new page follows consent | `astro/src/__tests__/ssr.browser.test.ts`, `astro/src/__tests__/router.browser.test.ts` |
| A TanStack Start production build: the banner in a first visit's HTML and none in a returning visitor's, the CCPA banner from the Vercel headers and the fallback regulation's banner without a geo header, each of many concurrent requests holding only its own consent, response headers identical to the app without the package, the critical CSS inline with the deferred stylesheet linked and the router's nonce on the `<style>` and the Consent Mode script, the Consent Mode default ahead of a Google tag a route adds through `head()`, the banner in the first streamed chunk while a slow loader is pending, no hydration warning for any visitor (with a control page proving a mismatch is caught), and `ssr: false` and prerendered renders that stay visitor-neutral and still show a new visitor the banner with no request first | `tanstackstart/src/__tests__/ssr.browser.test.ts`, `tanstackstart/src/__tests__/first-paint.browser.test.ts`, `tanstackstart/src/__tests__/client.browser.test.ts` |

## Nuxt: head tags outside unhead

`@cookieyes/nuxt` writes the Consent Mode default, `critical.css` and the deferred stylesheet
`<link media="print" data-cy-full>` into the HTML from a Nitro `render:html` hook, not through
`useHead` or `app.head`. It first used `app.head`, and the banner stayed on the critical rules
only: unhead keeps the tags it manages in sync on the client, so it set the link back to
`media="print"` right after the runtime switched it on. Plain server markup is left alone, as
`<CookieYesStyles>` is in Next.js. The hook also runs for `ssr: false` shells and prerendered
pages, so every deployment gets the tags. The browser test checks the link ends up
`media="all"`.

The region the server read goes to the browser's consent runtime too (`_withRequestRegion`), not
only to `<CookieYesRoot />`'s provider. The runtime picks its regulation once, at start, and that
regulation decides what loads, what the cookie records and the Consent Mode update. Handing it only
the bare config once let it fall back to the strictest regulation: a visitor shown the GDPR banner
ran under CCPA, which recorded every category as granted before they chose. Next.js avoids it by
documenting the same `detect` for `initCookieYes` and the provider.

The module also never reads the request on a route with `swr`, `isr`, `cache` or `prerender`
route rules (`_isSharedRender`). Nuxt serves that HTML to every visitor, so one visitor's stored
decision or region would reach the next: someone who never chose could get no banner. Next.js
needs no such check, because reading cookies makes a route dynamic there.

## SvelteKit: head tags in `transformPageChunk`

`@cookieyes/sveltekit` writes the Consent Mode default, `critical.css` and the deferred stylesheet
`<link media="print" data-cy-full>` into the HTML from the `transformPageChunk` that
`cookieyesHandle` passes to `resolve()`, right after `<meta charset>`, not from `<svelte:head>`.
Svelte reconciles what it renders into the head, so it could set the link back to `media="print"`
after the runtime switched it on, the failure that made Nuxt leave unhead. Plain server markup is
left alone. The hook also runs for `ssr = false` shells and prerendered pages, so every deployment
gets the tags. `sequence()` merges `transformPageChunk` functions, so an app's own still runs.

The critical CSS `<style>` is admitted by hash only. SvelteKit puts a nonce in `script-src` but
none in `style-src`, so a nonce on our `<style>` would admit nothing. The handle adds no nonce
attribute to it and never rewrites a CSP header; the app adds `CRITICAL_CSS_HASH` to
`csp.directives['style-src']`, as a Nuxt app does for its `style-src`. The Consent Mode `<script>`
does take a nonce on request-time pages. SvelteKit builds the page from `app.html` before
`transformPageChunk` runs, so a `%sveltekit.nonce%` written by the handle would stay literal;
the handle reads the nonce SvelteKit already put on its own `<script>` tags and copies it. With no
nonce in the page there is no nonce attribute, so a policy sent as a header must admit that inline script itself, for example by its hash. SvelteKit
refuses to prerender with `csp.mode` set to `nonce`, so a prerendered page takes the hash path, and
the `<meta http-equiv>` CSP SvelteKit writes for it lands after our tags: the hash matters when the
host sends the policy as a header.

A prerendered page reads nothing from the request (`building` from `$app/environment`), so its HTML
is the same for every visitor, as a cached Nuxt route is. `<CookieYesRoot>` then renders the
strictest regulation on the server and while hydrating, and the configured region detector takes
over after mount. When the server did read the request, its region replaces the detector for both
the root's provider and the browser's runtime (`_withRequestRegion`), for the reason given under
Nuxt above.

## Astro: deciding a static page before first paint

`@cookieyes/astro` writes its head tags from a middleware ordered `pre`, which Astro also runs for
every prerendered page at build time, right after `<meta charset>`: the Consent Mode default, a
head script, `critical.css`, a wait rule in a `<style>` of its own, and the deferred stylesheet.
The wait rule is separate so `critical.css` stays byte-identical to the other adapters' and
`CRITICAL_CSS_HASH` keeps its value.

A prerendered page is shared by every visitor, so `<CookieYesRoot />` renders its banner shell
marked `data-cy-wait`, hidden by the wait rule. The head script reads `document.cookie` before
first paint and sets `data-cy-banner="show"` on `<html>` unless the cookie records a decision the
runtime will honour; only then is the shell visible. A returning visitor therefore never sees it,
and no request is made. The verdict does not depend on region, regulation or GPC: the stored
decision is valid when the taxonomy hash matches (or is absent under the built-in five categories)
and the visitor acted, which is `readServerConsent`'s rule. The script is core's own
`parseCookieHeader` bundled at package build time, with the expected hash filled in from the
site's categories at site build time, and `prepaint-parity.test.ts` holds it to
`readServerConsent`.

A mismatch is never a compliance failure: the script can only reveal a shell, and the runtime
adopts or removes the shell in the same task it starts. If the script says "decided" and the
runtime disagrees (for example `categories` set only in `src/cookieyes.client.ts`, which the
integration warns about), the banner is late, not missing. If it says "undecided" and the runtime
disagrees, the banner flashes and is removed. Gating is core's either way. If the head script is
blocked, a first visitor sees the banner when the runtime starts.

An on-request page reads the request instead, as Nuxt and SvelteKit do, and its region replaces the
detector for the browser's runtime (`_withRequestRegion`). Under `<ClientRouter />` the portal root
is carried by `transition:persist`, the dialogs and reload notice, which vanilla appends to
`<body>`, are moved into the incoming document on `astro:before-swap`, and the `data-cy-banner`
attribute is copied, because Astro replaces the `<html>` attributes.

## TanStack Start: the request state through the root loader

`@cookieyes/tanstackstart` reads the request once, in the root route's `loader: () =>
loadConsent(config)`. Its server half takes the headers from `getRequest()` and returns plain data
(whether the request was read, the saved consent, the region and the dev-only forced region), so
Start serialises it into the page and the first client render starts from what the server read.
`Sec-GPC` stays on the server. When the loader runs again in the browser, on a client navigation,
its client half returns an unread state without a request, and `<CookieYesRoot>` keeps the state it
was first rendered with (`useState`), so a navigation never replaces the server's read.

`<CookieYesRoot>` calls `initCookieYes(config)` once with the shared config only: on the server that
runtime is one object for every request and holds no visitor data. The request reaches the banner
through `CookieYesProvider` props (`initialConsent`, `forcedRegion`, and a region whose detector
returns the server's region), rendered per request. In the browser the runtime starts with
`_withRequestRegion(config, state)`, so the regulation the first client render resolves is the one
the server rendered, as under Nuxt and SvelteKit.

The head tags are React elements in the root route's `shellComponent`, not a stream transform:
`<CookieYesStyles />` after `<HeadContent />` renders `critical.css` inline and the deferred
`<link media="print" data-cy-full>`, and `<GoogleConsentMode />` before `<HeadContent />` renders
the Consent Mode default ahead of any tag a route adds through `head()`. React leaves the link's
`media` alone after hydration because the runtime switches it after mount and React does not
re-render the shell. Both take the nonce set through `createRouter({ ssr: { nonce } })` and mark
it `suppressHydrationWarning`, because browsers hide a nonce from the DOM once the page loads. The
critical CSS is a build-time constant with a fixed hash, so a strict `style-src` admits it by hash
when no nonce is set.

A render Start builds once for every visitor (`ssr: false`, SPA mode, prerendering) reads no
request: the server half returns an unread state when `router.isShell()` or
`router.options.isPrerendering` is set. `<CookieYesRoot>` then renders the strictest regulation on
the server and while hydrating, and the configured detector takes over after mount. A returning
visitor may see the banner briefly before hydration removes it, as on a static Next.js route; no
pre-paint script hides it, unlike Astro. The package never sets cache headers. The dev-only region
override is read behind Vite's compile-time `import.meta.env.DEV`, not `process.env.NODE_ENV`,
which a server build can keep as a runtime read, so a production build ignores the cookie.

## Without a server: `@cookieyes/vanilla`

A page with no server render cannot put the banner in its HTML for the right visitor, so vanilla
promises less, and says so:

- **With the first-paint snippet** (`renderShell(config)` at the start of `<body>`, `critical.css`
  inlined in `<head>`), the banner is styled and visible at first paint, out of flow, with no
  script. When `start` runs it replaces the shell in the same task, marked `data-cy-entered`, so
  it does not fade in a second time.
- **On a server**, `renderShell(config, { cookieHeader })` returns nothing for a visitor whose
  cookie records a decision, so a returning visitor's HTML has no banner, as with React.
- **On a static page**, a returning visitor sees the shell until `start` removes it. There is no
  way around that without reading the cookie before paint, which needs either a server or an
  inline script; the docs say so rather than hide it.
- **Without the snippet**, the banner appears when `start` runs, out of flow, so it still causes
  no layout shift.

What this does not measure: first contentful paint and the time to a visible banner on a throttled
device. Those need the kind of local harness described below.

## What these cannot tell you

The list above verifies that the **rules are right**. It cannot verify that **the visitor sees the
banner**, because jsdom has no paint, no layout shift, no compositor, and does not resolve CSS custom
properties. Specifically, none of it can measure:

- first contentful paint, or whether the banner was painted in that frame
- Cumulative Layout Shift
- click → visible-response latency
- the slow-device case where hydration lands after the entry animation has finished

Verifying those needs a real browser driving a genuinely server-rendered page. That verification was
done with a local Playwright harness — a fixture app that server-renders the banner, inlines
`critical.css`, and serves consent-gated stand-in tags — run under emulated mobile with CPU and
network throttling. **That harness is not in this repo.** It was kept local deliberately; a previous
browser suite was removed in `547be40`, and re-adding one is a team decision rather than a drive-by.

Measurements taken with it, for reference (Chromium, emulated Pixel 5, CPU ×4, ~1.6 Mbps / 150 ms RTT,
cold cache):

| | Before | After |
|---|---|---|
| Banner background with JavaScript disabled | `rgba(0, 0, 0, 0)` | `rgb(255, 255, 255)` |
| Banner present and laid out at FCP | no | yes (FCP ~232 ms) |
| CLS attributable to the banner | — | 0 |
| Click → visible response | — | 10–13 ms, with 0 of 6 gated tags loaded |
| Opacity drop when the node is re-parented, normal speed | 0.067 | 0.000 |
| Opacity drop when the node is re-parented, CPU ×20 | 0.731–1.000 | 0.000 |

## If you change this code

Assume you can break first paint without any test failing. The cheap checks to run by hand:

1. Server-render a page with the banner, **disable JavaScript**, and reload. The banner must be
   fully styled — white background, correct font. If it is transparent, the theme tokens have been
   lost again.
2. Throttle CPU to 20× in DevTools and reload. The banner must not visibly disappear and fade back in.
3. Accept, then reload. The banner must be absent from View Source, not flash and vanish.

And treat these as tripwires in review:

- adding a `--cy-*` token to `ui/src/styles/tokens.ts` without adding it to the stylesheet's `:root` block
  (or vice versa) — the parity test catches this, so do not "fix" that test by loosening it
- adding a rule the banner needs to paint without adding it to `critical.css`
  (`pnpm --filter @cookieyes/ui build:critical-css` regenerates it)
- reintroducing a `transform` in the entry animation, or lengthening it
- adding anything to `persist()` **before** `notify()` in `core/src/manager.ts`
- making a client effect responsible for something the server render needs
