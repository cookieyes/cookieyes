"use client";

// Re-export core types for convenience
export type {
  ActiveUI,
  AnyStopHandler,
  BuiltInIntegration,
  CategoryDef,
  CategoryText,
  ColorScheme,
  ConsentAction,
  ConsentBackend,
  ConsentCategory,
  ConsentChangePayload,
  ConsentConfig,
  ConsentEventListener,
  ConsentEventOptions,
  ConsentEventPayload,
  ConsentEventType,
  ConsentManager,
  ConsentPayload,
  ConsentRuntime,
  ConsentRuntimeMode,
  ConsentRuntimeOptions,
  ConsentSnapshot,
  ConsentSource,
  ConsentStore,
  ConsentStoreState,
  CookieYesConfig,
  CookieYesOfflineConfig,
  CookieYesSelfHostedConfig,
  GoogleConsentSignal,
  GoogleMapsEmbedUrlOptions,
  HeaderSource,
  I18nConfig,
  PartialTranslations,
  RegionConfig,
  RegionDecision,
  RegionDetector,
  RegionSource,
  Regulation,
  ReloadNoticeState,
  ReloadOnlyHandler,
  ResolvedCategories,
  ScriptEntry,
  ServerConsentOptions,
  StopHandler,
  TextDirection,
  ThemeConfig,
  TranslationMap,
  YouTubeEmbedUrlOptions,
} from "@cookieyes/core";
export {
  DEFAULT_CATEGORIES,
  defaultTranslations,
  getOrCreateConsentRuntime,
  getTextDirection,
  googleMapsEmbedUrl,
  mergeTranslations,
  readGpc,
  readServerConsent,
  regionFromHeaders,
  registerStopHandler,
  resetConsentRuntime,
  resolveBuiltInIntegration,
  resolveCategories,
  resolveRegion,
  resolveTranslations,
  youTubeEmbedUrl,
} from "@cookieyes/core";
/**
 * Re-exported from `@cookieyes/core/network-blocker` so the `networkBlocker`
 * config key — which lives on *this* package's config type — is reachable from
 * this package. A consumer who installed only `@cookieyes/react` cannot import
 * `@cookieyes/core/network-blocker` directly: under pnpm's strict layout
 * `@cookieyes/core` is not in their `node_modules` root, so the import does not
 * resolve.
 *
 * This does not undo the split. The blocker is still its own entry in core, so
 * it reaches a consumer's bundle only if this export is actually used; leave it
 * alone and the bundler drops the re-export along with the chunk behind it.
 * `installNetworkBlocker`/`uninstallNetworkBlocker` are deliberately not
 * re-exported — the config key is still the only declarative path here.
 */
/**
 * Re-exported from `@cookieyes/core/iframes` for the same reason, so a React app
 * can block embeds in HTML it does not render itself (CMS or Markdown content):
 * `blockIframes(cy.manager, cy)` with `cy` from `getCookieYes()`. Unused, it is
 * dropped from the bundle like the network blocker.
 */
export { blockIframes, type IframeBlockerStore } from "@cookieyes/core/iframes";
export { registerNetworkBlocker } from "@cookieyes/core/network-blocker";
// Styling contract — part/state hooks for targeting components in CSS
export { CY_PART, CY_STATE, type CyPart, type CyState } from "@cookieyes/ui";
// Provider — supplies the per-request regulation so SSR banners are correct
export {
  CookieYesProvider,
  type CookieYesProviderProps,
} from "./context/CookieYesProvider.js";
export { GatedFrame, type GatedFrameProps } from "./controls/GatedFrame.js";
export { GatedScript, type GatedScriptProps } from "./controls/GatedScript.js";
// Controls — standalone helpers
export { GoogleMapsEmbed, type GoogleMapsEmbedProps } from "./controls/GoogleMapsEmbed.js";
export { RecallButton, type RecallButtonProps } from "./controls/RecallButton.js";
export { YouTubeEmbed, type YouTubeEmbedProps } from "./controls/YouTubeEmbed.js";
// Hooks
export {
  type ConsentActions,
  type UseLanguageResult,
  type UseReloadNoticeResult,
  useBannerVisibility,
  useCategories,
  useConsent,
  useConsentActions,
  useConsentCategory,
  useConsentRuntime,
  useLanguage,
  useOnConsentChange,
  useOptOutOpen,
  usePreferencesOpen,
  useRegion,
  useRegulation,
  useReloadNotice,
  useTranslations,
} from "./hooks/index.js";
// Styled presets — drop-in defaults built from the primitives
export { type BannerPart, CookieBanner, type CookieBannerProps } from "./presets/CookieBanner.js";
export { CookieOptOut, type CookieOptOutProps, type OptOutPart } from "./presets/CookieOptOut.js";
export {
  CookiePreferences,
  type CookiePreferencesProps,
  type DialogPart,
} from "./presets/CookiePreferences.js";
export { ReloadNotice } from "./presets/ReloadNotice.js";
// Headless primitives — composable slot namespaces
export { Banner } from "./primitives/Banner.js";
export { OptOut } from "./primitives/OptOut.js";
export { Preferences } from "./primitives/Preferences.js";
export type {
  Builder,
  ColorSchemePref,
  CookieYesRuntime,
  CookieYesSnapshot,
  LanguageInfo,
  RuntimeMode,
} from "./runtime.js";
// Runtime — canonical initCookieYes + deprecated builder + module-level registry
/**
 * @internal — null on the server (or when no runtime is mounted yet). Added to
 * the public barrel so `@cookieyes/devtools` can consume it like any other
 * `@cookieyes/react` symbol, through the published entry point rather than a
 * relative cross-package import. Not a supported public API for general use.
 */
export {
  _tryGetCookieYes,
  createCookieYes,
  getCookieYes,
  initCookieYes,
  resetCookieYes,
} from "./runtime.js";
