"use client";

import { useConsentCategory } from "@cookieyes/nextjs";
import Link from "next/link";
import {
  type KeyboardEvent as ReactKeyboardEvent,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { type Assistant, assistantsFor, buildAssistantUrl } from "@/lib/ai-assistants";
import { trackDocsEvent } from "@/lib/docs-analytics";
import type { Framework } from "@/lib/framework-docs";
import { writeToClipboard } from "./clipboard";

/** Every focusable row, assistant links included, for arrow-key navigation and first focus. */
const MENU_ITEM = '[role="menuitem"]';

type CopyState = "idle" | "loading" | "copied" | "error";

const COPY_FAILED_MESSAGE = "Couldn't copy. Use View as Markdown instead.";
/** A failure stays up longer than the "Copied" confirmation so it can be read and acted on. */
const COPIED_RESET_MS = 2000;
const ERROR_RESET_MS = 5000;

/**
 * The page-level split button and its dropdown menu.
 *
 * This is a bespoke component, not a wrapper around Fumadocs' own `MarkdownCopyButton`:
 * that hook drives one `checked` boolean for one caller, but here ONE shared copy state
 * drives TWO elements at once, the main button's label/icon and the menu's copy row, so
 * they change and revert together. Two wrapped buttons would mean two fetches, two
 * clipboard writes and two timers that could visibly desync.
 *
 * The "Agent setup" row links to the `ai-agents` page; the changelog passes no
 * `agentSetupHref`, so it leaves the row out.
 */
export function PmSplit({
  markdownUrl,
  agentSetupHref,
  title,
  framework,
  frameworkLabel,
  hasMarkdown,
  isLiveSite,
}: {
  markdownUrl: string;
  agentSetupHref?: string | undefined;
  title: string;
  framework: Framework | null;
  frameworkLabel: string;
  /** False for a page without Markdown: the AI assistants group is then left out. */
  hasMarkdown: boolean;
  /** False on a preview or local build, where assistant links open the live page instead. */
  isLiveSite: boolean;
}) {
  const assistants = hasMarkdown ? assistantsFor(framework) : [];
  const assistantHref = (assistant: Assistant) =>
    buildAssistantUrl(assistant, { mdUrl: markdownUrl, title, frameworkLabel });

  const [open, setOpen] = useState(false);
  const [copyState, setCopyState] = useState<CopyState>("idle");

  const rootRef = useRef<HTMLDivElement>(null);
  const caretRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const cachedMarkdown = useRef<string | null>(null);
  const copyTimeoutRef = useRef<number | null>(null);
  const mountedRef = useRef(true);

  const analyticsGranted = useConsentCategory("analytics");
  // The page's own address, taken from the props rather than window.location so it never
  // carries a query string or fragment.
  const pagePath = markdownUrl.replace(/\.md$/, "");
  const track = useCallback(
    (actionId: string) => {
      trackDocsEvent(
        "docs_markdown_action",
        { action: actionId, page_path: pagePath, ...(framework ? { framework } : {}) },
        { granted: analyticsGranted, gtag: (window as { gtag?: unknown }).gtag },
      );
    },
    [analyticsGranted, pagePath, framework],
  );

  const menuId = useId();
  const groupId = useId();

  const fetchMarkdown = useCallback(async () => {
    if (cachedMarkdown.current !== null) return cachedMarkdown.current;
    const response = await fetch(markdownUrl);
    if (!response.ok) throw new Error(`Failed to load markdown: ${response.status}`);
    const text = await response.text();
    cachedMarkdown.current = text;
    return text;
  }, [markdownUrl]);

  // Drives BOTH .cy-doc-pm-main and .cy-doc-pm-row-copy from one state, so they
  // change and revert together.
  const handleCopy = useCallback(async () => {
    track("copy");
    if (copyTimeoutRef.current !== null) window.clearTimeout(copyTimeoutRef.current);
    setCopyState("loading");
    let delay = COPIED_RESET_MS;
    try {
      const text = await fetchMarkdown();
      await writeToClipboard(text);
      if (mountedRef.current) setCopyState("copied");
    } catch {
      if (mountedRef.current) setCopyState("error");
      delay = ERROR_RESET_MS;
    } finally {
      // The copy can finish after unmount or after a newer copy started its own timer.
      if (mountedRef.current) {
        if (copyTimeoutRef.current !== null) window.clearTimeout(copyTimeoutRef.current);
        copyTimeoutRef.current = window.setTimeout(() => setCopyState("idle"), delay);
      }
    }
  }, [fetchMarkdown, track]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (copyTimeoutRef.current !== null) window.clearTimeout(copyTimeoutRef.current);
    };
  }, []);

  const closeMenu = useCallback(() => setOpen(false), []);

  // Click-outside-to-close, scoped to this instance, so it needs no timing guard.
  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (rootRef.current?.contains(event.target as Node)) return;
      setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  // Escape closes the menu and returns focus to the caret so keyboard users keep their place.
  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        caretRef.current?.focus();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  // Move focus to the first row when the menu opens (WAI-ARIA menu-button pattern).
  useEffect(() => {
    if (!open) return;
    menuRef.current?.querySelector<HTMLElement>(MENU_ITEM)?.focus();
  }, [open]);

  const handleCaretKeyDown = useCallback((event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
    }
  }, []);

  const handleMenuKeyDown = useCallback((event: ReactKeyboardEvent<HTMLDivElement>) => {
    // Links only activate on Enter natively; a menu item is expected to take Space as well.
    if (event.key === " " && event.target instanceof HTMLAnchorElement) {
      event.preventDefault();
      event.target.click();
      return;
    }
    const items = Array.from(menuRef.current?.querySelectorAll<HTMLElement>(MENU_ITEM) ?? []);
    if (items.length === 0) return;
    const index = items.indexOf(document.activeElement as HTMLElement);
    if (event.key === "ArrowDown") {
      event.preventDefault();
      items[(index + 1) % items.length]?.focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      items[(index - 1 + items.length) % items.length]?.focus();
    } else if (event.key === "Home") {
      event.preventDefault();
      items[0]?.focus();
    } else if (event.key === "End") {
      event.preventDefault();
      items[items.length - 1]?.focus();
    } else if (event.key === "Tab") {
      // No preventDefault: focus moves on naturally while the menu closes behind it.
      setOpen(false);
    }
  }, []);

  const copied = copyState === "copied";
  const failed = copyState === "error";
  // One persistent live region whose text changes is announced reliably; a pair of
  // elements toggled by visibility is not.
  const announcement = copied ? "Copied" : failed ? COPY_FAILED_MESSAGE : "";

  return (
    <div className="cy-doc-pm-split" data-open={open || undefined} ref={rootRef}>
      <button
        type="button"
        className="cy-doc-pm-main"
        data-copied={copied || undefined}
        onClick={handleCopy}
      >
        <span className="cy-doc-pm-main-stack">
          <span className="cy-doc-pm-main-state" data-active={!copied}>
            <CopyIcon />
            <span>Copy as Markdown</span>
          </span>
          <span className="cy-doc-pm-main-state" data-active={copied}>
            <CheckIcon />
            <span>Copied</span>
          </span>
        </span>
      </button>

      <span className="cy-doc-pm-sr" role="status" aria-live="polite" aria-atomic="true">
        {announcement}
      </span>
      {/* While the menu is open it covers this spot, so the copy row shows the failure instead. */}
      {failed && !open && (
        <div className="cy-doc-pm-error" aria-hidden="true">
          {COPY_FAILED_MESSAGE}
        </div>
      )}

      <button
        type="button"
        ref={caretRef}
        className="cy-doc-pm-caret"
        aria-label="More page actions"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((value) => !value)}
        onKeyDown={handleCaretKeyDown}
      >
        <ChevronIcon />
      </button>

      <div
        id={menuId}
        ref={menuRef}
        role="menu"
        aria-label="Page actions"
        className="cy-doc-pm-menu"
        data-open={open || undefined}
        onKeyDown={handleMenuKeyDown}
      >
        <button
          type="button"
          role="menuitem"
          className="cy-doc-pm-row cy-doc-pm-row-copy"
          data-copied={copied || undefined}
          onClick={handleCopy}
        >
          <span className="cy-doc-pm-tile">
            <CopyLgIcon />
          </span>
          <span className="cy-doc-pm-tx">
            <span className="cy-doc-pm-t">
              {copied ? "Copied to clipboard" : failed ? COPY_FAILED_MESSAGE : "Copy as Markdown"}
            </span>
            <span className="cy-doc-pm-d">Copy this page for LLM context</span>
          </span>
        </button>

        <a
          role="menuitem"
          className="cy-doc-pm-row"
          href={markdownUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => {
            track("view");
            closeMenu();
          }}
        >
          <span className="cy-doc-pm-tile">
            <EyeIcon />
          </span>
          <span className="cy-doc-pm-tx">
            <span className="cy-doc-pm-t">
              View as Markdown
              <ExternalIcon />
            </span>
            <span className="cy-doc-pm-d">View this page as plain text</span>
          </span>
        </a>

        {assistants.length > 0 && (
          <>
            <hr className="cy-doc-pm-divider" />
            <div role="group" aria-labelledby={groupId} className="cy-doc-pm-group">
              <div id={groupId} className="cy-doc-pm-group-h">
                AI assistants
              </div>
              {!isLiveSite && <div className="cy-doc-pm-group-note">Opens the live page.</div>}
              {assistants.map((assistant) => (
                <a
                  key={assistant.id}
                  role="menuitem"
                  className="cy-doc-pm-row"
                  href={assistantHref(assistant)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    track(assistant.id);
                    closeMenu();
                  }}
                >
                  <span className="cy-doc-pm-tile">
                    <AssistantMark assistant={assistant} size={20} />
                  </span>
                  <span className="cy-doc-pm-tx">
                    <span className="cy-doc-pm-t">
                      {assistant.label}
                      <ExternalIcon />
                      <span className="cy-doc-pm-sr">(opens in a new tab)</span>
                    </span>
                    <span className="cy-doc-pm-d">{assistant.description}</span>
                  </span>
                </a>
              ))}
            </div>
          </>
        )}

        {agentSetupHref && (
          <>
            <hr className="cy-doc-pm-divider" />
            <Link role="menuitem" className="cy-doc-pm-row" href={agentSetupHref}>
              <span className="cy-doc-pm-tile">
                <GearIcon />
              </span>
              <span className="cy-doc-pm-tx">
                <span className="cy-doc-pm-t">
                  Agent setup
                  <ExternalIcon />
                </span>
                <span className="cy-doc-pm-d">Install SKILL.md files for your agent</span>
              </span>
            </Link>
          </>
        )}
      </div>
    </div>
  );
}

