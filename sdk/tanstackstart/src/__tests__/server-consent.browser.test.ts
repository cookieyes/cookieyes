import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { type ConsentSnapshot, resolveCategories, serializeCookie } from "@cookieyes/core";
import { describe, expect, inject, it } from "vitest";

/**
 * `getServerConsent` and `getServerRegion` in every server context of a real TanStack Start app:
 * the fixture's `/server-consent` page reads them in `beforeLoad`, the loader and server
 * functions, `/api/consent` in a server route, and its request middleware sets a response header.
 */

const productionUrl = inject("productionUrl");
const devUrl = inject("devUrl");
const fixture = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
  "test",
  "fixtures",
  "basic",
);

/** The cookie of a GDPR visitor who decided, written by core's own serializer. */
function decidedCookie(analytics: boolean): string {
  const resolved = resolveCategories();
  const categories: Record<string, boolean> = {};
  for (const id of resolved.ids) categories[id] = id === "necessary" || analytics;
  const snapshot: ConsentSnapshot = {
    consentId: "decided-visitor",
    hasActed: true,
    categories,
    regulation: "GDPR",
    lastRenewed: 1_700_000_000_000,
    taxonomyHash: resolved.taxonomyHash,
  };
  return `cookieyes-consent=${encodeURIComponent(serializeCookie(snapshot))}`;
}

async function reads(baseUrl: string, headers: Record<string, string> = {}) {
  const response = await fetch(`${baseUrl}/server-consent`, { headers });
  expect(response.status).toBe(200);
  const page = await response.text();
  const json = /<pre id="reads">([^<]*)<\/pre>/.exec(page)?.[1] ?? "";
  return {
    middleware: response.headers.get("x-fixture-consent"),
    data: JSON.parse(json.replace(/&quot;/g, '"')),
  };
}

describe.each([
  ["a production build", productionUrl],
  ["the dev server", devUrl],
])("server consent helpers in %s", (_name, baseUrl) => {
  it("return null for a visitor who has not chosen, in every server context", async () => {
    const none = { hasActed: null, analytics: null };
    const { middleware, data } = await reads(baseUrl);
    expect(middleware).toBe("none");
    expect(data).toMatchObject({ beforeLoad: none, loader: none, serverFn: none });
    expect(await (await fetch(`${baseUrl}/api/consent`)).json()).toEqual(none);
  });

  it("return the saved decision in every server context", async () => {
    const cookie = decidedCookie(true);
    const saved = { hasActed: true, analytics: true };
    const { middleware, data } = await reads(baseUrl, { cookie });
    expect(middleware).toBe("true");
    expect(data).toMatchObject({ beforeLoad: saved, loader: saved, serverFn: saved });
    const route = await fetch(`${baseUrl}/api/consent`, { headers: { cookie } });
    expect(await route.json()).toEqual(saved);
  });

  it("report the visitor's region from the request headers", async () => {
    const { data } = await reads(baseUrl, {
      "x-vercel-ip-country": "US",
      "x-vercel-ip-country-region": "CA",
    });
    expect(data.region).toMatchObject({
      region: "US-CA",
      drivingSignal: { header: "x-vercel-ip-country-region", value: "CA" },
      gpc: false,
    });
  });

  it("let a server function skip its analytics call unless analytics is allowed", async () => {
    expect((await reads(baseUrl)).data.tracked).toEqual({ sent: false });
    expect((await reads(baseUrl, { cookie: decidedCookie(false) })).data.tracked).toEqual({
      sent: false,
    });
    expect((await reads(baseUrl, { cookie: decidedCookie(true) })).data.tracked).toEqual({
      sent: true,
    });
  });
});

/** A browser route that keeps a call to `/server`, and one that imports it but calls nothing. */
const LEAKS: Array<[string, string[]]> = [
  [
    "keeps a call to it",
    [
      'import { getServerConsent } from "@cookieyes/tanstackstart/server";',
      'import { createFileRoute } from "@tanstack/react-router";',
      'export const Route = createFileRoute("/leak")({',
      "  component: () => <button onClick={() => getServerConsent()}>read</button>,",
      "});",
    ],
  ],
  [
    "imports it without a call",
    [
      'import type { ServerRegionInfo } from "@cookieyes/tanstackstart/server";',
      'import "@cookieyes/tanstackstart/server";',
      'import { createFileRoute } from "@tanstack/react-router";',
      "const region: ServerRegionInfo | undefined = undefined;",
      'export const Route = createFileRoute("/leak")({',
      "  component: () => <p>{String(region)}</p>,",
      "});",
    ],
  ],
];

describe("the /server entry in browser code", () => {
  it.each(LEAKS)("fails the production build when a browser route %s", (_name, route) => {
    // A copy of the fixture inside it, so it resolves the same packages, with one extra route.
    const copy = join(fixture, ".leak");
    rmSync(copy, { recursive: true, force: true });
    mkdirSync(copy);
    try {
      for (const entry of ["src", "vite.config.ts", "tsconfig.json"]) {
        cpSync(join(fixture, entry), join(copy, entry), { recursive: true });
      }
      rmSync(join(copy, "src", "routeTree.gen.ts"), { force: true });
      writeFileSync(join(copy, "src", "routes", "leak.tsx"), route.join("\n"));
      const vite = join(fixture, "node_modules", "vite", "bin", "vite.js");
      let output = "";
      try {
        execFileSync(process.execPath, [vite, "build"], {
          cwd: copy,
          env: { ...process.env, NODE_ENV: "production" },
          stdio: "pipe",
        });
      } catch (error) {
        const { stdout, stderr } = error as { stdout: Buffer; stderr: Buffer };
        output = `${stdout}${stderr}`;
      }
      expect(output).toContain("[import-protection] Import denied in client environment");
      // Start names either the app route importing the entry or the entry's own marker imports.
      expect(output).toMatch(/Importer: .*(src\/routes\/leak\.tsx|\/dist\/server(-helpers)?\.js)/);
      expect(output).toMatch(
        /Import: "(@cookieyes\/tanstackstart\/server|@tanstack\/react-start\/server-only)"/,
      );
    } finally {
      rmSync(copy, { recursive: true, force: true });
    }
  });
});
