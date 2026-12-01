export type {
  CategoryDef,
  GoogleConsentSignal,
  ResolvedCategories,
} from "./categories.js";
export { DEFAULT_CATEGORIES, resolveCategories } from "./categories.js";
/** @internal — shared config normalizer consumed by framework adapters. */
export type { _NormalizedConfig } from "./config.js";
export { _normalizeConfig } from "./config.js";
export { generateConsentId, parseCookie, parseCookieHeader, serializeCookie } from "./cookie.js";
export {
  _resetBuiltInIntegrationsWarning,
  _resetOfflineModeWarning,
  _warnBuiltInIntegrationsDeprecated,
  _warnOfflineModeDeprecated,
} from "./deprecations.js";
/** @internal Embed helpers shared with the adapters' `GatedFrame` and `YouTubeEmbed`. */
export {
  categoryLabel as _categoryLabel,
  embedPlaceholderText as _embedPlaceholderText,
  warnUnknownEmbedCategory as _warnUnknownEmbedCategory,
} from "./embed-category.js";
export type { ConsentEmitter } from "./events.js";
export { createConsentEmitter } from "./events.js";
export {
  broadcastGoogleConsent,
  computeGoogleConsent,
} from "./google-consent-mode.js";
export type { GoogleMapsEmbedUrlOptions } from "./google-maps.js";
export { googleMapsEmbedUrl } from "./google-maps.js";
export {
  defaultTranslations,
  getTextDirection,
  mergeTranslations,
  pickLanguage,
  primaryOf,
  resolveTranslations,
} from "./i18n.js";
export type { IframeBlockerStore } from "./iframes.js";
export { blockIframes } from "./iframes.js";
export type {
  Cleanup,
  Integration,
  IntegrationDebugInfo,
  IntegrationHost,
  IntegrationRunner,
  IntegrationStatus,
  SetupCtx,
  SilenceControl,
} from "./integrations.js";
export {
  INTEGRATION_FORMAT_VERSION,
  runIntegrations,
  warnOverlappingVendors,
  warnUnknownCategories,
} from "./integrations.js";
/** @internal — on-demand integration loader consumed by framework adapters. */
export { _loadIntegrations } from "./integrations-lazy.js";
export type { LanguageController } from "./language.js";
export { createLanguageController } from "./language.js";
export { createConsentManager } from "./manager.js";
export type {
  BlockedRequestInfo,
  NetworkBlockerConfig,
  NetworkBlockerRule,
} from "./network-blocker.js";
export {
  installNetworkBlocker,
  registerNetworkBlocker,
  uninstallNetworkBlocker,
} from "./network-blocker.js";
/**
 * @internal — the seam through which core and its framework adapters install a
 * registered network blocker without importing the blocker itself. Importing
 * the blocker directly would put it back in every consumer's bundle; see
 * `network-blocker-slot.ts`.
 */
export {
  _clearNetworkBlockerInstaller,
  _hasNetworkBlockerInstaller,
  _installRegisteredNetworkBlocker,
  _uninstallRegisteredNetworkBlocker,
} from "./network-blocker-slot.js";
export type { HeaderSource } from "./region.js";
export { _logRegionDecision, readGpc, regionFromHeaders, resolveRegion } from "./region.js";
export {
  getOrCreateConsentRuntime,
  initCookieYes,
  resetConsentRuntime,
} from "./runtime.js";
/** @internal — test-only registry reset consumed by `@cookieyes/test`. */
export { _clearScriptRegistry } from "./scripts.js";
export type { ServerConsentOptions } from "./server-consent.js";
export { readServerConsent } from "./server-consent.js";
export type {
  AnyStopHandler,
  BuiltInIntegration,
  ReloadOnlyHandler,
  StopHandler,
} from "./stop-handlers.js";
export {
  _clearStopHandlers,
  registerStopHandler,
  resolveBuiltInIntegration,
} from "./stop-handlers.js";
export type {
  ActiveUI,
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
  I18nConfig,
  LanguageInfo,
  PartialTranslations,
  RegionConfig,
  RegionDecision,
  RegionDetector,
  RegionSource,
  Regulation,
  ReloadNoticeState,
  ScriptEntry,
  TextDirection,
  ThemeConfig,
  TranslationMap,
} from "./types.js";
export { CORE_VERSION } from "./version.js";
export type { YouTubeEmbedUrlOptions } from "./youtube.js";
export { youTubeEmbedUrl } from "./youtube.js";
