import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { type ConsentSnapshot, resolveCategories, serializeCookie } from "@cookieyes/core";
import { type Browser, chromium, type Page } from "playwright";
import { afterAll, beforeAll, describe, expect, inject, it } from "vitest";

/**
 * The fixture app in Chromium: hydration without a warning for each kind of visitor, client
 * navigation, an `ssr: false` route, consent gating through the components this package
 * re-exports, and the DevTools panel. The fixture's region map sends a California visitor to CCPA
 * and everyone else to GDPR.
 */

const productionUrl = inject("productionUrl");
const devUrl = inject("devUrl");
const here = dirname(fileURLToPath(import.meta.url));
const clientAssets = join(here, "..", "..", "test", "fixtures", "basic", "dist", "client");
const THIRD_PARTY = "https://third-party.example";
const CALIFORNIA = { "x-vercel-ip-country": "US", "x-vercel-ip-country-region": "CA" };

type Visitor = { name: string; headers?: Record<string, string>; returning?: boolean };

const VISITORS: Visitor[] = [
  { name: "a first-time GDPR visitor" },
  { name: "a returning visitor", returning: true },
  { name: "a CCPA visitor", headers: CALIFORNIA },
];

/** The cookie value a returning, decided GDPR visitor carries, written by core's serializer. */
function returningConsent(): string {
  const resolved = resolveCategories();
  const categories: Record<string, boolean> = {};
  for (const id of resolved.ids) categories[id] = true;
  const snapshot: ConsentSnapshot = {
    consentId: "returning-visitor",
    hasActed: true,
    categories,
    regulation: "GDPR",
    lastRenewed: 1_700_000_000_000,
    taxonomyHash: resolved.taxonomyHash,
  };
  return encodeURIComponent(serializeCookie(snapshot));
}

let browser: Browser;

beforeAll(async () => {
  browser = await chromium.launch();
});

afterAll(async () => {
  await browser?.close();
});

/**
 * Loads a page as the visitor. Collects console errors and warnings, uncaught errors, failed
 * module or asset requests, the requests to the third-party host, and the fetch and XHR requests
 * the page made.
 */
async function load(baseUrl: string, visitor: Visitor, path = "/") {
  const context = await browser.newContext({ extraHTTPHeaders: visitor.headers ?? {} });
  if (visitor.returning) {
    await context.addCookies([
      { name: "cookieyes-consent", value: returningConsent(), url: baseUrl },
    ]);
  }
  const thirdParty: string[] = [];
  await context.route(`${THIRD_PARTY}/**`, (route) => {
    const url = route.request().url();
    thirdParty.push(url);
    return url.endsWith(".js")
      ? route.fulfill({
          contentType: "text/javascript",
          body: "window.fixtureAnalytics = { running: true };",
        })
      : route.fulfill({ contentType: "text/html", body: "<p>third party</p>" });
  });
  const page = await context.newPage();
  const messages: string[] = [];
  const dataRequests: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error" || m.type() === "warning") messages.push(m.text());
  });
  page.on("pageerror", (error) => messages.push(error.message));
  page.on("requestfailed", (request) => messages.push(`request failed: ${request.url()}`));
  page.on("response", (response) => {
    if (response.status() >= 400 && !response.url().endsWith("/favicon.ico")) {
      messages.push(`HTTP ${response.status()}: ${response.url()}`);
    }
  });
  page.on("request", (request) => {
    if (["fetch", "xhr"].includes(request.resourceType())) dataRequests.push(request.url());
  });
  await page.goto(`${baseUrl}${path}`, { waitUntil: "networkidle" });
  return { page, messages, thirdParty, dataRequests, close: () => context.close() };
}

/** Marks the document, so a later check can tell whether the page was reloaded. */
async function markDocument(page: Page): Promise<void> {
  await page.evaluate(() => {
    (window as unknown as { fixtureMark?: boolean }).fixtureMark = true;
  });
}

async function stillSameDocument(page: Page): Promise<boolean> {
  return page.evaluate(() => (window as unknown as { fixtureMark?: boolean }).fixtureMark === true);
}

async function analyticsRunning(page: Page): Promise<boolean | undefined> {
  return page.evaluate(
    () =>
      (window as unknown as { fixtureAnalytics?: { running: boolean } }).fixtureAnalytics?.running,
  );
}

describe.each([
  ["a production build", productionUrl],
  ["the dev server", devUrl],
])("hydration in %s", (_name, baseUrl) => {
  it("catches a mismatch: the control renders other text in the browser", async () => {
    const { messages, close } = await load(baseUrl, VISITORS[0] as Visitor, "/?mismatch");
    expect(messages.length).toBeGreaterThan(0);
    await close();
  });

  for (const visitor of VISITORS) {
    it(`logs no error, warning or hydration warning for ${visitor.name}`, async () => {
      const { page, messages, close } = await load(baseUrl, visitor);
      expect(messages).toEqual([]);
      const bannerShown = (await page.locator('[data-cy-part="banner"]').count()) > 0;
      expect(bannerShown).toBe(!visitor.returning);
      await close();
    });
  }
});

