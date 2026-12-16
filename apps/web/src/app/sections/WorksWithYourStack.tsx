// Ported from the landing design's "03 Works with your stack" section.
// Markup mirrors the design file; change the design and re-port rather than diverging here.
// The cards, and the category the gate grants, change every few seconds (StackCards); the
// wires and slots they sit in stay as the design draws them.
import { StackCards } from "./StackCards";

export function WorksWithYourStack() {
  return (
    <section
      className="cy-band-light section--beveled"
      data-screen-label="03 Works with your stack"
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
        style={{
          position: "relative",
          width: "100%",
          maxWidth: "1152px",
          padding: "var(--cy-section-y) var(--cy-space-gutter)",
          boxSizing: "border-box",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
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
        <div
          style={{
            width: "100%",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            textAlign: "center",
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
            {"One consent layer for your stack"}
          </h2>{" "}
          <p
            className="cy-section-intro"
            style={{
              margin: "var(--cy-space-8) 0 0",
              maxWidth: "720px",
              fontFamily: 'Inter, -apple-system, "Segoe UI", sans-serif',
              fontWeight: "400",
              fontSize: "0.875rem",
              lineHeight: "20px",
              color: "var(--cy-muted)",
              textWrap: "pretty",
            }}
          >
            {
              "Use consent from your app to control when analytics, ads, and other third-party tools can load."
            }
          </p>{" "}
        </div>{" "}
        <div
          style={{
            width: "100%",
            margin: "var(--cy-space-48) 0 0",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            overflow: "hidden",
          }}
        >
          {" "}
          <div
            data-fit="1024"
            data-fit-wrapper=""
            style={{
              position: "relative",
              width: "1024px",
              height: "420px",
              flexShrink: "0",
              transformOrigin: "center center",
            }}
          >
            {" "}
            <svg
              aria-hidden="true"
              viewBox="0 0 1024 420"
              style={{ position: "absolute", inset: "0px", width: "100%", height: "100%" }}
            >
              {" "}
              <defs>
                {" "}
                <radialGradient id="ccDotGreen" cx="35%" cy="30%" r="85%">
                  <stop offset="0%" stopColor="#8BE9A1" />
                  <stop offset="100%" stopColor="#2E9E44" />
                </radialGradient>{" "}
                <radialGradient id="ccDotGrey" cx="35%" cy="30%" r="85%">
                  <stop offset="0%" stopColor="#F0F2F9" />
                  <stop offset="100%" stopColor="#AEB5CB" />
                </radialGradient>{" "}
              </defs>{" "}
              <path
                data-ill-wire="1"
                d="M 240 124 C 330 124, 350 160, 428 178"
                className="cc-flow"
                style={{
                  fill: "none",
                  stroke: "var(--cy-border)",
                  strokeWidth: "1.5",
                  strokeLinecap: "round",
                  strokeDasharray: "4, 6",
                  animation: "1.1s linear 0s infinite normal none running ccDash",
                }}
              />{" "}
              <path
                data-ill-wire="1"
                d="M 240 244 C 330 244, 350 215, 428 202"
                className="cc-flow"
                style={{
                  fill: "none",
                  stroke: "var(--cy-border)",
                  strokeWidth: "1.5",
                  strokeLinecap: "round",
                  strokeDasharray: "4, 6",
                  animation: "1.1s linear 0s infinite normal none running ccDash",
                }}
              />{" "}
              <path
                d="M 596 172 C 680 150, 690 58, 764 58"
                style={{
                  fill: "none",
                  stroke: "rgba(var(--cy-live-rgb), 0.8)",
                  strokeWidth: "2",
                  strokeLinecap: "round",
                  filter: "drop-shadow(rgba(var(--cy-live-rgb), 0.45) 0px 1px 2px)",
                }}
              />{" "}
              <path
                d="M 596 181 C 680 168, 690 124, 764 124"
                style={{
                  fill: "none",
                  stroke: "rgba(var(--cy-live-rgb), 0.8)",
                  strokeWidth: "2",
                  strokeLinecap: "round",
                  filter: "drop-shadow(rgba(var(--cy-live-rgb), 0.45) 0px 1px 2px)",
                }}
              />{" "}
              <path
                d="M 596 190 L 764 190"
                style={{
                  fill: "none",
                  stroke: "rgba(var(--cy-live-rgb), 0.8)",
                  strokeWidth: "2",
                  strokeLinecap: "round",
                  filter: "drop-shadow(rgba(var(--cy-live-rgb), 0.45) 0px 1px 2px)",
                }}
              />{" "}
              <path
                data-ill-wire="1"
                d="M 596 199 C 680 212, 690 256, 764 256"
                className="cc-flow"
                style={{
                  fill: "none",
                  stroke: "var(--cy-border)",
                  strokeWidth: "1.4",
                  strokeLinecap: "round",
                  strokeDasharray: "4, 6",
                  animation: "1.7s linear 0s infinite normal none running ccDash",
                }}
              />{" "}
              <path
                data-ill-wire="1"
                d="M 596 208 C 680 230, 690 322, 764 322"
                className="cc-flow"
                style={{
                  fill: "none",
                  stroke: "var(--cy-border)",
                  strokeWidth: "1.4",
                  strokeLinecap: "round",
                  strokeDasharray: "4, 6",
                  animation: "1.7s linear 0s infinite normal none running ccDash",
                }}
              />{" "}
              <circle
                cx="764"
                cy="58"
                r="3.5"
                style={{
                  fill: 'url("#ccDotGreen")',
                  filter: "drop-shadow(rgba(var(--cy-live-rgb), 0.5) 0px 1px 2px)",
                }}
              />
              <circle
                cx="764"
                cy="124"
                r="3.5"
                style={{
                  fill: 'url("#ccDotGreen")',
                  filter: "drop-shadow(rgba(var(--cy-live-rgb), 0.5) 0px 1px 2px)",
                }}
              />
              <circle
                cx="764"
                cy="190"
                r="3.5"
                style={{
                  fill: 'url("#ccDotGreen")',
                  filter: "drop-shadow(rgba(var(--cy-live-rgb), 0.5) 0px 1px 2px)",
                }}
              />{" "}
              <circle
                cx="764"
                cy="256"
                r="3.5"
                style={{
                  fill: 'url("#ccDotGrey")',
                  filter: "drop-shadow(rgba(var(--cy-fg-rgb), 0.2) 0px 1px 2px)",
                }}
              />
              <circle
                cx="764"
                cy="322"
                r="3.5"
                style={{
                  fill: 'url("#ccDotGrey")',
                  filter: "drop-shadow(rgba(var(--cy-fg-rgb), 0.2) 0px 1px 2px)",
                }}
              />{" "}
            </svg>{" "}
            <span
              style={{
                position: "absolute",
                left: "40px",
                top: "0px",
                fontFamily: '"Geist Mono", ui-monospace, Menlo, monospace',
                fontSize: "12px",
                letterSpacing: "1px",
                textTransform: "uppercase",
                color: "var(--cy-faint)",
              }}
            >
              {"Your app"}
            </span>{" "}
            <span
              style={{
                position: "absolute",
                left: "768px",
                top: "0px",
                fontFamily: '"Geist Mono", ui-monospace, Menlo, monospace',
                fontSize: "12px",
                letterSpacing: "1px",
                textTransform: "uppercase",
                color: "var(--cy-faint)",
              }}
            >
              {"Loads after consent"}
            </span>{" "}
            <div
              data-gate-glow="1"
              aria-hidden="true"
              style={{
                position: "absolute",
                left: "382px",
                top: "60px",
                width: "260px",
                height: "260px",
                borderRadius: "50%",
                background:
                  "radial-gradient(circle, rgba(206, 224, 255, 0.95) 0%, rgba(206, 224, 255, 0) 70%)",
                animation: "6s ease-in-out 0s infinite normal none running ccPulse",
              }}
            />{" "}
            <div
              data-ill-edge="ring"
              aria-hidden="true"
              style={{
                position: "absolute",
                left: "412px",
                top: "90px",
                width: "200px",
                height: "200px",
                boxSizing: "border-box",
                borderRadius: "50%",
                border: "1.3px dashed rgb(199, 214, 242)",
                animation: "32s linear 0s infinite normal none running ccSpin",
              }}
            />{" "}
            <div
              data-ill-edge="face"
              style={{
                position: "absolute",
                left: "437px",
                top: "115px",
                width: "150px",
                height: "150px",
                borderRadius: "50%",
                border: "1px solid rgb(237, 241, 250)",
                boxSizing: "border-box",
                background: "linear-gradient(var(--cy-ill-card) 0%, var(--cy-surface-2) 100%)",
                boxShadow:
                  "rgba(24, 99, 220, 0.2) 0px 18px 48px, rgba(24, 99, 220, 0.1) 0px 2px 4px, var(--cy-ill-edge) 0px 2px 0px inset, rgba(24, 99, 220, 0.07) 0px -12px 20px inset",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {" "}
              <svg aria-hidden="true" width="52" height="64" viewBox="0 0 65.368 80.858">
                {" "}
                <path
                  transform="translate(0 25.268)"
                  d="M 17.554 0 L 0 0 L 16.05 29.985 L 33.604 29.985 L 17.554 0 Z"
                  fill="var(--cy-logo-mark)"
                />{" "}
                <path
                  transform="translate(15.714 34.196)"
                  d="M 0 20.215 L 0.502 21.057 L 18.056 21.057 L 6.52 0 L 0 20.215 Z"
                  fill="var(--cy-logo-mark-b)"
                />{" "}
                <path
                  transform="translate(16.216 0)"
                  d="M 31.598 0 L 0 55.254 L 17.554 55.254 L 49.152 0 L 31.598 0 Z"
                  fill="var(--cy-logo-mark)"
                />{" "}
                <path
                  transform="translate(16.216 63.507)"
                  d="M 0 0 L 17.053 0 L 17.053 17.351 L 0 17.351 L 0 0 Z"
                  fill="var(--cy-logo-mark)"
                />{" "}
              </svg>{" "}
            </div>{" "}
            <span
              style={{
                position: "absolute",
                left: "437px",
                top: "282px",
                width: "150px",
                textAlign: "center",
                fontFamily: '"Geist Mono", ui-monospace, Menlo, monospace',
                fontSize: "12px",
                letterSpacing: "1px",
                textTransform: "uppercase",
                color: "var(--cy-faint)",
              }}
            >
              {"one consent gate"}
            </span>{" "}
            <StackCards />{" "}
            <span
              style={{
                position: "absolute",
                left: "768px",
                top: "356px",
                fontFamily: "Inter, sans-serif",
                fontSize: "13px",
                lineHeight: "18px",
                color: "var(--cy-faint)",
              }}
            >
              {'"held" = script never loads until this visitor says yes'}
            </span>{" "}
          </div>{" "}
        </div>{" "}
      </div>{" "}
    </section>
  );
}
