import { useRouterNonce } from "./router-nonce.js";

/*
 * Build-time constants. Each string below is a sentinel that the `injectCss` plugin in
 * `rollup.config.mjs` replaces with the real value from `@cookieyes/react`'s built output. The
 * inlined bytes must be exactly the bytes a consumer's CSP hash was computed over. Tests that run
 * against source see the sentinels; the dist-level test checks the real values.
 */

/** The banner's paint-critical rules: `@cookieyes/react/critical.css`, verbatim. */
export const CRITICAL_CSS = "__CY_CRITICAL_CSS__";

/**
 * CSP source expression for {@link CRITICAL_CSS}, such as `'sha256-...'`, ready to append to
 * `style-src`. Stable for a given SDK version.
 */
export const CRITICAL_CSS_HASH = "__CY_CRITICAL_CSS_HASH__";

/** The full stylesheet: `@cookieyes/react/styles.css`, verbatim. Served by `styles-route`. */
export const STYLES_CSS = "__CY_STYLES_CSS__";

/** Short content hash of {@link STYLES_CSS}, used as a cache-busting query on its URL. */
export const STYLES_CSS_VERSION = "__CY_STYLES_CSS_VERSION__";

/** The path {@link CookieYesStyles} points at unless told otherwise. */
export const DEFAULT_STYLES_HREF = "/cookieyes/styles.css";

/**
 * Marks the deferred full-stylesheet `<link>` so the client runtime can find it and switch its
 * `media` from `print` to `all` once the SDK has mounted.
 */
export const DEFERRED_STYLESHEET_ATTR = "data-cy-full";

/** Props for {@link CookieYesStyles}. */
export interface CookieYesStylesProps {
  /**
   * Where the full stylesheet is served from: the path of the server route that re-exports
   * `styles-route`. Defaults to `/cookieyes/styles.css`.
   */
  href?: string;
  /**
   * A CSP nonce for the inline `<style>`. Defaults to the nonce set through Start's router
   * (`createRouter({ ssr: { nonce } })`). Without one, admit the style by
   * {@link CRITICAL_CSS_HASH}.
   */
  nonce?: string;
}

/**
 * Puts the banner's CSS in the first response, so the banner paints in the same frame as the page
 * instead of after a second round trip. Render it once in the root route's document shell, next to
 * `<HeadContent />`. The app imports no CSS.
 *
 * ```tsx
 * // src/routes/__root.tsx
 * <head>
 *   <HeadContent />
 *   <CookieYesStyles />
 * </head>
 * ```
 *
 * ```ts
 * // src/routes/cookieyes/styles[.]css.ts
 * import { createFileRoute } from "@tanstack/react-router";
 * import { GET } from "@cookieyes/tanstackstart/styles-route";
 *
 * export const Route = createFileRoute("/cookieyes/styles.css")({
 *   server: { handlers: { GET: ({ request }) => GET(request) } },
 * });
 * ```
 *
 * It renders an inline `<style>` holding `critical.css`, static so a strict `style-src` admits it
 * with one hash (`style-src 'self' ${CRITICAL_CSS_HASH}`) or with the router's nonce, and a
 * `<link>` to the full stylesheet with `media="print"`, fetched without blocking render. The SDK's
 * client runtime flips it to `media="all"` once mounted, so there is no inline script.
 */
export function CookieYesStyles({ href = DEFAULT_STYLES_HREF, nonce }: CookieYesStylesProps = {}) {
  const routerNonce = useRouterNonce();
  const versioned = `${href}${href.includes("?") ? "&" : "?"}v=${STYLES_CSS_VERSION}`;
  const deferred = { [DEFERRED_STYLESHEET_ATTR]: "" };
  return (
    <>
      <style
        nonce={nonce ?? routerNonce}
        // Browsers hide a nonce from the DOM once the page loads, so the attribute reads empty when
        // React hydrates. Without this, dev React reports a mismatch on every page with a nonce.
        suppressHydrationWarning
        // biome-ignore lint/security/noDangerouslySetInnerHtml: a static, hash-pinned inline stylesheet; see the JSDoc.
        dangerouslySetInnerHTML={{ __html: CRITICAL_CSS }}
      />
      <link rel="stylesheet" href={versioned} media="print" {...deferred} />
    </>
  );
}