describe("the banner on the dev server", () => {
  it("hides on accepting, so the hydrated page is interactive", async () => {
    const { page, messages, close } = await load(devUrl, VISITORS[0] as Visitor);
    await page.locator('[data-cy-part="accept-all"]').click();
    await page.locator('[data-cy-part="banner"]').waitFor({ state: "detached" });
    expect(messages).toEqual([]);
    await close();
  });
});

describe("client navigation", () => {
  it("makes no consent request going from Home to About", async () => {
    const { page, messages, dataRequests, close } = await load(
      productionUrl,
      VISITORS[0] as Visitor,
    );
    const before = dataRequests.length;
    await page.getByRole("link", { name: "About" }).click();
    await page.waitForSelector("h1:text('about')");
    await page.waitForLoadState("networkidle");
    expect(dataRequests.slice(before).filter((url) => /consent/i.test(url))).toEqual([]);
    expect(await page.locator('[data-cy-part="banner"]').count()).toBe(1);
    expect(messages).toEqual([]);
    await close();
  });
});

describe("an ssr: false route", () => {
  it("shows the banner to a new visitor without a fetch or XHR first", async () => {
    const { page, messages, dataRequests, close } = await load(
      productionUrl,
      VISITORS[0] as Visitor,
      "/spa",
    );
    await page.waitForSelector('[data-cy-part="banner"]');
    expect(dataRequests).toEqual([]);
    expect(messages).toEqual([]);
    await close();
  });
});

describe("consent gating through the adapter", () => {
  it("loads no third-party script or frame under GDPR before the visitor chooses", async () => {
    const { page, thirdParty, messages, close } = await load(
      productionUrl,
      VISITORS[0] as Visitor,
      "/gating",
    );
    expect(thirdParty).toEqual([]);
    expect(await page.locator(`iframe[src^="${THIRD_PARTY}"]`).count()).toBe(0);
    expect(await page.locator("#frame-placeholder").count()).toBe(1);
    expect(await analyticsRunning(page)).toBeUndefined();
    expect(messages).toEqual([]);
    await close();
  });

  it("loads the gated script and frame on accepting, without a reload", async () => {
    const { page, thirdParty, close } = await load(
      productionUrl,
      VISITORS[0] as Visitor,
      "/gating",
    );
    await markDocument(page);
    await page.locator('[data-cy-part="accept-all"]').click();
    await page.waitForSelector(`iframe[src="${THIRD_PARTY}/frame.html"]`);
    await page.waitForFunction(
      () => (window as unknown as { fixtureAnalytics?: unknown }).fixtureAnalytics !== undefined,
    );
    expect(thirdParty).toEqual(
      expect.arrayContaining([`${THIRD_PARTY}/analytics.js`, `${THIRD_PARTY}/frame.html`]),
    );
    expect(await stillSameDocument(page)).toBe(true);
    await close();
  });

  it("stops a stoppable tool in place, and asks for a reload only for one that cannot stop", async () => {
    const { page, close } = await load(productionUrl, VISITORS[0] as Visitor, "/gating");
    await page.locator('[data-cy-part="accept-all"]').click();
    await page.waitForFunction(
      () => (window as unknown as { fixtureAnalytics?: unknown }).fixtureAnalytics !== undefined,
    );
    await markDocument(page);
    const notice = page.locator('[data-cy-part="reload-notice"]');

    await page.getByRole("button", { name: "Withdraw analytics" }).click();
    await page.waitForFunction(
      () =>
        (window as unknown as { fixtureAnalytics?: { running: boolean } }).fixtureAnalytics
          ?.running === false,
    );
    expect(await notice.count()).toBe(0);
    expect(await stillSameDocument(page)).toBe(true);

    await page.getByRole("button", { name: "Withdraw advertising" }).click();
    await notice.waitFor();
    expect(await stillSameDocument(page)).toBe(true);
    await close();
  });
});

describe("the DevTools panel", () => {
  it("opens in the fixture on the dev server", async () => {
    const { page, messages, close } = await load(devUrl, VISITORS[1] as Visitor);
    await page.getByRole("button", { name: "Open CookieYes devtools" }).click();
    await page.getByRole("tablist", { name: "CookieYes devtools" }).waitFor();
    expect(messages).toEqual([]);
    await close();
  });

  it("is absent from the production build", async () => {
    const files = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
        entry.isDirectory() ? files(join(dir, entry.name)) : [join(dir, entry.name)],
      );
    const bundle = files(clientAssets)
      .filter((file) => /\.(js|css)$/.test(file))
      .map((file) => readFileSync(file, "utf8"))
      .join("\n");
    // A positive control: the scan reads the real bundle, which holds the banner.
    expect(bundle).toContain("cy-banner");
    expect(bundle).not.toContain("CookieYes devtools");
    expect(bundle).not.toContain("cyd-");
  });

  it("does not load on the production server", async () => {
    const { page, close } = await load(productionUrl, VISITORS[1] as Visitor);
    expect(await page.getByRole("button", { name: "Open CookieYes devtools" }).count()).toBe(0);
    await close();
  });
});
