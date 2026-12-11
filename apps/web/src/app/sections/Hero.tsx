// Ported from the landing design's "Hero" section.
// Markup mirrors the design file; change the design and re-port rather than diverging here.
import releaseDates from "../../../../../tools/changelog/release-dates.json";
import sdkManifest from "../../../../../sdk/react/package.json";
import { BANNER_SIZE, SIZE_BASIS } from "@/lib/bundle-size";
import { FRAMEWORK_LABEL, type Framework } from "@/lib/framework-docs";
import { AgentInstallPill } from "./AgentInstallPill";
import { BRAND, PATHS } from "./FrameworksMenu";

const QUICKSTARTS: readonly Framework[] = ["nextjs", "react", "vue", "nuxt"];

function QuickstartLink({ framework }: { framework: Framework }) {
  return (
    <a
      href={`/docs/${framework}/getting-started/installation`}
      style={{ "--brand": BRAND[framework] } as React.CSSProperties}
    >
      <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
        <path d={PATHS[framework]} fill="currentColor" />
      </svg>
      {FRAMEWORK_LABEL[framework]}
    </a>
  );
}

/** The "Or follow the quickstart for ..." line; the hero and the install CTA both show it. */
export function QuickstartByline() {
  // The paragraph is a wrapping flex row: its gaps space the words, so the spaces in the text
  // only keep it readable when copied or read aloud. Each comma and the full stop share an
  // item with the link before them, so no gap opens before them.
  return (
    <p className="cy-hero-byline">
      {"Or follow the quickstart for "}
      <span>
        <QuickstartLink framework="nextjs" />
        {", "}
      </span>
      <span>
        <QuickstartLink framework="react" />
        {", "}
      </span>
      <span>
        <QuickstartLink framework="vue" />
        {", "}
      </span>
      <QuickstartLink framework="nuxt" />
      {" or "}
      <span>
        <a href="/docs">another framework</a>
        {"."}
      </span>
    </p>
  );
}

// The pill names this release, so it opens this release's own changelog page. A version not
// dated yet has no page, so it falls back to the changelog index.
const releaseDate = (releaseDates as Record<string, string>)[`@cookieyes/react@${sdkManifest.version}`];
const RELEASE_HREF = releaseDate ? `/docs/changelog/${releaseDate}` : "/docs/changelog";

