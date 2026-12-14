/**
 * The reader's chosen main-button action on docs pages: which of Copy, View or an AI
 * assistant the split button runs. Only the action's id is remembered, in localStorage, so
 * no cookie is set and nothing identifying is stored.
 *
 * This file imports nothing at runtime: the unit tests load it straight from source, where
 * extensionless sibling imports do not resolve.
 */

/** localStorage key holding the chosen action's id. */
export const DEFAULT_ACTION_KEY = "cy-doc-action";

/** What the main button does until a choice is made, and when the choice is not offered here. */
export const FALLBACK_ACTION = "copy";

type ActionStorage = Pick<Storage, "getItem" | "setItem"> | null;

/** The page's storage, or null where the browser blocks even looking at it. */
export function browserStorage(): ActionStorage {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/**
 * The remembered action when this page offers it, otherwise copy. A stored id can be stale
 * (an assistant switched off, or one that is hidden for this framework), so it is checked
 * against what this page lists. Never throws: blocked storage means "no choice yet".
 */
export function readDefaultAction(storage: ActionStorage, allowedIds: readonly string[]): string {
  try {
    const stored: unknown = storage?.getItem(DEFAULT_ACTION_KEY);
    if (typeof stored === "string" && allowedIds.includes(stored)) return stored;
  } catch {}
  return FALLBACK_ACTION;
}

/** Remembers the choice. A blocked store is ignored: the page's state carries it for the visit. */
export function writeDefaultAction(storage: ActionStorage, id: string): void {
  try {
    storage?.setItem(DEFAULT_ACTION_KEY, id);
  } catch {}
}

/**
 * The inline script for <head>. It copies the remembered id onto <html> before the body is
 * parsed so the stylesheet can show the right main-button label from the first paint,
 * instead of "Copy as Markdown" flashing and then changing. The id is only used as an
 * attribute value that CSS matches against, and the pattern keeps anything else out of it.
 * Whether this page offers the id is decided later, in React.
 */
export const DEFAULT_ACTION_SCRIPT = `(function () {
  try {
    var id = localStorage.getItem(${JSON.stringify(DEFAULT_ACTION_KEY)});
    if (id && /^[a-z0-9_-]{1,32}$/.test(id)) document.documentElement.setAttribute("data-cy-doc-action", id);
  } catch (e) {}
})();`;
