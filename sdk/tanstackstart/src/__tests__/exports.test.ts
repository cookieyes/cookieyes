/// <reference types="node" />
import { readFileSync } from "node:fs";
import { join } from "node:path";
import * as react from "@cookieyes/react";
import { describe, expect, it, vi } from "vitest";
import * as tanstackstart from "../index.js";

/**
 * Pins the public surface of the main entry. Adding or removing a name is an API change: update
 * this list, the docs and the changeset together.
 */
const OWN = [
  "CookieYesRoot",
  "CookieYesStyles",
  "loadConsent",
  "GoogleConsentMode",
  "CRITICAL_CSS",
  "CRITICAL_CSS_HASH",
  "DEFAULT_STYLES_HREF",
] as const;

/** The @cookieyes/react runtime values re-exported by name, as @cookieyes/nextjs does. */
const FROM_REACT = [
  "_tryGetCookieYes",
  "Banner",
  "blockIframes",
  "CookieBanner",
  "CookieOptOut",
  "CookiePreferences",
  "CY_PART",
  "CY_STATE",
  "createCookieYes",
  "DEFAULT_CATEGORIES",
  "defaultTranslations",
  "GatedFrame",
  "GatedScript",
  "GoogleMapsEmbed",
  "getCookieYes",
  "getOrCreateConsentRuntime",
  "getTextDirection",
  "googleMapsEmbedUrl",
  "initCookieYes",
  "mergeTranslations",
  "OptOut",
  "Preferences",
  "RecallButton",
  "ReloadNotice",
  "readGpc",
  "readServerConsent",
  "regionFromHeaders",
  "registerNetworkBlocker",
  "registerStopHandler",
  "resetConsentRuntime",
  "resetCookieYes",
  "resolveBuiltInIntegration",
  "resolveCategories",
  "resolveRegion",
  "resolveTranslations",
  "useBannerVisibility",
  "useCategories",
  "useConsent",
  "useConsentActions",
  "useConsentCategory",
  "useConsentRuntime",
  "useLanguage",
  "useOnConsentChange",
  "useOptOutOpen",
  "usePreferencesOpen",
  "useRegion",
  "useRegulation",
  "useReloadNotice",
  "useTranslations",
  "YouTubeEmbed",
  "youTubeEmbedUrl",
] as const;

describe("@cookieyes/tanstackstart public exports", () => {
  it.each([...OWN, ...FROM_REACT])("exports %s", (name) => {
    expect(tanstackstart).toHaveProperty(name);
    expect(Reflect.get(tanstackstart, name)).toBeDefined();
  });

  it("exports exactly the documented names and nothing else", () => {
    expect(Object.keys(tanstackstart).sort()).toEqual([...OWN, ...FROM_REACT].sort());
  });

  it("re-exports the same objects @cookieyes/react does, so there is one runtime", () => {
    for (const name of FROM_REACT) {
      expect(Reflect.get(tanstackstart, name)).toBe(Reflect.get(react, name));
    }
  });

  it("accounts for every @cookieyes/react export: re-exported or the provider the root wraps", () => {
    const covered = new Set<string>([...FROM_REACT, "CookieYesProvider"]);
    expect(Object.keys(react).filter((name) => !covered.has(name))).toEqual([]);
  });

  it("does not export the provider, the root wraps it", () => {
    expect(tanstackstart).not.toHaveProperty("CookieYesProvider");
  });

  it("defaults the stylesheet path to the one the other adapters use", () => {
    expect(tanstackstart.DEFAULT_STYLES_HREF).toBe("/cookieyes/styles.css");
  });
});

describe("@cookieyes/tanstackstart/server public exports", () => {
  it("exports only the server-only readers", async () => {
    vi.doMock("@tanstack/react-start/server-only", () => ({}));
    vi.doMock("@tanstack/react-start/server", () => ({
      getRequest: () => new Request("http://x/"),
    }));
    const server = await import("../server.js");
    expect(Object.keys(server).sort()).toEqual(["getServerConsent", "getServerRegion"]);
  });

  it("marks the whole entry server-only, so a browser import fails Start's build", () => {
    const source = readFileSync(join(process.cwd(), "src", "server.ts"), "utf8");
    expect(source).toMatch(/^import "@tanstack\/react-start\/server-only";$/m);
  });
});
