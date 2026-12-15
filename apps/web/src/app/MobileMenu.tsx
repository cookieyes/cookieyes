"use client";

import { useTheme } from "next-themes";
import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from "react";
import { FRAMEWORK_LABEL, type Framework } from "@/lib/framework-docs";
import {
  CUSTOM_INTEGRATION_HREF,
  INTEGRATION_GROUPS,
  INTEGRATIONS_HUB_HREF,
  integrationHref,
  integrationsInGroup,
} from "@/lib/integrations-catalog";
import { FrameworkGlyph } from "./sections/FrameworksMenu";
import { IntegrationGlyph } from "./sections/IntegrationsMenu";

/** The design's own hooks on the burger button and the panel's close control. */
const BURGER_SELECTOR = "[data-burger]";
const CLOSE_SELECTOR = '[data-screen-label="Mobile menu"] [aria-label="Close menu"]';
const PANEL_ID = "cy-mobile-menu";

/** The same order as the header's Frameworks menu. */
const MENU_FRAMEWORKS: readonly Framework[] = [
  "nextjs",
  "react",
  "nuxt",
  "vue",
  "sveltekit",
  "svelte",
  "astro",
  "tanstackstart",
  "core",
];

/**
 * A heading that expands to show its links; the content is not rendered while collapsed.
 * A nested heading can carry `logos`, the stack of its vendors' marks beside the label.
 */
function MenuSection({
  label,
  nested = false,
  logos,
  children,
}: {
  label: string;
  nested?: boolean;
  logos?: ReactNode;
  children: ReactNode;
}) {
  const chevronSize = nested ? "14" : "16";
  const [open, setOpen] = useState(false);
  return (
    <div
      style={{
        borderTop: `1px solid var(${nested ? "--cy-border-soft" : "--cy-border"})`,
      }}
    >
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((wasOpen) => !wasOpen)}
        className={nested ? "cy-mm-head cy-mm-head-sub" : "cy-mm-head"}
      >
        {label}
        {logos}
        <svg
          className="cy-mm-chev"
          width={chevronSize}
          height={chevronSize}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          style={{ transform: open ? "rotate(180deg)" : "none" }}
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      {open ? (
        <div className={nested ? "cy-mm-body cy-mm-body-sub" : "cy-mm-body"}>{children}</div>
      ) : null}
    </div>
  );
}

const MENU_LINK: CSSProperties = {
  padding: "var(--cy-space-20) 0",
  borderTop: "1px solid var(--cy-border)",
  fontFamily: "Poppins, Inter, sans-serif",
  fontWeight: "500",
  fontSize: "1.375rem",
  lineHeight: "28px",
  letterSpacing: "-0.4px",
  color: "var(--cy-fg)",
  textDecoration: "none",
};

/**
 * The full-screen navigation panel shown on small viewports.
 *
 * The design renders it conditionally, so the markup below was captured with the menu
 * open and the open/closed state lives here instead. Both triggers are matched by the
 * design's own data-attributes, which keeps the captured markup free of edits.
 *
 * `github` is the GitHub row, rendered on the server so it can carry the star count.
 *
 * Renders nothing while closed.
 */
