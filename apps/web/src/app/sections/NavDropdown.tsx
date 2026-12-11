"use client";

import {
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";

/** How long a menu stays open after the pointer leaves, so a diagonal move to the panel does not close it. */
const CLOSE_DELAY_MS = 140;

/**
 * A header menu: a trigger button and the panel it opens. Opens on hover and on click or
 * keyboard (ArrowDown on the trigger opens it and moves to the first link), closes on Escape,
 * on a click outside, on following one of its links, and when focus leaves. The panel stays in
 * the document while closed (hidden), so its links are present for crawlers and assistive tools.
 */
export function NavDropdown({
  label,
  className,
  panelClassName,
  children,
}: {
  label: string;
  className?: string | undefined;
  panelClassName: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const focusFirstOnOpen = useRef(false);
  // A mouse that enters the wrapper opens the menu before it clicks the trigger, so that
  // click must keep the menu open instead of toggling it shut under the pointer.
  const openedByHover = useRef(false);
  // A press on non-focusable panel text blurs the focused control with no related target;
  // while the pointer is down inside the wrapper that blur must not close the menu.
  const pointerInside = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const panelId = useId();

  const cancelClose = () => clearTimeout(timer.current);
  const scheduleClose = () => {
    cancelClose();
    timer.current = setTimeout(() => setOpen(false), CLOSE_DELAY_MS);
  };

  const panelLinks = () => Array.from(panelRef.current?.querySelectorAll<HTMLElement>("a[href]") ?? []);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!wrapRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      // Hiding the panel while it holds focus would drop focus to the document body, so
      // the trigger takes it back first.
      if (wrapRef.current?.contains(document.activeElement)) triggerRef.current?.focus();
      setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  // The panel's links can only take focus once it is shown, so ArrowDown asks for it here.
  useEffect(() => {
    if (!open || !focusFirstOnOpen.current) return;
    focusFirstOnOpen.current = false;
    panelLinks()[0]?.focus();
  });

  useEffect(() => () => clearTimeout(timer.current), []);

  const onTriggerKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== "ArrowDown") return;
    event.preventDefault();
    focusFirstOnOpen.current = true;
    setOpen(true);
  };

  const onPanelKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    const links = panelLinks();
    const index = links.indexOf(document.activeElement as HTMLElement);
    if (index === -1) return;
    event.preventDefault();
    if (event.key === "ArrowUp" && index === 0) {
      triggerRef.current?.focus();
      return;
    }
    const step = event.key === "ArrowDown" ? 1 : -1;
    links[Math.min(links.length - 1, index + step)]?.focus();
  };

  return (
    <div
      ref={wrapRef}
      className={className ? `cy-nav-dd ${className}` : "cy-nav-dd"}
      onMouseEnter={() => {
        cancelClose();
        if (!open) openedByHover.current = true;
        setOpen(true);
      }}
      onMouseLeave={scheduleClose}
      onPointerDown={() => {
        pointerInside.current = true;
        window.addEventListener(
          "pointerup",
          () => {
            pointerInside.current = false;
          },
          { once: true },
        );
      }}
      onBlur={(event) => {
        if (event.relatedTarget === null && pointerInside.current) return;
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        className="cy-nav-dd-trigger"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => {
          if (open && openedByHover.current) {
            openedByHover.current = false;
            return;
          }
          openedByHover.current = false;
          setOpen(!open);
        }}
        onKeyDown={onTriggerKeyDown}
      >
        {label}
        <svg
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          style={{ transform: `rotate(${open ? 180 : 0}deg)`, transition: "transform 0.2s ease" }}
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      <div
        ref={panelRef}
        id={panelId}
        role="region"
        aria-label={label}
        className={panelClassName}
        hidden={!open}
        onClick={(event) => {
          // Only following a link closes the menu; a click on the panel's text leaves it open.
          if ((event.target as HTMLElement).closest("a[href]")) setOpen(false);
        }}
        onKeyDown={onPanelKeyDown}
      >
        {children}
      </div>
    </div>
  );
}
