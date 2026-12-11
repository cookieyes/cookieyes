"use client";

import { useEffect, useRef, useState } from "react";
import { writeToClipboard } from "@/components/docs/clipboard";

/** How long the button shows "Copied" before returning to "Copy". */
const COPIED_LABEL_DURATION_MS = 1600;

const ICON_STYLE = {
  position: "absolute",
  left: "0px",
  top: "0px",
  transition: "opacity 0.15s, transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1)",
} as const;

/**
 * The "Copy" button beside an install command. It copies `command`, swaps its icon and
 * label to "Copied" for a moment, and announces the copy to screen readers.
 */
export function CopyCommandButton({ command }: { command: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  function copy() {
    void writeToClipboard(command).then(
      () => {
        setCopied(true);
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setCopied(false), COPIED_LABEL_DURATION_MS);
      },
      // The command stays visible beside the button, so a failed copy can be done by hand.
      () => undefined,
    );
  }

  return (
    <button
      type="button"
      aria-label={`Copy command: ${command}`}
      onClick={copy}
      className="scp8 scp9"
      style={{
        height: "44px",
        padding: "0 var(--cy-space-12)",
        border: "0",
        borderRadius: "4px",
        background: "transparent",
        display: "inline-flex",
        flexDirection: "row",
        alignItems: "center",
        gap: "var(--cy-space-8)",
        cursor: "pointer",
        color: "var(--cy-muted)",
        transition: "background 0.15s, color 0.15s",
      }}
    >
      <span
        style={{
          position: "relative",
          width: "16px",
          height: "16px",
          display: "inline-flex",
          flexShrink: "0",
        }}
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          style={{
            ...ICON_STYLE,
            opacity: copied ? "0" : "1",
            transform: copied ? "scale(0.5)" : "scale(1)",
          }}
        >
          <rect x="8" y="8" width="12" height="12" rx="2" stroke="currentColor" strokeWidth="1.8" />
          <path
            d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          style={{
            ...ICON_STYLE,
            opacity: copied ? "1" : "0",
            transform: copied ? "scale(1)" : "scale(0.5)",
          }}
        >
          <path
            d="M5 12.5l4.5 4.5L19 7.5"
            stroke="var(--cy-ok)"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span
        aria-hidden="true"
        style={{
          position: "relative",
          display: "inline-flex",
          fontFamily: 'Inter, -apple-system, "Segoe UI", sans-serif',
          fontWeight: "500",
          fontSize: "1rem",
          lineHeight: "20px",
        }}
      >
        {/* Reserves the wider label's width so the button does not resize when it changes. */}
        <span style={{ visibility: "hidden" }}>{"Copied"}</span>
        <span style={{ position: "absolute", left: "0px", top: "0px" }}>
          {copied ? "Copied" : "Copy"}
        </span>
      </span>
      <span className="cy-sr-only" aria-live="polite">
        {copied ? "Command copied" : ""}
      </span>
    </button>
  );
}