export function MobileMenu({ github }: { github?: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  // Focus goes back to the burger only when the panel was dismissed (Escape or the close
  // control), not when closing hands the user to a link or the search dialog.
  const restoreFocusRef = useRef(false);
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  useEffect(() => {
    const pageRoot = document.querySelector(".cy-page");
    if (!pageRoot) return;

    function handleClick(event: Event): void {
      const clickedElement = event.target as HTMLElement | null;
      if (!clickedElement) return;

      if (clickedElement.closest(BURGER_SELECTOR)) {
        setIsOpen((wasOpen) => {
          // Only closing hands focus back to the burger; opening moves it into the panel.
          restoreFocusRef.current = wasOpen;
          return !wasOpen;
        });
        return;
      }
      if (clickedElement.closest(CLOSE_SELECTOR)) {
        restoreFocusRef.current = true;
        setIsOpen(false);
        return;
      }
      // Choosing a destination or Search closes the panel, so it never covers the page
      // or the search dialog that opens from it.
      if (clickedElement.closest(`#${PANEL_ID} a[href], #${PANEL_ID} [data-menu-search]`)) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key === "Escape") {
        setIsOpen((wasOpen) => {
          if (wasOpen) restoreFocusRef.current = true;
          return false;
        });
        return;
      }
      if (event.key !== "Enter" && event.key !== " ") return;
      const target = event.target as HTMLElement | null;
      if (target?.closest(`#${PANEL_ID} [data-menu-search]`)) {
        // The search trigger handles these keys itself and cancels the synthesised click,
        // so the click path above never sees them: close here, or the panel would cover
        // the search dialog.
        setIsOpen(false);
      }
    }

    pageRoot.addEventListener("click", handleClick);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      pageRoot.removeEventListener("click", handleClick);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  // The burger reports whether the panel it controls is open.
  useEffect(() => {
    const burger = document.querySelector(BURGER_SELECTOR);
    burger?.setAttribute("aria-expanded", String(isOpen));
    burger?.setAttribute("aria-controls", PANEL_ID);
    burger?.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
  }, [isOpen]);

  // A modal panel: focus moves into it on open, Tab cycles inside it, and closing hands
  // focus back to the burger.
  useEffect(() => {
    if (!isOpen) return;
    const panel = panelRef.current;
    if (!panel) return;
    panel.querySelector<HTMLElement>('[aria-label="Close menu"]')?.focus();

    function trapTab(event: KeyboardEvent): void {
      if (event.key !== "Tab" || !panel) return;
      const focusable = panel.querySelectorAll<HTMLElement>("a[href], button, [tabindex='0']");
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) return;
      const inside = panel.contains(document.activeElement);
      if (event.shiftKey && (document.activeElement === first || !inside)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !inside)) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", trapTab);
    return () => {
      document.removeEventListener("keydown", trapTab);
      if (restoreFocusRef.current) document.querySelector<HTMLElement>(BURGER_SELECTOR)?.focus();
      restoreFocusRef.current = false;
    };
  }, [isOpen]);

  // The burger is hidden above 1100px, so a panel left open across a resize would cover the
  // page with no control to dismiss it: close it, which also releases the scroll lock.
  useEffect(() => {
    if (!isOpen) return;
    const wide = window.matchMedia("(min-width: 1101px)");
    function closeWhenWide(event: MediaQueryListEvent): void {
      if (event.matches) setIsOpen(false);
    }
    wide.addEventListener("change", closeWhenWide);
    return () => wide.removeEventListener("change", closeWhenWide);
  }, [isOpen]);

  // The panel covers the page, so the content behind it must not scroll.
  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      ref={panelRef}
      id={PANEL_ID}
      role="dialog"
      aria-modal="true"
      aria-label="Menu"
      className="cy-band-light"
      data-screen-label="Mobile menu"
      style={{
        position: "fixed",
        inset: "0px",
        zIndex: "60",
        background: "var(--cy-bg)",
        display: "flex",
        flexDirection: "column",
        padding: "var(--cy-space-12) var(--cy-space-24) var(--cy-space-32)",
        boxSizing: "border-box",
        overflowY: "auto",
      }}
    >
      {" "}
      <div
        style={{
          height: "56px",
          flexShrink: "0",
          display: "flex",
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        {" "}
        <a
          href="/"
          aria-label="cookieyes.dev home"
          style={{ display: "flex", alignItems: "center", textDecoration: "none" }}
        >
          <svg
            width="136"
            height="24"
            viewBox="0 0 154 25"
            fill="none"
            aria-hidden="true"
            style={{ display: "block", flexShrink: "0", transform: "translateY(-2px)" }}
          >
            <path d="M10.8035 2.84277C15.9232 2.84277 19.7486 5.69813 20.9851 10.3752H15.2507C14.3685 8.5029 12.7198 7.62099 10.7529 7.62099C7.54944 7.62099 5.32221 10.0137 5.32221 13.8594C5.32221 17.7051 7.54221 20.0979 10.7529 20.0979C12.7198 20.0979 14.3685 19.1654 15.2507 17.3437H20.9851C19.7414 22.0207 15.916 24.8761 10.8035 24.8761C4.44723 24.8255 0 20.3003 0 13.8088C0 7.31738 4.44723 2.84277 10.8035 2.84277Z" fill="var(--cy-wordmark)" />
            <path d="M31.4199 24.9594C26.4086 24.9594 22.6339 21.5835 22.6339 16.1258C22.6339 10.6681 26.5099 7.29224 31.5211 7.29224C36.5324 7.29224 40.4084 10.6681 40.4084 16.1258C40.4084 21.5835 36.4312 24.9594 31.4127 24.9594H31.4199ZM31.4199 20.3835C33.2783 20.3835 35.0355 18.9812 35.0355 16.1258C35.0355 13.2704 33.329 11.868 31.4705 11.868C29.6121 11.868 27.9055 13.2198 27.9055 16.1258C27.9561 18.9812 29.5108 20.3835 31.4199 20.3835Z" fill="var(--cy-wordmark)" />
            <path d="M50.8132 24.9594C45.8019 24.9594 42.0272 21.5835 42.0272 16.1258C42.0272 10.6681 45.9032 7.29224 50.9144 7.29224C55.9257 7.29224 59.8017 10.6681 59.8017 16.1258C59.8017 21.5835 55.8245 24.9594 50.806 24.9594H50.8132ZM50.8132 20.3835C52.6716 20.3835 54.4288 18.9812 54.4288 16.1258C54.4288 13.2704 52.7223 11.868 50.8638 11.868C49.0054 11.868 47.2988 13.2198 47.2988 16.1258C47.2988 19.0318 48.9041 20.3835 50.8132 20.3835Z" fill="var(--cy-wordmark)" />
            <path d="M61.6533 2.84277H66.8743V14.4811L72.0447 7.51977H78.5094L71.43 16.0931L78.6179 24.6664H72.1531L66.9321 17.4449V24.6664H61.7112V2.84277H61.6606H61.6533Z" fill="var(--cy-wordmark)" />
            <path d="M79.7544 2.9213C79.7544 1.30928 80.9982 0.065918 82.8566 0.065918C84.715 0.065918 85.9588 1.31651 85.9588 2.9213C85.9588 4.52608 84.7223 5.72607 82.8566 5.72607C80.9909 5.72607 79.7544 4.47548 79.7544 2.9213ZM80.275 7.48989H85.496V24.6366H80.275V7.48989Z" fill="var(--cy-wordmark)" />
            <path d="M96.0184 24.9594C91.0071 24.9594 87.3843 21.5835 87.3843 16.1258C87.3843 10.6681 90.9493 7.29224 96.0184 7.29224C101.088 7.29224 104.544 10.6175 104.544 15.8656C104.544 16.3354 104.493 16.9065 104.443 17.427H92.6053C92.815 19.6607 94.16 20.7016 95.8593 20.7016C97.3056 20.7016 98.1299 19.9715 98.6 19.039H104.183C103.3 22.3642 100.307 24.9666 96.0184 24.9666V24.9594ZM92.6559 14.456H99.2219C99.2219 12.5837 97.7756 11.4922 96.0184 11.4922C94.2612 11.4922 92.9668 12.5331 92.6559 14.456Z" fill="var(--cy-wordmark)" />
            <path d="M128.72 24.9594C123.708 24.9594 120.085 21.5835 120.085 16.1258C120.085 10.6681 123.65 7.29224 128.72 7.29224C133.789 7.29224 137.245 10.6175 137.245 15.8656C137.245 16.3354 137.195 16.9065 137.144 17.427H125.306C125.516 19.6607 126.854 20.7016 128.56 20.7016C130.007 20.7016 130.831 19.9715 131.301 19.039H136.884C136.009 22.3642 132.957 24.9666 128.72 24.9666V24.9594ZM125.314 14.456H131.88C131.88 12.5837 130.433 11.4922 128.676 11.4922C126.919 11.4922 125.625 12.5331 125.314 14.456Z" fill="var(--cy-wordmark)" />
            <path d="M146.73 24.9594C142.182 24.9594 139.13 22.4148 138.877 19.0896H144.048C144.149 20.2823 145.233 21.0631 146.687 21.0631C148.032 21.0631 148.755 20.4414 148.755 19.6607C148.755 16.9065 139.448 18.88 139.448 12.5909C139.448 9.67772 141.929 7.29224 146.376 7.29224C150.823 7.29224 153.253 9.73556 153.564 13.1114H148.704C148.553 11.9692 147.67 11.1885 146.174 11.1885C144.93 11.1885 144.264 11.6584 144.264 12.4897C144.264 15.2439 153.513 13.2704 153.622 19.7113C153.672 22.6751 151.04 24.9594 146.745 24.9594H146.73Z" fill="var(--cy-wordmark)" />
            <path d="M110.023 7.79285H104.593L109.553 17.0457H114.984L110.023 7.79285Z" fill="var(--cy-logo-mark)" />
            <path d="M109.459 16.7946L109.611 17.0548H115.042L111.477 10.5562L109.459 16.7946Z" fill="var(--cy-logo-mark-b)" />
            <path d="M119.33 0L109.56 17.0455H114.991L124.76 0H119.33Z" fill="var(--cy-logo-mark)" />
            <path d="M109.56 19.5986H114.832V24.9479H109.56V19.5986Z" fill="var(--cy-logo-mark)" />
          </svg>
        </a>{" "}
        <button type="button" aria-label="Close menu" className="cy-mm-close">
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M18 6 6 18" />
            <path d="m6 6 12 12" />
          </svg>
        </button>{" "}
      </div>{" "}
      <div style={{ marginTop: "var(--cy-space-24)", display: "flex", flexDirection: "column" }}>
        <MenuSection label="Frameworks">
          <div className="cy-mm-grid">
            {MENU_FRAMEWORKS.map((framework) => (
              <a
                key={framework}
                href={`/docs/${framework}/getting-started/installation`}
                className="cy-mm-item"
              >
                <FrameworkGlyph framework={framework} />
                {FRAMEWORK_LABEL[framework]}
              </a>
            ))}
          </div>
          <a href="/docs" className="cy-mm-foot">
            {"All frameworks \u2192"}
          </a>
        </MenuSection>
        <MenuSection label="Integrations">
          {INTEGRATION_GROUPS.map((group) => (
            <MenuSection
              key={group}
              label={group}
              nested
              logos={
                <span className="cy-mm-stack" aria-hidden="true">
                  {integrationsInGroup(group).map((entry) => (
                    <span key={entry.slug} className="cy-mm-stack-chip">
                      <IntegrationGlyph slug={entry.slug} />
                    </span>
                  ))}
                </span>
              }
            >
              <div className="cy-mm-grid">
                {integrationsInGroup(group).map((entry) => (
                  <a key={entry.slug} href={integrationHref(entry)} className="cy-mm-item">
                    <IntegrationGlyph slug={entry.slug} />
                    {entry.name}
                  </a>
                ))}
              </div>
            </MenuSection>
          ))}
          <div className="cy-mm-foot-row">
            <a href={INTEGRATIONS_HUB_HREF} className="cy-mm-foot">
              {"All integrations \u2192"}
            </a>
            <a href={CUSTOM_INTEGRATION_HREF} className="cy-mm-foot cy-mm-foot-muted">
              {"Build your own \u2192"}
            </a>
          </div>
        </MenuSection>
        <a href="/playground" style={MENU_LINK}>
          {"Playground"}
        </a>
        <a href="/docs" style={MENU_LINK}>
          {"Docs"}
        </a>
        {github}
        <button
          type="button"
          data-menu-search="1"
          className="cy-mm-row"
          style={{
            borderTop: "1px solid var(--cy-border)",
            borderBottom: "1px solid var(--cy-border)",
          }}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            aria-hidden="true"
            style={{ flexShrink: "0" }}
          >
            <circle cx="7" cy="7" r="5" stroke="var(--cy-muted)" strokeWidth="1.5" />
            <line x1="11" y1="11" x2="14.5" y2="14.5" stroke="var(--cy-muted)" strokeWidth="1.5" />
          </svg>
          <span className="cy-mm-label">{"Search docs"}</span>
        </button>
        <button
          type="button"
          className="cy-mm-row"
          onClick={() => setTheme(isDark ? "light" : "dark")}
          style={{ borderTop: "1px solid var(--cy-border)" }}
        >
          <span className="cy-mm-label">{"Theme"}</span>
          <span className="cy-mm-value">{isDark ? "Dark" : "Light"}</span>
          <span className="cy-mm-chip" aria-hidden="true">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {isDark ? (
                <>
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
                </>
              ) : (
                <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
              )}
            </svg>
          </span>
        </button>
      </div>
      <div
        style={{
          marginTop: "auto",
          paddingTop: "var(--cy-space-32)",
          display: "flex",
          flexDirection: "column",
          gap: "var(--cy-space-8)",
        }}
      >
        {" "}
        <span
          style={{
            fontFamily: '"Geist Mono", ui-monospace, Menlo, monospace',
            fontWeight: "400",
            fontSize: "10px",
            lineHeight: "15px",
            letterSpacing: "1px",
            textTransform: "uppercase",
            color: "rgba(var(--cy-muted-rgb),0.5)",
          }}
        >
          {"install"}
        </span>{" "}
        <div
          style={{
            borderRadius: "4px",
            border: "1px solid var(--cy-faint)",
            background: "var(--cy-surface)",
            padding: "var(--cy-space-12) var(--cy-space-16)",
            display: "flex",
            flexDirection: "row",
            gap: "var(--cy-space-12)",
            alignItems: "center",
          }}
        >
          {" "}
          <span
            style={{
              fontFamily: '"Geist Mono", ui-monospace, Menlo, monospace',
              fontSize: "0.8125rem",
              lineHeight: "18px",
              color: "var(--cy-muted)",
            }}
          >
            {"$"}
          </span>{" "}
          <span
            style={{
              fontFamily: '"Geist Mono", ui-monospace, Menlo, monospace',
              fontSize: "0.8125rem",
              lineHeight: "18px",
              color: "var(--cy-accent)",
            }}
          >
            <span className="sc-interp">{"npx"}</span>
            <span style={{ color: "var(--cy-fg)" }}>
              {" "}
              <span className="sc-interp">{"@cookieyes/cli init"}</span>
            </span>
          </span>{" "}
        </div>{" "}
      </div>{" "}
    </div>
  );
}
