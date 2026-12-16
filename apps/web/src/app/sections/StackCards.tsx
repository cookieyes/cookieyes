"use client";

import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from "react";
import { FRAMEWORK_LABEL, FRAMEWORKS, type Framework } from "@/lib/framework-docs";
import {
  type ConsentCategory,
  INTEGRATIONS,
  integrationBySlug,
} from "@/lib/integrations-catalog";
import { pickStack, type Stack, type StackPools } from "@/lib/stack-rotation";
import { BRAND, PATHS } from "./FrameworksMenu";
import { IntegrationGlyph } from "./IntegrationsMenu";

/** How long one turn of the illustration stays up. */
const TURN_MS = 5000;
/** The delay between one slot starting to change and the next; matches .cc-swap in landing.css. */
const STAGGER_MS = 60;
/** The fade-out before a slot shows its new content; matches .cc-swap in landing.css. */
const FADE_MS = 220;

/**
 * The design's own set, shown on the server and on first paint, so hydration matches and the
 * first change only comes after a full turn.
 */
const FIRST_TURN: Stack<Framework, ConsentCategory> = {
  granted: "analytics",
  frameworks: ["react", "nextjs"],
  fires: ["ga4", "microsoft-clarity", "posthog"],
  held: ["meta-pixel", "google-ads"],
};

const POOLS: StackPools<Framework, ConsentCategory> = {
  frameworks: FRAMEWORKS,
  byCategory: INTEGRATIONS.reduce<Partial<Record<ConsentCategory, string[]>>>((pools, entry) => {
    if (entry.category) (pools[entry.category] ??= []).push(entry.slug);
    return pools;
  }, {}),
};

/**
 * Shorter names for the vendors whose full name does not fit beside "fires" in a 224px card
 * (about 115px at 14px Inter). The design itself labels GA4 "Google Analytics".
 */
const SHORT_NAME: Record<string, string> = {
  ga4: "Google Analytics",
  "google-tag-manager": "Tag Manager",
  "ahrefs-analytics": "Ahrefs Analytics",
  "plausible-analytics": "Plausible",
  "vercel-analytics": "Vercel Analytics",
  "vercel-speed-insights": "Speed Insights",
  "linkedin-insight": "LinkedIn Insight",
  "microsoft-uet": "Microsoft Ads",
};

const MONO = '"Geist Mono", ui-monospace, Menlo, monospace';
const FRAMEWORK_TOPS = [96, 216];
const FIRING_TOPS = [38, 104, 170];
const HELD_TOPS = [236, 302];
const RING_DELAYS = ["0s", "0.5s", "1s"];

/**
 * One slot's content. When `value` changes it waits its turn in the stagger, fades out, swaps
 * to the new content and fades back in, so the slots change one after another, not at once.
 */
function Swap({
  value,
  order,
  style,
  render,
}: {
  value: string;
  order: number;
  style?: CSSProperties | undefined;
  render: (value: string) => ReactNode;
}) {
  const [shown, setShown] = useState(value);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    if (value === shown) return;
    const fade = window.setTimeout(() => setFading(true), order * STAGGER_MS);
    const swap = window.setTimeout(
      () => {
        setShown(value);
        setFading(false);
      },
      order * STAGGER_MS + FADE_MS,
    );
    return () => {
      window.clearTimeout(fade);
      window.clearTimeout(swap);
    };
  }, [value, shown, order]);

  return (
    <span className="cc-swap" data-fading={fading || undefined} style={style}>
      {render(shown)}
    </span>
  );
}

