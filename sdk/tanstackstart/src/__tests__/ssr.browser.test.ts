import { type ConsentSnapshot, resolveCategories, serializeCookie } from "@cookieyes/core";
import { describe, expect, inject, it } from "vitest";

/**
 * The package's guarantees, checked against a real TanStack Start app in a production build and on
 * the dev server: what the server HTML holds for each kind of visitor. The fixture's region map
 * sends a California visitor to CCPA and everyone else, including a visitor with no region
 * header, to GDPR.
 */

const productionUrl = inject("productionUrl");
const devUrl = inject("devUrl");
const CALIFORNIA = { "x-vercel-ip-country": "US", "x-vercel-ip-country-region": "CA" };

/** The cookie a returning, decided GDPR visitor carries, written by core's own serializer. */
function returningVisitorCookie(consentId = "returning-visitor"): string {
  const resolved = resolveCategories();
  const categories: Record<string, boolean> = {};
  for (const id of resolved.ids) categories[id] = true;
  const snapshot: ConsentSnapshot = {
    consentId,
    hasActed: true,
    categories,
    regulation: "GDPR",
    lastRenewed: 1_700_000_000_000,
    taxonomyHash: resolved.taxonomyHash,
  };
  return `cookieyes-consent=${encodeURIComponent(serializeCookie(snapshot))}`;
}

async function html(baseUrl: string, headers: Record<string, string> = {}, path = "/") {
  const response = await fetch(`${baseUrl}${path}`, { headers });
  expect(response.status).toBe(200);
  return response.text();
}

describe.each([
  ["a production build", productionUrl],
  ["the dev server", devUrl],
])("server HTML in %s", (_name, baseUrl) => {
  it("holds the banner for a first-time visitor", async () => {
    expect(await html(baseUrl)).toContain('data-cy-part="banner"');
  });

  it("holds no banner for a visitor with a saved decision", async () => {
    const page = await html(baseUrl, { cookie: returningVisitorCookie() });
    expect(page).toContain("<h1>Home</h1>");
    expect(page).not.toContain('data-cy-part="banner"');
  });

  it("holds the CCPA opt-out notice for a visitor the Vercel headers place in California", async () => {
    const page = await html(baseUrl, CALIFORNIA);
    expect(page).toContain("Do Not Sell");
    expect(page).not.toContain('data-cy-part="reject-all"');
  });

  it("holds the GDPR banner for a visitor the Cloudflare header places in Germany", async () => {
    const page = await html(baseUrl, { "cf-ipcountry": "DE" });
    expect(page).toContain('data-cy-part="reject-all"');
    expect(page).not.toContain("Do Not Sell");
  });

  it("holds the fallback regulation's banner when no region header is sent", async () => {
    const page = await html(baseUrl);
    expect(page).toContain('data-cy-part="reject-all"');
    expect(page).not.toContain("Do Not Sell");
  });

  it("gives each of many concurrent requests only its own consent state", async () => {
    const visitors = Array.from({ length: 20 }, (_, i) =>
      i % 2 ? { cookie: returningVisitorCookie(`visitor-${i}`) } : {},
    );
    const pages = await Promise.all(visitors.map((headers) => html(baseUrl, headers)));
    pages.forEach((page, i) => {
      expect(page.includes('data-cy-part="banner"')).toBe(i % 2 === 0);
      for (let other = 1; other < pages.length; other += 2) {
        expect(page.includes(`"visitor-${other}"`)).toBe(other === i);
      }
    });
  });

  it("sends the same response headers as the app without the package", async () => {
    for (const headers of [{}, { cookie: returningVisitorCookie() }, CALIFORNIA]) {
      const names = async (path: string) => {
        const response = await fetch(`${baseUrl}${path}`, { headers });
        await response.text();
        return (
          [...response.headers]
            .filter(([name]) => !["date", "content-length", "etag"].includes(name))
            // The fixture's policy carries a fresh nonce on every response.
            .map(([name, value]) => [name, value.replace(/'nonce-[^']+'/g, "'nonce'")])
            .sort()
        );
      };
      expect(await names("/")).toEqual(await names("/without"));
    }
  });

  it("keeps an ssr: false render free of the visitor's consent", async () => {
    const page = await html(baseUrl, { cookie: returningVisitorCookie(), ...CALIFORNIA }, "/spa");
    expect(page).not.toContain("returning-visitor");
    expect(page).not.toContain("data-cy-part");
  });
});

describe("the DevTools region cookie", () => {
  const forced = { cookie: "__cyd_region=US-CA", "cf-ipcountry": "DE" };

  it("changes the banner on the dev server", async () => {
    expect(await html(devUrl, forced)).toContain("Do Not Sell");
  });

  it("is ignored by a production build", async () => {
    const page = await html(productionUrl, forced);
    expect(page).not.toContain("Do Not Sell");
    expect(page).toContain('data-cy-part="reject-all"');
  });
});

describe("a prerendered route", () => {
  // The file the build wrote is what a host serves to every visitor; `vite preview` would render
  // the route again per request instead.
  it("holds no visitor's decision or region, and the banner for a new visitor", () => {
    const page = inject("prerenderedHtml");
    expect(page).toContain('data-cy-part="banner"');
    expect(page).toContain("read:!1");
    expect(page).not.toContain("consentId");
    expect(page).not.toContain("Do Not Sell");
  });
});
