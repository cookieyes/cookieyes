import { useRouter } from "@tanstack/react-router";

/**
 * The CSP nonce the app set through Start's router (`createRouter({ ssr: { nonce } })`), the same
 * one `HeadContent` and `Scripts` put on Start's own tags. `undefined` outside a router or when no
 * nonce is set.
 *
 * @internal
 */
export function useRouterNonce(): string | undefined {
  return useRouter({ warn: false })?.options.ssr?.nonce;
}
