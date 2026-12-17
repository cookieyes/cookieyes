import type { CookieYesConfig } from "@cookieyes/core";
import {
  _tryGetCookieYes,
  CookieBanner,
  CookieOptOut,
  CookiePreferences,
  CookieYesProvider,
  initCookieYes,
  RecallButton,
} from "@cookieyes/react";
import { type ReactNode, useMemo, useState, useSyncExternalStore } from "react";
import {
  _canBeCcpa,
  _emptyRequestState,
  _withRequestRegion,
  type CookieYesRequestState,
} from "./request-state.js";

/** Props of {@link CookieYesRoot}. */
export type CookieYesRootProps = {
  /**
   * The same config `loadConsent` was given, imported from one shared module. It is read once,
   * when the consent runtime starts: a later change to this prop, even across a remount, does not
   * restart the runtime.
   */
  config: CookieYesConfig;
  /** `consent` from the root loader's `loadConsent`. Without it the page renders for a visitor nobody read. */
  state?: CookieYesRequestState | undefined;
  /** The page content, rendered inside the provider after the consent UI, so hooks work in it. */
  children?: ReactNode | undefined;
  /** Replaces the stock banner, preferences dialog, opt-out dialog and recall button. */
  ui?: ReactNode | undefined;
};

const noSubscribe = () => () => {};
let warned = false;

function warnOnce(message: string): void {
  if (warned || typeof console === "undefined") return;
  warned = true;
  console.error(`[cookieyes] ${message}`);
}

/**
 * The consent root for a TanStack Start app, rendered in the root route around the page. It
 * starts the browser's consent runtime once, under the region the server read, and renders the
 * consent UI from the request state per request, so a returning visitor's HTML never holds the
 * banner and the first client render matches the server's.
 *
 * @example
 * <CookieYesRoot config={config} state={Route.useLoaderData().consent}>{children}</CookieYesRoot>
 */
export function CookieYesRoot({ config, state, children, ui }: CookieYesRootProps) {
  if (!config) {
    // Logged, not thrown: a setup mistake must never take a production page down.
    warnOnce(
      "<CookieYesRoot> needs a `config` prop: the same object loadConsent() takes, imported from one shared module. The consent banner is not rendered.",
    );
    return <>{children}</>;
  }
  if (!state) {
    warnOnce(
      "<CookieYesRoot> needs a `state` prop: pass `Route.useLoaderData().consent` from a root route whose loader is `() => loadConsent(config)`. The page renders as for a new visitor.",
    );
  }
  return (
    <ConsentRoot config={config} state={state} ui={ui}>
      {children}
    </ConsentRoot>
  );
}

function ConsentRoot({
  config,
  state,
  children,
  ui,
}: CookieYesRootProps & { config: CookieYesConfig }) {
  // The state is latched at first render: the root loader runs again in the browser on a client
  // navigation, where it cannot read the request, and that must not undo the server's read.
  const [request] = useState(() => state ?? _emptyRequestState());
  // The server's runtime is a process-wide singleton shared by every request, so it only ever
  // takes the shared config; only the browser's runtime takes this visitor's region, and the
  // visitor's decision reaches the banner through the provider below. Started once: a re-render
  // or a second request must not replace a running runtime and its listeners.
  if (!_tryGetCookieYes()) {
    initCookieYes(typeof window === "undefined" ? config : _withRequestRegion(config, request));
  }

  // False on the server and while hydrating, true once mounted or in a client-only render.
  const live = useSyncExternalStore(
    noSubscribe,
    () => true,
    () => false,
  );
  // When the server read the request, its geo headers are the only source of the region on both
  // sides, so the first client render resolves the regulation the server rendered. A render with
  // no visitor behind it (prerendered or an SPA shell) uses the strictest regulation on the server
  // and while hydrating, and the configured detector takes over once mounted.
  const configured = config.region;
  const region = useMemo(() => {
    if (!configured) return undefined;
    if (request.read) return { ...configured, detect: () => request.region };
    return live ? configured : { ...configured, detect: () => undefined };
  }, [configured, request, live]);
  const regulation = config.regulation ?? config.overrides?.regulation;

  return (
    <CookieYesProvider
      {...(region ? { region } : {})}
      {...(regulation ? { regulation } : {})}
      initialConsent={request.initialConsent}
      forcedRegion={request.forcedRegion}
    >
      {ui ?? (
        <>
          <CookieBanner />
          <CookiePreferences />
          {_canBeCcpa(config) && <CookieOptOut />}
          <RecallButton />
        </>
      )}
      {children}
    </CookieYesProvider>
  );
}

/** @internal Lets a test see the misuse message again. */
export function _resetWarning(): void {
  warned = false;
}
