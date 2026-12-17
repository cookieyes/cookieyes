import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { GoogleConsentMode } from "../google-consent-mode.js";

const router = vi.hoisted(() => ({ nonce: undefined as string | undefined }));
vi.mock("@tanstack/react-router", () => ({
  useRouter: () => (router.nonce ? { options: { ssr: { nonce: router.nonce } } } : undefined),
}));

describe("GoogleConsentMode", () => {
  it("renders an inline deny-by-default consent-mode script", () => {
    const html = renderToStaticMarkup(<GoogleConsentMode />);
    expect(html.startsWith("<script>")).toBe(true);
    expect(html).toContain("gtag('consent','default'");
    expect(html).toContain('"analytics_storage":"denied"');
    expect(html).toContain('"security_storage":"granted"');
  });

  it("passes Consent Mode options through", () => {
    const html = renderToStaticMarkup(
      <GoogleConsentMode defaults={{ analytics_storage: "granted" }} waitForUpdate={1000} />,
    );
    expect(html).toContain('"analytics_storage":"granted"');
    expect(html).toContain('"wait_for_update":1000');
  });

  it("carries the nonce set through Start's router, or the one passed in", () => {
    router.nonce = "from-router";
    const render = (props: { nonce?: string } = {}) =>
      renderToStaticMarkup(<GoogleConsentMode {...props} />);
    expect(render()).toMatch(/^<script nonce="from-router">/);
    expect(render({ nonce: "explicit" })).toMatch(/^<script nonce="explicit">/);
    router.nonce = undefined;
  });
});
