import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { type Browser, chromium } from "playwright";
import { afterAll, beforeAll, describe, expect, inject, it } from "vitest";

/**
 * First paint against the fixture's production build: the critical CSS inline and the full sheet
 * deferred, the styles route, the Consent Mode default, streaming, and the page in Chromium under
 * the fixture's strict policy, which admits inline tags by the per-request nonce only.
 */

const baseUrl = inject("productionUrl");
const here = dirname(fileURLToPath(import.meta.url));
const distDir = join(here, "..", "..", "dist");
const fixtureSrc = join(here, "..", "..", "test", "fixtures", "basic", "src");

function nonceOf(response: Response): string {
  const nonce = /'nonce-([^']+)'/.exec(response.headers.get("content-security-policy") ?? "")?.[1];
  expect(nonce).toBeTruthy();
  return nonce as string;
}

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? sourceFiles(join(dir, entry.name)) : [join(dir, entry.name)],
  );
}

let browser: Browser;

beforeAll(async () => {
  browser = await chromium.launch();
});

afterAll(async () => {
  await browser?.close();
});

describe("first-visit server HTML", () => {
  it("inlines the critical CSS and links the full sheet deferred, with no CSS import in the app", async () => {
    const html = await (await fetch(baseUrl)).text();
    const critical = readFileSync(join(distDir, "critical.css"), "utf8");
    expect(html).toMatch(/<style nonce="[^"]+">/);
    expect(html).toContain(`">${critical}</style>`);
    expect(html).toMatch(
      /<link rel="stylesheet" href="\/cookieyes\/styles\.css\?v=\w+" media="print" data-cy-full=""\/>/,
    );
    for (const file of sourceFiles(fixtureSrc)) {
      expect(readFileSync(file, "utf8")).not.toMatch(/import\s+["'][^"']+\.css["']/);
    }
  });

  it("puts the router's nonce on the inline style and the Consent Mode script", async () => {
    const response = await fetch(baseUrl);
    const nonce = nonceOf(response);
    const html = await response.text();
    expect(html).toContain(`<style nonce="${nonce}">:root{`);
    expect(html).toContain(`<script nonce="${nonce}">window.dataLayer`);
  });

  it("sets the Consent Mode default in the head before a Google tag added through head()", async () => {
    const html = await (await fetch(`${baseUrl}/tagged`)).text();
    const head = html.slice(0, html.indexOf("</head>"));
    const consentDefault = head.indexOf("gtag('consent','default'");
    const googleTag = head.indexOf("googletagmanager.com");
    expect(consentDefault).toBeGreaterThan(0);
    expect(googleTag).toBeGreaterThan(consentDefault);
  });

  it("sends the banner in the first streamed chunk while a slow loader is still pending", async () => {
    // A browser's user agent: Start waits for the whole page before sending anything to a bot.
    const response = await fetch(`${baseUrl}/slow`, {
      headers: {
        "user-agent": "Mozilla/5.0 (Macintosh) AppleWebKit/537.36 Chrome/130 Safari/537.36",
      },
    });
    const reader = (response.body as ReadableStream<Uint8Array>).getReader();
    const first = new TextDecoder().decode((await reader.read()).value);
    await reader.cancel();
    expect(first).toContain('data-cy-part="banner"');
    expect(first).toContain("loading");
    expect(first).not.toContain("slow data");
  });
});

describe("the styles route", () => {
  it("serves the full stylesheet, compressed, with an immutable cache header", async () => {
    // The current hash, as <CookieYesStyles /> puts it in ?v=, is the ETag.
    const bare = await fetch(`${baseUrl}/cookieyes/styles.css`);
    expect(bare.headers.get("cache-control")).toBe("public, max-age=300");
    const version = bare.headers.get("etag")?.replace(/"/g, "");
    const response = await fetch(`${baseUrl}/cookieyes/styles.css?v=${version}`, {
      headers: { "accept-encoding": "gzip" },
    });
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("public, max-age=31536000, immutable");
    expect(response.headers.get("content-type")).toBe("text/css; charset=utf-8");
    expect(await response.text()).toBe(readFileSync(join(distDir, "styles.css"), "utf8"));
  });
});

describe("in Chromium under a strict Content-Security-Policy", () => {
  it("styles the banner from the theme in config, with no CSP violation", async () => {
    const context = await browser.newContext();
    const page = await context.newPage();
    const messages: string[] = [];
    page.on("console", (m) => {
      if (m.type() === "error" || m.type() === "warning") messages.push(m.text());
    });
    page.on("pageerror", (error) => messages.push(error.message));
    await page.addInitScript(() => {
      document.addEventListener("securitypolicyviolation", (event) => {
        console.error(`CSP violation: ${event.violatedDirective}`);
      });
    });
    const response = await page.goto(baseUrl, { waitUntil: "networkidle" });
    expect(response?.headers()["content-security-policy"]).not.toContain("unsafe-inline");

    const banner = page.locator(".cy-banner");
    expect(await banner.evaluate((el) => getComputedStyle(el).position)).toBe("fixed");
    // The runtime switches the deferred stylesheet on once it is running.
    expect(await page.locator("link[data-cy-full]").getAttribute("media")).toBe("all");
    // The theme reaches the banner as CSS variables, as in @cookieyes/react.
    const wrap = page.locator(".cy-banner-wrap");
    await expect
      .poll(() => wrap.evaluate((el) => el.style.getPropertyValue("--cy-primary").trim()))
      .toBe("#7c3aed");
    expect(await wrap.evaluate((el) => el.style.getPropertyValue("--cy-radius").trim())).toBe(
      "12px",
    );
    const accept = page.locator('[data-cy-part="accept-all"]');
    expect(await accept.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(
      "rgb(124, 58, 237)",
    );
    expect(await banner.evaluate((el) => getComputedStyle(el).borderRadius)).toBe("12px");
    expect(messages).toEqual([]);
    await context.close();
  });
});