export function Hero() {
  return (
    <section
      className="cy-band-light"
      data-screen-label="Hero"
      style={{
        position: "relative",
        zIndex: "2",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        background: "light-dark(rgb(248, 249, 250), #15171a)",
      }}
    >
      {" "}
      <div
        style={{
          position: "relative",
          width: "100%",
          maxWidth: "1152px",
          padding: "var(--cy-section-y) var(--cy-space-gutter) var(--cy-space-32)",
          boxSizing: "border-box",
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-start",
        }}
      >
        {" "}
        <div
          data-globe-mount="1"
          aria-hidden="true"
          style={{
            position: "absolute",
            right: "-30%",
            top: "-12%",
            width: "min(940px, 78vw)",
            height: "min(940px, 78vw)",
            zIndex: "-1",
            pointerEvents: "none",
          }}
        />{" "}
        <div
          style={{
            position: "fixed",
            left: "0px",
            top: "0px",
            zIndex: "40",
            opacity: "0",
            transform: "translate(-50%, -140%)",
            pointerEvents: "none",
            transition: "opacity 0.18s",
            padding: "var(--cy-space-4) var(--cy-space-8)",
            background: "rgba(8, 9, 11, 0.92)",
            border: "1px solid var(--cy-border)",
            boxShadow: "rgba(0, 0, 0, 0.4) 0px 8px 24px",
            whiteSpace: "nowrap",
            display: "flex",
            flexDirection: "row",
            gap: "var(--cy-space-8)",
            alignItems: "center",
          }}
        >
          {" "}
          <span
            style={{
              width: "6px",
              height: "6px",
              borderRadius: "50%",
              background: "var(--cy-accent)",
            }}
          />{" "}
          <span
            style={{
              fontFamily: '"Geist Mono", ui-monospace, Menlo, monospace',
              fontSize: "11px",
              color: "var(--cy-fg)",
            }}
          />{" "}
          <span
            style={{
              fontFamily: '"Geist Mono", ui-monospace, Menlo, monospace',
              fontSize: "11px",
              color: "var(--cy-accent)",
            }}
          />{" "}
        </div>{" "}
        <a
          href={RELEASE_HREF}
          className="scp4"
          style={{
            display: "inline-flex",
            flexDirection: "row",
            alignItems: "center",
            gap: "var(--cy-space-8)",
            padding: "6px 10px 6px 14px",
            borderRadius: "10px",
            border: "1px solid rgb(93, 210, 216)",
            background: "light-dark(rgb(189, 244, 246), #0a3c44)",
            textDecoration: "none",
            transition: "background 0.15s, border-color 0.15s",
          }}
        >
          {" "}
          <span
            style={{
              fontFamily: '"Geist Mono", ui-monospace, Menlo, monospace',
              fontWeight: "700",
              fontSize: "9px",
              lineHeight: "12px",
              letterSpacing: "1px",
              textTransform: "uppercase",
              color: "light-dark(rgb(14, 70, 72), #94dce9)",
            }}
          >
            {"New"}
          </span>{" "}
          <span
            style={{
              fontFamily: 'Inter, -apple-system, "Segoe UI", sans-serif',
              fontWeight: "500",
              fontSize: "12px",
              lineHeight: "16px",
              color: "light-dark(rgb(14, 70, 72), #94dce9)",
            }}
          >
            {/* Read from the package rather than typed here: the design's placeholder claimed a
              version and an integration count that were both wrong, and any number written by
              hand goes stale on the next release. */}
            {`@cookieyes/react ${sdkManifest.version} is out`}
          </span>{" "}
          <svg
            width="12"
            height="12"
            viewBox="0 0 16 16"
            fill="none"
            style={{ flexShrink: "0", color: "light-dark(rgb(14, 70, 72), #94dce9)" }}
          >
            <path
              d="M6 4l4 4-4 4"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>{" "}
        </a>{" "}
        <h1
          style={{
            margin: "var(--cy-space-16) 0 var(--cy-space-28)",
            // 600, not the design's 560: "Cookie" in the H1 (SEO) makes the second line
            // wide enough that the caret would otherwise wrap onto a line of its own.
            maxWidth: "600px",
            fontFamily: "Poppins, Inter, sans-serif",
            fontWeight: "500",
            fontSize: "3.5rem",
            lineHeight: "60.48px",
            letterSpacing: "-1.4px",
            color: "var(--cy-fg)",
            whiteSpace: "pre-line",
          }}
        >
          {"Cookie consent that\nships in your bundle."}
          <span
            data-hero-caret=""
            aria-hidden="true"
            style={{
              display: "inline-block",
              width: "4px",
              height: "0.74em",
              marginLeft: "10px",
              borderRadius: "1px",
              background: "var(--cy-accent)",
              verticalAlign: "-0.03em",
              animation: "1.1s steps(1) 0s infinite normal none running cyCursor",
            }}
          />
        </h1>{" "}
        <p
          style={{
            margin: "0px",
            padding: "var(--cy-space-4) 0 var(--cy-space-20)",
            maxWidth: "480px",
            fontFamily: 'Inter, -apple-system, "Segoe UI", sans-serif',
            fontWeight: "400",
            fontSize: "1.125rem",
            lineHeight: "29.25px",
            color: "var(--cy-muted)",
          }}
        >
          {
            "Open-source cookie consent SDK for React and Next.js. Manage consent in code, control when third-party tools load, and keep everything in your frontend."
          }
        </p>{" "}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            padding: "0 0 var(--cy-space-32)",
            alignItems: "flex-start",
            width: "100%",
            maxWidth: "480px",
          }}
        >
          <AgentInstallPill />
          <QuickstartByline />
          <div className="cy-hero-quick" data-hero-tiles="">
            <p className="cy-hero-quick-label">Or follow a quickstart</p>
            <nav className="cy-hero-strip" aria-label="Quickstarts">
              {QUICKSTARTS.map((framework) => (
                <a key={framework} href={`/docs/${framework}/getting-started/installation`}>
                  <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
                    <path d={PATHS[framework]} fill="currentColor" />
                  </svg>
                  {FRAMEWORK_LABEL[framework]}
                </a>
              ))}
            </nav>
            <a href="/docs" className="cy-hero-all">
              All frameworks
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M5 12h14" />
                <path d="m13 6 6 6-6 6" />
              </svg>
            </a>
          </div>
          <ul className="cy-hero-proof" data-rsp="proof-row" aria-label="Package facts">
            <li>
              <a
                href="https://github.com/cookieyes/cookieyes/blob/main/LICENSE"
                target="_blank"
                rel="noopener"
                title="Read the Apache 2.0 licence on GitHub"
              >
                Apache 2.0 licence
              </a>
            </li>
            <li>
              <a href="/docs/react/getting-started/installation" title={`The banner, ${SIZE_BASIS}`}>
                {`${BANNER_SIZE} gzip`}
              </a>
            </li>
            <li>
              <a
                href="https://www.npmjs.com/package/@cookieyes/core"
                target="_blank"
                rel="noopener"
                title="@cookieyes/core on npm"
              >
                Zero-dependency core
              </a>
            </li>
            <li>No account</li>
          </ul>
        </div>{" "}
      </div>{" "}
    </section>
  );
}
