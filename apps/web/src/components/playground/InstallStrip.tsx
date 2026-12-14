"use client";

import { useEffect, useRef, useState } from "react";
import { writeToClipboard } from "@/components/docs/clipboard";

/** The command the sticky strip shows and copies. It is the CLI's documented entry point. */
export const INSTALL_COMMAND = "npx @cookieyes/cli init";

const COPIED_LABEL_MS = 1600;

/**
 * The bar pinned to the bottom of the viewport while the playground is on screen: once the
 * visitor likes what they built, the install command is one click away.
 */
export function InstallStrip({ proof }: { proof: string }) {
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function copy() {
    let ok = true;
    try {
      await writeToClipboard(INSTALL_COMMAND);
    } catch {
      ok = false;
    }
    setCopied(ok);
    setFailed(!ok);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      setCopied(false);
      setFailed(false);
    }, COPIED_LABEL_MS);
  }

  return (
    <aside className="cy-pg-strip" aria-label="Install">
      <div className="cy-pg-strip-text">
        <strong>Like what you built? Install it.</strong>
        <span>{proof}</span>
      </div>
      <div className="cy-pg-strip-actions">
        <code className="cy-pg-strip-cmd">{INSTALL_COMMAND}</code>
        <button type="button" className="cy-pg-strip-copy" onClick={copy}>
          <span className="cy-pg-strip-icon">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
              data-state={copied ? "off" : "on"}
            >
              <rect
                x="8"
                y="8"
                width="12"
                height="12"
                rx="2"
                stroke="currentColor"
                strokeWidth="1.8"
              />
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
              data-state={copied ? "on" : "off"}
            >
              <path
                d="M5 12.5l4.5 4.5L19 7.5"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          {/* The hidden sizer keeps the button as wide as its longest label, so the strip does
              not shift while "Copied" shows. */}
          <span className="cy-pg-strip-label">
            <span className="cy-pg-strip-sizer" aria-hidden="true">
              Copy command
            </span>
            <span className="cy-pg-strip-label-text">
              {copied ? "Copied" : failed ? "Copy failed" : "Copy command"}
            </span>
          </span>
        </button>
      </div>
      <span className="cy-pg-visually-hidden" role="status">
        {copied
          ? "Install command copied."
          : failed
            ? "Copy failed. Select the command to copy it."
            : ""}
      </span>
    </aside>
  );
}
