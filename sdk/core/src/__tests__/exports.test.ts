import { describe, expect, it } from "vitest";
import * as core from "../index.js";

/** Guards the public surface of the engine that every adapter imports from. */
describe("@cookieyes/core public exports", () => {
  const EXPECTED = [
    "getOrCreateConsentRuntime",
    "initCookieYes",
    "resetConsentRuntime",
    "createConsentManager",
    "generateConsentId",
    "parseCookie",
    "parseCookieHeader",
    "serializeCookie",
    "readServerConsent",
    "defaultTranslations",
    "resolveTranslations",
    "installNetworkBlocker",
    "uninstallNetworkBlocker",
    "blockIframes",
    "resolveCategories",
    "DEFAULT_CATEGORIES",
    "broadcastGoogleConsent",
    "computeGoogleConsent",
    "_clearScriptRegistry",
    "CORE_VERSION",
    "youTubeEmbedUrl",
    "googleMapsEmbedUrl",
  ] as const;

  it.each(EXPECTED)("exports %s", (name) => {
    expect(core[name as keyof typeof core]).toBeDefined();
  });
});