function FrameworkCard({ framework, top, order }: { framework: Framework; top: number; order: number }) {
  return (
    <div
      style={{
        position: "absolute",
        left: "40px",
        top: `${top}px`,
        display: "flex",
        flexDirection: "row",
        alignItems: "center",
        gap: "12px",
      }}
    >
      <span
        data-ill-edge="face"
        style={{
          width: "56px",
          height: "56px",
          borderRadius: "50%",
          border: "1px solid rgb(237, 241, 250)",
          boxSizing: "border-box",
          background: "linear-gradient(var(--cy-ill-card) 0%, var(--cy-surface-2) 100%)",
          boxShadow:
            "rgba(24, 99, 220, 0.14) 0px 6px 16px, rgba(24, 99, 220, 0.1) 0px 1px 2px, var(--cy-ill-edge) 0px 1px 0px inset, rgba(24, 99, 220, 0.06) 0px -6px 10px inset",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Swap
          value={framework}
          order={order}
          style={{ display: "inline-flex" }}
          render={(fw) => (
            <svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24">
              <path d={PATHS[fw as Framework]} fill={BRAND[fw as Framework] ?? "var(--cy-fg)"} />
            </svg>
          )}
        />
      </span>
      <Swap
        value={framework}
        order={order}
        style={{ display: "flex", flexDirection: "column" }}
        render={(fw) => (
          <>
            <span
              style={{
                fontFamily: "Inter, sans-serif",
                fontWeight: "500",
                fontSize: "15px",
                color: "var(--cy-fg)",
              }}
            >
              {FRAMEWORK_LABEL[fw as Framework]}
            </span>
            <span style={{ fontFamily: MONO, fontSize: "12px", color: "var(--cy-faint)" }}>
              {`@cookieyes/${fw}`}
            </span>
          </>
        )}
      />
    </div>
  );
}

function ToolCard({
  slug,
  top,
  order,
  firing,
  ringDelay,
}: {
  slug: string;
  top: number;
  order: number;
  firing: boolean;
  ringDelay?: string | undefined;
}) {
  return (
    <div
      data-ill-edge={firing ? "soft" : "line"}
      style={{
        position: "absolute",
        left: "768px",
        top: `${top}px`,
        width: "224px",
        height: "42px",
        borderRadius: "999px",
        boxSizing: "border-box",
        padding: "0px 14px",
        display: "flex",
        alignItems: "center",
        gap: "8px",
        ...(firing
          ? {
              border: "1px solid var(--cy-border-soft)",
              background: "linear-gradient(var(--cy-ill-card) 0%, var(--cy-surface-2) 100%)",
              boxShadow:
                "rgba(var(--cy-shadow-rgb), 0.06) 0px 3px 8px, var(--cy-ill-edge) 0px 1px 0px inset",
            }
          : {
              border: "1px dashed var(--cy-border)",
              background: "var(--cy-surface-2)",
              opacity: "0.75",
            }),
      }}
    >
      {firing ? (
        <span
          style={{
            width: "6px",
            height: "6px",
            flexShrink: "0",
            borderRadius: "50%",
            background: "var(--cy-live)",
            animation: `6s ease-out ${ringDelay ?? "0s"} infinite normal none running ccRing`,
          }}
        />
      ) : (
        <span
          data-ill-dot="muted"
          style={{
            width: "6px",
            height: "6px",
            flexShrink: "0",
            borderRadius: "50%",
            background: "rgb(201, 205, 222)",
          }}
        />
      )}
      <Swap
        value={slug}
        order={order}
        style={{ display: "flex", alignItems: "center", gap: "8px", minWidth: "0" }}
        render={(shown) => {
          const entry = integrationBySlug(shown);
          if (!entry) return null;
          return (
            <>
              <span
                className="cc-tool-glyph"
                style={{ "--brand": firing ? entry.brand : "var(--cy-muted)" } as CSSProperties}
              >
                <IntegrationGlyph slug={entry.slug} />
              </span>
              <span
                style={{
                  fontFamily: "Inter, sans-serif",
                  fontWeight: "500",
                  fontSize: "14px",
                  color: firing ? "var(--cy-fg)" : "var(--cy-muted)",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {SHORT_NAME[entry.slug] ?? entry.name}
              </span>
            </>
          );
        }}
      />
      <span
        style={{
          marginLeft: "auto",
          flexShrink: "0",
          fontFamily: MONO,
          fontSize: "11px",
          color: firing ? "var(--cy-live)" : "var(--cy-faint)",
        }}
      >
        {firing ? "fires" : "held"}
      </span>
    </div>
  );
}

/**
 * The changing parts of the "One consent layer for your stack" illustration: the frameworks
 * on the left, the category the gate grants, and the tools that fire or stay held. A new turn
 * comes every few seconds, only while the illustration is on screen and the tab is visible,
 * and never when the reader asks for reduced motion.
 */
export function StackCards() {
  const [turn, setTurn] = useState(FIRST_TURN);
  const anchorRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const illustration = anchorRef.current?.parentElement;
    if (!illustration) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let onScreen = false;
    let timer: number | undefined;

    const sync = () => {
      const run = onScreen && document.visibilityState === "visible" && !reducedMotion.matches;
      if (run && timer === undefined) {
        timer = window.setInterval(() => setTurn((previous) => pickStack(POOLS, previous)), TURN_MS);
      } else if (!run && timer !== undefined) {
        window.clearInterval(timer);
        timer = undefined;
      }
    };

    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry?.isIntersecting ?? false;
      sync();
    });
    observer.observe(illustration);
    document.addEventListener("visibilitychange", sync);
    reducedMotion.addEventListener("change", sync);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
      reducedMotion.removeEventListener("change", sync);
      if (timer !== undefined) window.clearInterval(timer);
    };
  }, []);

  return (
    <>
      <span
        ref={anchorRef}
        style={{
          position: "absolute",
          left: "437px",
          top: "302px",
          width: "150px",
          display: "flex",
          justifyContent: "center",
        }}
      >
        <span
          style={{
            padding: "3px 10px",
            borderRadius: "999px",
            border: "1px solid rgba(var(--cy-live-rgb), 0.45)",
            background: "rgba(var(--cy-live-rgb), 0.08)",
            fontFamily: MONO,
            fontSize: "12px",
            color: "var(--cy-ok)",
            whiteSpace: "nowrap",
            animation: "6s ease-in-out 0s infinite normal none running ccBlink",
          }}
        >
          <Swap value={turn.granted} order={0} render={(category) => `consent.${category} = true`} />
        </span>
      </span>
      {turn.frameworks.map((framework, i) => (
        <FrameworkCard
          // biome-ignore lint/suspicious/noArrayIndexKey: a slot is a fixed position; its content swaps in place
          key={i}
          framework={framework}
          top={FRAMEWORK_TOPS[i] ?? 0}
          order={1 + i}
        />
      ))}
      {turn.fires.map((slug, i) => (
        <ToolCard
          // biome-ignore lint/suspicious/noArrayIndexKey: a slot is a fixed position; its content swaps in place
          key={i}
          slug={slug}
          top={FIRING_TOPS[i] ?? 0}
          order={1 + turn.frameworks.length + i}
          firing
          ringDelay={RING_DELAYS[i]}
        />
      ))}
      {turn.held.map((slug, i) => (
        <ToolCard
          // biome-ignore lint/suspicious/noArrayIndexKey: a slot is a fixed position; its content swaps in place
          key={i}
          slug={slug}
          top={HELD_TOPS[i] ?? 0}
          order={1 + turn.frameworks.length + turn.fires.length + i}
          firing={false}
        />
      ))}
    </>
  );
}