function AssistantMark({ assistant, size }: { assistant: Assistant; size: number }) {
  return (
    <svg
      width={size}
      height={size}
      fill="currentColor"
      viewBox={assistant.icon.viewBox}
      aria-hidden="true"
      focusable="false"
    >
      <path d={assistant.icon.path} />
    </svg>
  );
}

function CopyIcon() {
  return (
    <svg
      width="13"
      height="13"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15V6a2 2 0 0 1 2-2h9" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg
      width="13"
      height="13"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <polyline points="5 13 9.5 17.5 19 7" />
    </svg>
  );
}

function ChevronIcon() {
  return (
    <svg
      width="15"
      height="15"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

function CopyLgIcon() {
  return (
    <svg
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <rect x="9" y="9" width="11" height="11" rx="2.5" />
      <path d="M5 15V6.5A2.5 2.5 0 0 1 7.5 4H16" />
    </svg>
  );
}

function EyeIcon() {
  return (
    <svg
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="2.5" />
      <path d="M21 12c-2.4 3.8-5.4 5.7-9 5.7S5.4 15.8 3 12c2.4-3.8 5.4-5.7 9-5.7s6.6 1.9 9 5.7z" />
    </svg>
  );
}

function GearIcon() {
  return (
    <svg
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path d="M10.3 4.3a1.7 1.7 0 0 1 3.4 0 1.7 1.7 0 0 0 2.5 1.1 1.7 1.7 0 0 1 2.4 2.4 1.7 1.7 0 0 0 1 2.5 1.7 1.7 0 0 1 0 3.4 1.7 1.7 0 0 0-1 2.5 1.7 1.7 0 0 1-2.4 2.4 1.7 1.7 0 0 0-2.5 1 1.7 1.7 0 0 1-3.4 0 1.7 1.7 0 0 0-2.5-1 1.7 1.7 0 0 1-2.4-2.4 1.7 1.7 0 0 0-1-2.5 1.7 1.7 0 0 1 0-3.4 1.7 1.7 0 0 0 1-2.5 1.7 1.7 0 0 1 2.4-2.4 1.7 1.7 0 0 0 2.5-1.1z" />
      <circle cx="12" cy="12" r="2.5" />
    </svg>
  );
}

function ExternalIcon() {
  return (
    <svg
      width="12"
      height="12"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path d="M13 5h6v6" />
      <path d="M19 5l-8 8" />
      <path d="M18 14v4a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 18V7a1.5 1.5 0 0 1 1.5-1.5H10" />
    </svg>
  );
}
