/**
 * Usage events for the page actions menu, sent to GA4 only.
 *
 * Events go out only with the reader's analytics consent and only when `gtag` exists; with
 * either missing the event is dropped, never queued, so nothing is sent after a later accept.
 * Params are an allow-list of short strings (ids and a path), so prompt text, typed input
 * and query strings cannot leak in however a caller builds its params.
 *
 * This file imports nothing at runtime: the unit tests load it straight from source, where
 * extensionless sibling imports do not resolve.
 */

type DocsEventName = "docs_markdown_action" | "docs_default_action_set";

const ALLOWED_PARAMS: Record<DocsEventName, readonly string[]> = {
  docs_markdown_action: ["action", "page_path", "framework"],
  docs_default_action_set: ["action"],
};

export type DocsEventParams = Record<string, unknown>;

export interface TrackOptions {
  /** True only when the analytics category is accepted on the site's own banner. */
  granted: boolean;
  /** `window.gtag`, read by the caller at call time. */
  gtag: unknown;
}

function isEventName(name: string): name is DocsEventName {
  return Object.hasOwn(ALLOWED_PARAMS, name);
}

/** The path alone: a query or fragment can carry anything a reader or a link put there. */
function pathOnly(value: string): string {
  const cut = value.search(/[?#]/);
  return cut === -1 ? value : value.slice(0, cut);
}

export function trackDocsEvent(
  name: string,
  params: DocsEventParams,
  { granted, gtag }: TrackOptions,
): void {
  if (granted !== true || typeof gtag !== "function") return;
  if (!isEventName(name)) return;

  const clean: Record<string, string> = {};
  for (const key of ALLOWED_PARAMS[name]) {
    const value = params[key];
    if (typeof value !== "string") continue;
    clean[key] = key === "page_path" ? pathOnly(value) : value;
  }

  try {
    gtag("event", name, clean);
  } catch {
    // Analytics must never break copying or navigation.
  }
}
