"use client";

import { useConsentCategory } from "@cookieyes/nextjs";
import Link from "next/link";
import {
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { type Assistant, assistantsFor, buildAssistantUrl } from "@/lib/ai-assistants";
import {
  browserStorage,
  FALLBACK_ACTION,
  readDefaultAction,
  writeDefaultAction,
} from "@/lib/default-action";
import { trackDocsEvent } from "@/lib/docs-analytics";
import type { Framework } from "@/lib/framework-docs";
import { writeToClipboard } from "./clipboard";

/** Every focusable row of a menu, for arrow-key navigation and first focus. */
const MENU_ITEM = '[role="menuitem"],[role="menuitemradio"]';

/**
 * The choice made earlier in this visit. It outlives a page change (the component remounts
 * on navigation) so a reader whose browser blocks storage keeps their choice until they leave.
 */
let visitChoice: string | null = null;

type CopyState = "idle" | "loading" | "copied" | "error";

const COPY_FAILED_MESSAGE = "Couldn't copy. Use View as Markdown instead.";
/** A failure stays up longer than the "Copied" confirmation so it can be read and acted on. */
const COPIED_RESET_MS = 2000;
const ERROR_RESET_MS = 5000;
const NOTICE_RESET_MS = 2500;

/** Space kept between the submenu and the menu, and between either and the viewport edge. */
const SUB_GAP = 6;
const SUB_MARGIN = 8;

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
  const allowedIds = ["copy", "view", ...assistants.map((assistant) => assistant.id)];
  const assistantHref = (assistant: Assistant) =>
    buildAssistantUrl(assistant, { mdUrl: markdownUrl, title, frameworkLabel });

  // The server and the first client render show copy; the remembered choice is applied after
  // mount so the two match. The label itself is already right from first paint through the
  // pre-paint attribute (see theme.css), and every label shares one pinned width, so
  // nothing moves when this state changes.
  const [action, setAction] = useState(FALLBACK_ACTION);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  const [copyState, setCopyState] = useState<CopyState>("idle");
  // The "Edit default action" submenu, and whether opening it should move focus into it
  // (keyboard) or leave focus where it is (hover).
  const [subOpen, setSubOpen] = useState(false);
  const subFocusRef = useRef(false);
  const [notice, setNotice] = useState("");
  const noticeTimeoutRef = useRef<number | null>(null);

  const rootRef = useRef<HTMLDivElement>(null);
  const caretRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const subTriggerRef = useRef<HTMLButtonElement>(null);
  const subRef = useRef<HTMLDivElement>(null);
  const cachedMarkdown = useRef<string | null>(null);
  const copyTimeoutRef = useRef<number | null>(null);
  const mountedRef = useRef(true);

  const analyticsGranted = useConsentCategory("analytics");
  // The page's own address, taken from the props rather than window.location so it never
  // carries a query string or fragment.
  const pagePath = markdownUrl.replace(/\.md$/, "");
  const track = useCallback(
    (name: "docs_markdown_action" | "docs_default_action_set", actionId: string) => {
      trackDocsEvent(
        name,
        { action: actionId, page_path: pagePath, ...(framework ? { framework } : {}) },
        { granted: analyticsGranted, gtag: (window as { gtag?: unknown }).gtag },
      );
    },
    [analyticsGranted, pagePath, framework],
  );

  const menuId = useId();
  const groupId = useId();
  const subId = useId();
  const subHeadingId = useId();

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
    track("docs_markdown_action", "copy");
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

  // biome-ignore lint/correctness/useExhaustiveDependencies: the allowed ids are derived from the same props as the page, and the choice is read once per mount.
  useEffect(() => {
    setAction(
      visitChoice !== null && allowedIds.includes(visitChoice)
        ? visitChoice
        : readDefaultAction(browserStorage(), allowedIds),
    );
    setReady(true);
  }, []);

  // An id this page does not offer means copy, so a stale choice never leaves a dead button.
  const activeAction = allowedIds.includes(action) ? action : FALLBACK_ACTION;

  const actionLabel = (id: string) =>
    id === "view"
      ? "View as Markdown"
      : (assistants.find((assistant) => assistant.id === id)?.label ?? "Copy as Markdown");

  // Choosing closes both menus, as picking from any menu does; the main button then shows
  // the choice and a short note confirms it.
  const chooseAction = useCallback(
    (id: string, label: string) => {
      visitChoice = id;
      setAction(id);
      writeDefaultAction(browserStorage(), id);
      if (id !== activeAction) track("docs_default_action_set", id);
      setSubOpen(false);
      setOpen(false);
      caretRef.current?.focus();
      setNotice(`Default action: ${label}`);
      if (noticeTimeoutRef.current !== null) window.clearTimeout(noticeTimeoutRef.current);
      noticeTimeoutRef.current = window.setTimeout(() => setNotice(""), NOTICE_RESET_MS);
    },
    [track, activeAction],
  );

  const openSub = useCallback((moveFocus: boolean) => {
    subFocusRef.current = moveFocus;
    setSubOpen(true);
  }, []);

  const closeSub = useCallback(() => {
    setSubOpen(false);
    subTriggerRef.current?.focus();
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (copyTimeoutRef.current !== null) window.clearTimeout(copyTimeoutRef.current);
      if (noticeTimeoutRef.current !== null) window.clearTimeout(noticeTimeoutRef.current);
    };
  }, []);

  // The submenu never outlives its menu.
  useEffect(() => {
    if (!open) setSubOpen(false);
  }, [open]);

  // The submenu sits outside the menu, which scrolls and would clip it, so it is placed
  // against the viewport: beside the menu where there is room (left first, since the menu
  // opens at the right of the title), otherwise over the menu.
  const placeSub = useCallback(() => {
    const sub = subRef.current;
    const menu = menuRef.current;
    const trigger = subTriggerRef.current;
    if (!sub || !menu || !trigger) return;
    const menuBox = menu.getBoundingClientRect();
    const row = trigger.getBoundingClientRect();
    sub.style.width = "";
    const width = sub.getBoundingClientRect().width;
    let left: number;
    if (menuBox.left - SUB_GAP - width >= SUB_MARGIN) {
      left = menuBox.left - SUB_GAP - width;
    } else if (menuBox.right + SUB_GAP + width <= window.innerWidth - SUB_MARGIN) {
      left = menuBox.right + SUB_GAP;
    } else {
      left = menuBox.left;
      sub.style.width = `${menuBox.width}px`;
    }
    const height = sub.getBoundingClientRect().height;
    const top = Math.max(
      SUB_MARGIN,
      Math.min(row.top - SUB_MARGIN, window.innerHeight - SUB_MARGIN - height),
    );
    sub.style.left = `${left}px`;
    sub.style.top = `${top}px`;
  }, []);

  // Placed before paint so it never shows in the wrong spot, then kept beside its row while
  // the page or the menu scrolls (a click on a half-hidden row scrolls it into view).
  useLayoutEffect(() => {
    if (!subOpen) return;
    placeSub();
    if (subFocusRef.current) {
      const sub = subRef.current;
      const first = sub?.querySelector<HTMLElement>(MENU_ITEM);
      (sub?.querySelector<HTMLElement>('[aria-checked="true"]') ?? first)?.focus();
    }
    const options = { capture: true, passive: true };
    window.addEventListener("scroll", placeSub, options);
    window.addEventListener("resize", placeSub);
    return () => {
      window.removeEventListener("scroll", placeSub, options);
      window.removeEventListener("resize", placeSub);
    };
  }, [subOpen, placeSub]);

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
      if (event.key !== "Escape") return;
      // Escape steps back one level: out of the submenu first, then out of the menu.
      if (subOpen) {
        closeSub();
        return;
      }
      setOpen(false);
      caretRef.current?.focus();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, subOpen, closeSub]);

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

  const handleSubKeyDown = useCallback(
    (event: ReactKeyboardEvent<HTMLDivElement>) => {
      const items = Array.from(subRef.current?.querySelectorAll<HTMLElement>(MENU_ITEM) ?? []);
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
      } else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        // Either side key steps back, since the submenu can open on either side.
        event.preventDefault();
        closeSub();
      } else if (event.key === "Tab") {
        setOpen(false);
      }
    },
    [closeSub],
  );

  const copied = copyState === "copied";
  const failed = copyState === "error";
  // One persistent live region whose text changes is announced reliably; a pair of
  // elements toggled by visibility is not.
  const announcement = copied ? "Copied" : failed ? COPY_FAILED_MESSAGE : notice;

  const viewing = activeAction === "view";
  const activeAssistant = assistants.find((assistant) => assistant.id === activeAction);
  const mainLink = viewing
    ? { href: markdownUrl, id: "view" }
    : activeAssistant
      ? { href: assistantHref(activeAssistant), id: activeAssistant.id }
      : null;

  // Every label the main button can show sits in one grid cell, so the button is as wide as
  // the longest and only visibility changes between them.
  const stack = (
    <span className="cy-doc-pm-main-stack">
      <span
        className="cy-doc-pm-main-state"
        data-action="copy"
        data-active={activeAction === "copy" && !copied}
      >
        <CopyIcon />
        <span>Copy as Markdown</span>
      </span>
      <span
        className="cy-doc-pm-main-state"
        data-action="copied"
        data-active={activeAction === "copy" && copied}
      >
        <CheckIcon />
        <span>Copied</span>
      </span>
      <span className="cy-doc-pm-main-state" data-action="view" data-active={viewing}>
        <EyeIcon size={13} />
        <span>View as Markdown</span>
      </span>
      {assistants.map((assistant) => (
        <span
          key={assistant.id}
          className="cy-doc-pm-main-state"
          data-action={assistant.id}
          data-active={activeAction === assistant.id}
        >
          <AssistantMark assistant={assistant} size={13} />
          <span>{assistant.label}</span>
        </span>
      ))}
    </span>
  );

  return (
    <div className="cy-doc-pm-split" data-open={open || undefined} ref={rootRef}>
      {mainLink ? (
        <a
          className="cy-doc-pm-main"
          data-ready={ready || undefined}
          href={mainLink.href}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => track("docs_markdown_action", mainLink.id)}
        >
          {stack}
        </a>
      ) : (
        <button
          type="button"
          className="cy-doc-pm-main"
          data-copied={copied || undefined}
          data-ready={ready || undefined}
          onClick={handleCopy}
        >
          {stack}
        </button>
      )}

      <span className="cy-doc-pm-sr" role="status" aria-live="polite" aria-atomic="true">
        {announcement}
      </span>
      {/* While the menu is open it covers this spot, so the copy row shows the failure instead. */}
      {failed && !open && (
        <div className="cy-doc-pm-error" aria-hidden="true">
          {COPY_FAILED_MESSAGE}
        </div>
      )}
      {notice && !failed && !open && (
        <div className="cy-doc-pm-error" aria-hidden="true">
          {notice}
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
        onPointerOver={(event) => {
          const row = (event.target as Element).closest(".cy-doc-pm-row");
          if (subOpen && row && row !== subTriggerRef.current) setSubOpen(false);
        }}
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
          <DefaultTick on={activeAction === "copy"} />
        </button>

        <a
          role="menuitem"
          className="cy-doc-pm-row"
          href={markdownUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => {
            track("docs_markdown_action", "view");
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
          <DefaultTick on={viewing} />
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
                    track("docs_markdown_action", assistant.id);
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
                  <DefaultTick on={activeAction === assistant.id} />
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

        <hr className="cy-doc-pm-divider" />
        <button
          type="button"
          role="menuitem"
          ref={subTriggerRef}
          className="cy-doc-pm-row"
          aria-haspopup="menu"
          aria-expanded={subOpen}
          aria-controls={subId}
          onClick={() => (subOpen ? setSubOpen(false) : openSub(false))}
          onPointerEnter={(event) => {
            if (event.pointerType === "mouse") openSub(false);
          }}
          onKeyDown={(event) => {
            if (["ArrowLeft", "ArrowRight", "Enter", " "].includes(event.key)) {
              event.preventDefault();
              event.stopPropagation();
              openSub(true);
            }
          }}
        >
          <span className="cy-doc-pm-tile">
            <SlidersIcon />
          </span>
          <span className="cy-doc-pm-tx">
            <span className="cy-doc-pm-t">Edit default action</span>
            <span className="cy-doc-pm-d">Main button: {actionLabel(activeAction)}</span>
          </span>
        </button>
      </div>

      {open && subOpen && (
        <div
          id={subId}
          ref={subRef}
          role="menu"
          aria-labelledby={subHeadingId}
          className="cy-doc-pm-sub"
          onKeyDown={handleSubKeyDown}
        >
          <div id={subHeadingId} className="cy-doc-pm-group-h">
            Select default action
          </div>
          <DefaultActionRow
            checked={activeAction === "copy"}
            label="Copy as Markdown"
            onChoose={() => chooseAction("copy", "Copy as Markdown")}
          >
            <CopyLgIcon />
          </DefaultActionRow>
          <DefaultActionRow
            checked={viewing}
            label="View as Markdown"
            onChoose={() => chooseAction("view", "View as Markdown")}
          >
            <EyeIcon />
          </DefaultActionRow>
          {assistants.map((assistant) => (
            <DefaultActionRow
              key={assistant.id}
              checked={activeAction === assistant.id}
              label={assistant.label}
              onChoose={() => chooseAction(assistant.id, assistant.label)}
            >
              <AssistantMark assistant={assistant} size={20} />
            </DefaultActionRow>
          ))}
        </div>
      )}
    </div>
  );
}

/** One radio in the "Edit default action" submenu. */
function DefaultActionRow({
  checked,
  label,
  onChoose,
  children,
}: {
  checked: boolean;
  label: string;
  onChoose: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      role="menuitemradio"
      aria-checked={checked}
      className="cy-doc-pm-row"
      onClick={onChoose}
    >
      <span className="cy-doc-pm-tile">{children}</span>
      <span className="cy-doc-pm-tx">
        <span className="cy-doc-pm-t">{label}</span>
      </span>
      <span className="cy-doc-pm-tick">
        <CheckIcon />
      </span>
    </button>
  );
}

/** The tick on the main menu row that the main button currently performs. */
function DefaultTick({ on }: { on: boolean }) {
  if (!on) return null;
  return (
    <span className="cy-doc-pm-tick" data-on="">
      <CheckIcon />
      <span className="cy-doc-pm-sr">(default action)</span>
    </span>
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

function EyeIcon({ size = 20 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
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

function SlidersIcon() {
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
      <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
      <circle cx="16" cy="7" r="2" />
      <circle cx="10" cy="17" r="2" />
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
