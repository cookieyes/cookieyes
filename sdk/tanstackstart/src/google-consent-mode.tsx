import { type ConsentModeOptions, googleConsentModeSnippet } from "@cookieyes/scripts";
import { useRouterNonce } from "./router-nonce.js";

/** Props for {@link GoogleConsentMode}: the Consent Mode options plus an optional CSP nonce. */
export interface GoogleConsentModeProps extends ConsentModeOptions {
  /**
   * A CSP nonce for the inline script. Defaults to the nonce set through Start's router
   * (`createRouter({ ssr: { nonce } })`), so most apps pass nothing.
   */
  nonce?: string;
}

/**
 * Renders the Google Consent Mode deny-by-default as an inline `<script>`. Place it in the root
 * route's document shell, inside `<head>` and before `<HeadContent />`, so it runs before any
 * Google tag and before the SDK boots. A returning visitor's saved choice, which the SDK
 * broadcasts as a Consent Mode `update`, then lands on top of a clean default.
 *
 * ```tsx
 * // src/routes/__root.tsx
 * <head>
 *   <GoogleConsentMode />
 *   <HeadContent />
 * </head>
 * ```
 *
 * A script added through a route's `head()` is not gated by the SDK. Load Google tags on the
 * client with a preset from `@cookieyes/scripts` instead.
 */
export function GoogleConsentMode({ nonce, ...options }: GoogleConsentModeProps = {}) {
  const routerNonce = useRouterNonce();
  return (
    <script
      nonce={nonce ?? routerNonce}
      // Browsers hide a nonce from the DOM once the page loads, so the attribute reads empty when
      // React hydrates. Without this, dev React reports a mismatch on every page with a nonce.
      suppressHydrationWarning
      // biome-ignore lint/security/noDangerouslySetInnerHtml: an inline Consent Mode default is the standard, documented Google pattern.
      dangerouslySetInnerHTML={{ __html: googleConsentModeSnippet(options) }}
    />
  );
}
