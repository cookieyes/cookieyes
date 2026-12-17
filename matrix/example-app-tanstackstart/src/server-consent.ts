import { getServerConsent } from "@cookieyes/tanstackstart/server";
import { createServerFn } from "@tanstack/react-start";

/** The visitor's saved decision as the page's own server code reads it, or null. */
export const readConsent = createServerFn().handler(
  async () => (await getServerConsent({ regulation: "GDPR" })) ?? null,
);
