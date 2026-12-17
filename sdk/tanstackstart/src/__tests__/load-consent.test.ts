import { describe, expect, it, vi } from "vitest";

const router = { shell: false, prerendering: false };

vi.mock("@tanstack/react-start", () => ({
  getRouterInstance: async () => ({
    isShell: () => router.shell,
    options: { isPrerendering: router.prerendering },
  }),
  createIsomorphicFn: () => ({
    server: (fn: (...args: unknown[]) => unknown) => ({ client: () => fn }),
  }),
}));
vi.mock("@tanstack/react-start/server", () => ({
  getRequest: () => new Request("http://localhost/", { headers: { "x-vercel-ip-country": "FR" } }),
}));

const { loadConsent } = await import("../load-consent.js");

describe("loadConsent", () => {
  it("returns the current request's state under `consent`", async () => {
    const { consent } = await loadConsent({ mode: "cookie-only", regulation: "GDPR" });
    expect(consent).toMatchObject({ read: true, initialConsent: null, region: "FR" });
  });

  it("returns an unread state while prerendering or rendering the SPA shell", async () => {
    router.prerendering = true;
    expect((await loadConsent({ mode: "cookie-only", regulation: "GDPR" })).consent.read).toBe(
      false,
    );
    router.prerendering = false;
    router.shell = true;
    expect((await loadConsent({ mode: "cookie-only", regulation: "GDPR" })).consent.read).toBe(
      false,
    );
    router.shell = false;
  });
});
