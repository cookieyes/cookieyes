// Ported from the landing design's "05 Built to last" section.
// Markup mirrors the design file; change the design and re-port rather than diverging here.
//
// The deliberate divergences: the bundle size is read from the measurement
// (src/lib/bundle-size.ts) and the version from the SDK's manifest, rather than
// copied from the design file. The release count, the activity grid and the growth
// line come from the dated release record (src/lib/project-health.ts), not from the design.
import { BANNER_SIZE, SIZE_BASIS } from "@/lib/bundle-size";
import {
  activityOpacity,
  formatMonthYear,
  growthPath,
  releaseActivity,
  summarizeReleases,
} from "@/lib/project-health";
import releaseDates from "../../../../../tools/changelog/release-dates.json";
import sdkManifest from "../../../../../sdk/react/package.json";

const HEAT_DAYS = 98;
const SPARK_WIDTH = 260;
const SPARK_HEIGHT = 64;

export function BuiltToLast() {
  const summary = summarizeReleases(releaseDates);
  const activity = releaseActivity(releaseDates, summary.latest, HEAT_DAYS);
  const busiest = Math.max(...activity.map((cell) => cell.count));
  const growth = growthPath(releaseDates, SPARK_WIDTH, SPARK_HEIGHT);
  return (
    <section
      className="cy-band-light section--beveled"
      data-screen-label="05 Built to last"
      style={{
        position: "relative",
        zIndex: "1",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        background: "light-dark(rgb(248, 249, 250), #15171a)",
      }}
    >
      {" "}
      <div
        aria-hidden="true"
        data-fx="1"
        style={{
          opacity: "1 !important",
          transition: "opacity 0.9s, transform 1.2s cubic-bezier(0.22, 1, 0.36, 1)",
          position: "absolute",
          top: "0px",
          left: "50%",
          width: "calc(100% - var(--cy-space-gutter) * 2)",
          maxWidth: "1104px",
          height: "1px",
          pointerEvents: "none",
          transform: "translateX(-50%) scaleX(1) !important",
          transformOrigin: "right center",
          background:
            "linear-gradient(270deg, rgba(var(--cy-line-rgb),0.5) 0%, rgba(var(--cy-line-rgb),0.12) 30%, rgba(var(--cy-line-rgb),0) 70%)",
        }}
      />{" "}
      <div
        aria-hidden="true"
        data-fx="1"
        style={{
          opacity: "1 !important",
          transition: "opacity 0.9s, transform 1.2s cubic-bezier(0.22, 1, 0.36, 1)",
          position: "absolute",
          top: "0px",
          left: "min(100% - 25px, 50% + 551px)",
          width: "1px",
          height: "320px",
          pointerEvents: "none",
          transform: "scaleY(1) !important",
          transformOrigin: "center top",
          background:
            "linear-gradient(180deg, rgba(var(--cy-line-rgb),0.55) 0%, rgba(var(--cy-line-rgb),0) 100%)",
        }}
      />{" "}
      <div
        style={{
          position: "relative",
          width: "100%",
          maxWidth: "1152px",
          padding: "var(--cy-section-y) var(--cy-space-gutter)",
          boxSizing: "border-box",
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-start",
        }}
      >
        {" "}
        <canvas
          aria-hidden="true"
          style={{
            position: "absolute",
            left: "0px",
            top: "20px",
            width: "760px",
            maxWidth: "100%",
            height: "280px",
            zIndex: "-1",
            pointerEvents: "none",
          }}
          width="760"
          height="280"
        />{" "}
        <canvas
          data-deco="hot"
          aria-hidden="true"
          style={{
            position: "absolute",
            right: "24px",
            top: "36px",
            width: "760px",
            height: "250px",
            zIndex: "-1",
            pointerEvents: "none",
          }}
        />{" "}
        <div
          data-rsp="btl-split"
          data-rv-split=""
          style={{
            width: "100%",
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "var(--cy-space-48)",
            alignItems: "stretch",
          }}
        >
          {" "}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-start",
              minWidth: "0px",
            }}
          >
            {" "}
            <h2
              style={{
                margin: "0px",
                fontFamily: "Poppins, Inter, sans-serif",
                fontWeight: "500",
                fontSize: "1.875rem",
                lineHeight: "36px",
                letterSpacing: "-0.75px",
                color: "var(--cy-fg)",
              }}
            >
              {"Built to last"}
            </h2>{" "}
            <p
              className="cy-section-intro"
              style={{
                margin: "var(--cy-space-8) 0 0",
                fontFamily: 'Inter, -apple-system, "Segoe UI", sans-serif',
                fontWeight: "400",
                fontSize: "0.875rem",
                lineHeight: "20px",
                color: "var(--cy-muted)",
              }}
            >
              {"Before you add a dependency, you want to know it will still be there."}
            </p>{" "}
            <div
              data-btl-rows=""
              style={{
                width: "100%",
                marginTop: "var(--cy-space-32)",
                display: "flex",
                flexDirection: "column",
              }}
            >
              {" "}
              <div
                style={{
                  width: "100%",
                  borderTop: "1px solid var(--cy-border)",
                  padding: "var(--cy-space-20) 0",
                  display: "grid",
                  gridTemplateColumns: "150px 1fr",
                  gap: "var(--cy-space-24)",
                  alignItems: "baseline",
                }}
              >
                {" "}
                <span
                  style={{
                    fontFamily: '"Geist Mono", ui-monospace, Menlo, monospace',
                    fontWeight: "600",
                    fontSize: "1.5rem",
                    lineHeight: "30px",
                    color: "var(--cy-ok)",
                    whiteSpace: "nowrap",
                  }}
                >
                  {"Apache-2.0"}
                </span>{" "}
                <span
                  style={{
                    fontFamily: 'Inter, -apple-system, "Segoe UI", sans-serif',
                    fontWeight: "400",
                    fontSize: "0.8125rem",
                    lineHeight: "19.5px",
                    color: "var(--cy-muted)",
                    textWrap: "pretty",
                  }}
                >
                  {"Own it, fork it, keep it forever. "}
                  <a
                    href="https://github.com/cookieyes/cookieyes"
                    className="scpe"
                    style={{
                      fontSize: "0.875rem",
                      color: "var(--cy-fg)",
                      fontWeight: "500",
                      textDecoration: "underline",
                      textUnderlineOffset: "3px",
                    }}
                  >
                    {"Public on GitHub ↗"}
                  </a>
                </span>{" "}
              </div>{" "}
              <div
                style={{
                  width: "100%",
                  borderTop: "1px solid var(--cy-border)",
                  padding: "var(--cy-space-20) 0",
                  display: "grid",
                  gridTemplateColumns: "150px 1fr",
                  gap: "var(--cy-space-24)",
                  alignItems: "baseline",
                }}
              >
                {" "}
                <span
                  style={{
                    fontFamily: '"Geist Mono", ui-monospace, Menlo, monospace',
                    fontWeight: "600",
                    fontSize: "1.5rem",
                    lineHeight: "30px",
                    color: "var(--cy-accent)",
                    whiteSpace: "nowrap",
                  }}
                >
                  {`${BANNER_SIZE} gz`}
                </span>{" "}
                <span
                  style={{
                    fontFamily: 'Inter, -apple-system, "Segoe UI", sans-serif',
                    fontWeight: "400",
                    fontSize: "0.8125rem",
                    lineHeight: "19.5px",
                    color: "var(--cy-muted)",
                    textWrap: "pretty",
                  }}
                >
                  {`The whole banner, ${SIZE_BASIS}. The core underneath has zero runtime dependencies.`}
                </span>{" "}
              </div>{" "}
              <div
                style={{
                  width: "100%",
                  borderTop: "1px solid var(--cy-border)",
                  borderBottom: "1px solid var(--cy-border)",
                  padding: "var(--cy-space-20) 0",
                  display: "grid",
                  gridTemplateColumns: "150px 1fr",
                  gap: "var(--cy-space-24)",
                  alignItems: "baseline",
                }}
              >
                {" "}
                <span
                  style={{
                    fontFamily: '"Geist Mono", ui-monospace, Menlo, monospace',
                    fontWeight: "600",
                    fontSize: "1.5rem",
                    lineHeight: "30px",
                    color: "var(--cy-const)",
                    whiteSpace: "nowrap",
                  }}
                >
                  {`since ${summary.first.slice(0, 4)}`}
                </span>{" "}
                <span
                  style={{
                    fontFamily: 'Inter, -apple-system, "Segoe UI", sans-serif',
                    fontWeight: "400",
                    fontSize: "0.8125rem",
                    lineHeight: "19.5px",
                    color: "var(--cy-muted)",
                    textWrap: "pretty",
                  }}
                >
                  {`${summary.releases} releases of ${summary.packages} packages on npm since ${formatMonthYear(summary.first)}. Maintained by CookieYes.`}
                </span>{" "}
              </div>{" "}
            </div>{" "}
          </div>{" "}
          <div
            className="cy-fwbox"
            style={{
              background: "var(--cy-surface)",
              border: "1px solid var(--cy-border)",
              padding: "var(--cy-card-padding)",
              boxSizing: "border-box",
              position: "relative",
              overflow: "hidden",
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-start",
              justifyContent: "space-between",
              minWidth: "0px",
              height: "100%",
            }}
          >
            {" "}
            <canvas
              data-fwc="63,185,80"
              aria-hidden="true"
              style={{
                position: "absolute",
                inset: "0px",
                width: "100%",
                height: "100%",
                pointerEvents: "none",
              }}
            />{" "}
            <div
              style={{
                width: "100%",
                display: "flex",
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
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
                  color: "rgba(var(--cy-muted-rgb),0.5)",
                  textTransform: "uppercase",
                }}
              >
                {"Project health"}
              </span>{" "}
              <span
                style={{
                  display: "inline-flex",
                  flexDirection: "row",
                  alignItems: "center",
                  gap: "var(--cy-space-8)",
                }}
              >
                <span
                  style={{
                    width: "6px",
                    height: "6px",
                    borderRadius: "50%",
                    background: "var(--cy-ok)",
                    animation: "6s ease 0s infinite normal none running cyLivePulse",
                  }}
                />
                <span
                  style={{
                    fontFamily: '"Geist Mono", ui-monospace, Menlo, monospace',
                    fontWeight: "600",
                    fontSize: "0.8125rem",
                    lineHeight: "18px",
                    color: "var(--cy-const)",
                  }}
                >
                  {`v${sdkManifest.version}`}
                </span>
                <span
                  style={{
                    fontFamily: '"Geist Mono", ui-monospace, Menlo, monospace',
                    fontSize: "10px",
                    lineHeight: "18px",
                    color: "var(--cy-muted)",
                  }}
                >
                  {"latest release"}
                </span>
              </span>{" "}
            </div>{" "}
            <div
              style={{
                width: "100%",
                marginTop: "var(--cy-space-20)",
                display: "flex",
                flexDirection: "column",
                gap: "var(--cy-space-8)",
              }}
            >
              {" "}
              <div
                data-btl-heat=""
                role="img"
                aria-label={`Releases per day over ${HEAT_DAYS} days to ${summary.latest}: ${activity.reduce((total, cell) => total + cell.count, 0)} in total`}
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(11px, 1fr))",
                  gap: "4px",
                  width: "100%",
                }}
              >
                {activity.map((cell) => (
                  <span
                    key={cell.date}
                    title={`${cell.date}: ${cell.count} ${cell.count === 1 ? "release" : "releases"}`}
                    style={{
                      aspectRatio: "1 / 1",
                      background: `rgba(var(--cy-live-rgb), ${activityOpacity(cell.count, busiest)})`,
                    }}
                  />
                ))}
              </div>{" "}
              <span
                style={{
                  fontFamily: '"Geist Mono", ui-monospace, Menlo, monospace',
                  fontSize: "9px",
                  lineHeight: "13px",
                  color: "rgba(var(--cy-muted-rgb),0.6)",
                }}
              >
                {`releases per day · ${HEAT_DAYS} days to ${summary.latest}`}
              </span>{" "}
            </div>{" "}
            <div style={{ width: "100%", paddingTop: "var(--cy-space-20)" }}>
              {" "}
              <svg
                data-btl-spark=""
                role="img"
                aria-label={`Releases over time: ${summary.releases} across ${summary.packages} packages`}
                viewBox={`0 0 ${SPARK_WIDTH} ${SPARK_HEIGHT}`}
                preserveAspectRatio="none"
                style={{ display: "block", width: "100%", height: "72px" }}
              >
                {" "}
                <defs>
                  <linearGradient id="cyGrowFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" style={{ stopColor: "rgba(var(--cy-accent-rgb),0.26)" }} />
                    <stop offset="100%" style={{ stopColor: "rgba(var(--cy-accent-rgb),0)" }} />
                  </linearGradient>
                </defs>{" "}
                <path
                  d={growth.area}
                  style={{ fill: 'url("#cyGrowFill")' }}
                />{" "}
                <path
                  d={growth.line}
                  vectorEffect="non-scaling-stroke"
                  style={{ fill: "none", stroke: "var(--cy-accent)", strokeWidth: "1.5" }}
                />{" "}
                <circle
                  data-btl-dot=""
                  cx={growth.end.x - 6}
                  cy={growth.end.y}
                  r="8"
                  style={{ fill: "rgba(var(--cy-accent-rgb),0.16)" }}
                />{" "}
                <circle
                  data-btl-dot=""
                  cx={growth.end.x - 6}
                  cy={growth.end.y}
                  r="3"
                  style={{ fill: "var(--cy-accent)" }}
                />{" "}
              </svg>{" "}
              <div
                style={{
                  marginTop: "var(--cy-space-4)",
                  display: "flex",
                  flexDirection: "row",
                  justifyContent: "space-between",
                  fontFamily: '"Geist Mono", ui-monospace, Menlo, monospace',
                  fontSize: "9px",
                  lineHeight: "13px",
                  color: "rgba(var(--cy-muted-rgb),0.6)",
                }}
              >
                <span>{`${summary.first} · first release`}</span>
                <span style={{ color: "var(--cy-accent-dim)" }}>{`${summary.releases} releases`}</span>
              </div>{" "}
            </div>{" "}
          </div>{" "}
        </div>{" "}
      </div>{" "}
    </section>
  );
}
