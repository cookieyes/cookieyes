import { getServerConsent } from "@cookieyes/tanstackstart/server";
import { createMiddleware, createStart } from "@tanstack/react-start";

// A strict policy with no 'unsafe-inline': every inline tag needs the per-request nonce, which
// reaches the router (and so our tags) through the request context. The one third-party host is
// the gating route's, which the browser tests intercept.
const THIRD_PARTY = "https://third-party.example";

const csp = createMiddleware().server(async ({ next }) => {
  const nonce = crypto.randomUUID().replaceAll("-", "");
  const result = await next({ context: { nonce } });
  const headers = new Headers(result.response.headers);
  headers.set(
    "content-security-policy",
    `default-src 'self'; script-src 'self' 'nonce-${nonce}' ${THIRD_PARTY}; ` +
      `style-src 'self' 'nonce-${nonce}'; frame-src ${THIRD_PARTY}`,
  );
  const { body, status, statusText } = result.response;
  return { ...result, response: new Response(body, { status, statusText, headers }) };
});

// Reads the decision in request middleware and reports it in a response header for the tests.
const consentHeader = createMiddleware().server(async ({ next }) => {
  const consent = await getServerConsent({ regulation: "GDPR" });
  const result = await next();
  const headers = new Headers(result.response.headers);
  headers.set("x-fixture-consent", consent ? String(consent.hasActed) : "none");
  const { body, status, statusText } = result.response;
  return { ...result, response: new Response(body, { status, statusText, headers }) };
});

export const startInstance = createStart(() => ({ requestMiddleware: [csp, consentHeader] }));
