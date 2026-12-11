"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { formatChangelogDate } from "./changelog-date";

interface ChangelogEntryProps {
  /** The release name: its lead package and version, e.g. "react 0.9.0". */
  version: string;
  /** ISO 8601 calendar date. Rendered via formatChangelogDate, and the page's slug. */
  date: string;
  /** Release qualifier shown beside the date. */
  kind?: "release" | "stable" | undefined;
  /** Optional headline, shown after the name. */
  title?: string | undefined;
  /**
   * One line per change, tagged with its kind. The card groups consecutive lines of the
   * same kind under one label, as a bulleted list. Plain text only, no inline code.
   */
  highlights?: ChangelogHighlight[] | undefined;
}

interface ChangelogHighlight {
  /** The bump group the generator emits: "Minor" | "Patch". */
  kind: string;
  text: string;
}

/**
 * Consecutive highlights of the same kind, in order: one label per group, then every
 * change in it. The generator emits one highlight per change, already ordered by kind.
 */
function groupHighlights(highlights: ChangelogHighlight[]) {
  const groups: { kind: string; items: string[] }[] = [];
  for (const { kind, text } of highlights) {
    const last = groups.at(-1);
    if (last && last.kind === kind) last.items.push(text);
    else groups.push({ kind, items: [text] });
  }
  return groups;
}

/**
 * One row in the changelog listing: date, kind, a hover-revealed "Read release
 * notes" link, the version/title line, and each change kind's label over a bulleted
 * list of its changes. The
 * full detail lives only on the release page (`/docs/changelog/2026-09-18`): the card
 * says what moved, the page says what it means.
 *
 * The card is an <article> with an onClick rather than a wrapping <a>: an anchor
 * can never legally nest another interactive element, and the visible,
 * keyboard-reachable affordance is the .cy-doc-cl-go <Link> inside it.
 */
export function ChangelogEntry({
  version,
  date,
  kind = "release",
  title,
  highlights,
}: ChangelogEntryProps) {
  const router = useRouter();
  // The release page is named by its date, which is also this card's slug.
  const href = `/docs/changelog/${date}`;

  return (
    /* biome-ignore lint/a11y/useKeyWithClickEvents: pointer-only convenience navigation;
       the real, keyboard-reachable affordance is the .cy-doc-cl-go <Link> inside this
       article, not this onClick handler. */
    <article
      className="cy-doc-cl-card"
      data-testid="changelog-card"
      data-version={version}
      onClick={(event) => {
        if ((event.target as HTMLElement).closest("a, button, code")) return;
        router.push(href);
      }}
    >
      <div className="cy-doc-cl-meta">
        <span className="cy-doc-cl-date">{formatChangelogDate(date)}</span>
        <span className="cy-doc-cl-kind">{kind}</span>
        <Link href={href} className="cy-doc-cl-go">
          <span className="cy-doc-cl-go-text">Read release notes</span>
          <ChevronRightIcon />
        </Link>
      </div>
      <div className="cy-doc-cl-title">{title ? `${version}: ${title}` : version}</div>
      {highlights?.length
        ? groupHighlights(highlights).map((group, groupIndex) => (
            // Two groups can share a kind and a first line, and two lines can read alike, so
            // the position is part of each key.
            // biome-ignore lint/suspicious/noArrayIndexKey: the list is static, never reordered.
            <div className="cy-doc-cl-hl" key={`${groupIndex}:${group.kind}`}>
              <div className="cy-doc-cl-grp">{group.kind}</div>
              <ul>
                {group.items.map((text, itemIndex) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: the list is static, never reordered.
                  <li key={`${itemIndex}:${text}`}>{text}</li>
                ))}
              </ul>
            </div>
          ))
        : null}
    </article>
  );
}

function ChevronRightIcon() {
  return (
    <svg
      width="12"
      height="12"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <polyline points="9 6 15 12 9 18" />
    </svg>
  );
}

/**
 * The older months of the index, collapsed behind a "Show earlier releases" button.
 *
 * The children are always in the document, hidden until the button is pressed, so the
 * links stay in the page source and a reader with the page's anchors still lands on a
 * release. The button goes away once it has done its job, and focus moves to the
 * revealed list so a keyboard reader carries on from where they were.
 */
export function ChangelogOlder({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const region = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (open) region.current?.focus();
  }, [open]);
  return (
    <>
      <div id="cy-doc-cl-older" ref={region} tabIndex={-1} hidden={!open}>
        {children}
      </div>
      {open ? null : (
        <div className="cy-doc-cl-more">
          <button
            type="button"
            className="cy-doc-cl-more-btn"
            aria-expanded={false}
            aria-controls="cy-doc-cl-older"
            onClick={() => setOpen(true)}
          >
            <span className="cy-doc-cl-more-label">Older</span>
            <span className="cy-doc-cl-more-text">Show earlier releases</span>
          </button>
        </div>
      )}
    </>
  );
}
