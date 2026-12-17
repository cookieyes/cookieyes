import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Real files in a temporary project; only the terminal and the package install are faked.
const installPackage = vi.hoisted(() => vi.fn());
vi.mock("@clack/prompts", () => ({
  intro: vi.fn(),
  outro: vi.fn(),
  cancel: vi.fn(),
  note: vi.fn(),
  log: { info: vi.fn(), success: vi.fn(), warn: vi.fn() },
  spinner: () => ({ start: vi.fn(), stop: vi.fn() }),
  isCancel: () => false,
  select: vi.fn(),
  text: vi.fn(),
  multiselect: vi.fn(),
  confirm: vi.fn(),
}));
vi.mock("../utils/install.js", () => ({ installPackage }));

import { note, select } from "@clack/prompts";
import { runInit } from "../commands/init.js";

let dir: string;

function write(path: string, contents: string): void {
  mkdirSync(join(dir, path, ".."), { recursive: true });
  writeFileSync(join(dir, path), contents, "utf-8");
}

function read(path: string): string {
  return readFileSync(join(dir, path), "utf-8");
}

function manualNotes(): string[] {
  return vi
    .mocked(note)
    .mock.calls.filter((c) => c[1] === "Manual step needed")
    .map((c) => String(c[0]));
}

beforeEach(() => {
  vi.clearAllMocks();
  dir = mkdtempSync(join(tmpdir(), "cy-start-"));
  vi.spyOn(process, "cwd").mockReturnValue(dir);
  // No terminal, as in CI: a prompt would end the run.
  Object.defineProperty(process.stdin, "isTTY", { value: false, configurable: true });
  write(
    "package.json",
    JSON.stringify({
      dependencies: { "@tanstack/react-start": "^1.170.0", react: "^19.2.0" },
    }),
  );
});

afterEach(() => {
  vi.restoreAllMocks();
  rmSync(dir, { recursive: true, force: true });
});

const START_ROOT = `import {
  HeadContent, Scripts, createRootRoute } from '@tanstack/react-router'
import { TanStackRouterDevtoolsPanel } from '@tanstack/react-router-devtools';
import { TanStackDevtools } from '@tanstack/react-devtools'

import appCss from '../styles.css?url'

export const Route = createRootRoute({
  head: () => ({
    meta: [{ charSet: 'utf-8' }, { title: 'TanStack Start Starter' }],
    links: [{ rel: 'stylesheet', href: appCss }],
  }),
  shellComponent: RootDocument
})

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <TanStackDevtools
          config={{
            position: 'bottom-right',
          }}
          plugins={[{ name: 'Tanstack Router', render: <TanStackRouterDevtoolsPanel /> }]}
        />
        <Scripts />
      </body>
    </html>
  )
}
`;

describe("runInit in a TanStack Start project", () => {
  it("detects Start and writes the config, the styles route and the root route", async () => {
    write("src/routes/__root.tsx", START_ROOT);

    await runInit(["--yes", "--no-install"]);

    expect(select).not.toHaveBeenCalled();
    expect(read("src/lib/cookieyes.ts")).toBe(
      [
        `import type { CookieYesConfig } from "@cookieyes/tanstackstart";`,
        ``,
        `export const config: CookieYesConfig = {`,
        `  mode: "cookie-only",`,
        `  regulation: "GDPR",`,
        `  colorScheme: "light",`,
        `};`,
        ``,
      ].join("\n"),
    );
    expect(read("src/routes/cookieyes/styles[.]css.ts")).toBe(
      [
        `import { GET } from "@cookieyes/tanstackstart/styles-route";`,
        `import { createFileRoute } from "@tanstack/react-router";`,
        ``,
        `export const Route = createFileRoute("/cookieyes/styles.css")({`,
        `  server: { handlers: { GET: ({ request }) => GET(request) } },`,
        `});`,
        ``,
      ].join("\n"),
    );
    const root = read("src/routes/__root.tsx");
    expect(root).toContain("  loader: () => loadConsent(config),\n  component: RootComponent,");
    expect(root).toContain("<HeadContent />\n        <CookieYesStyles />");
    expect(root).toContain("<CookieYesRoot config={config} state={consent}>");
    expect(manualNotes()).toEqual([]);
    expect(installPackage).not.toHaveBeenCalled();
  });

  it("installs @cookieyes/tanstackstart when asked", async () => {
    write("src/routes/__root.tsx", START_ROOT);
    await runInit(["--yes", "--framework", "tanstackstart"]);
    expect(installPackage).toHaveBeenCalledWith("@cookieyes/tanstackstart", "npm", dir);
  });

  it("leaves every file unchanged on a second run", async () => {
    write("src/routes/__root.tsx", START_ROOT);
    await runInit(["--yes", "--no-install"]);
    const files = [
      "src/lib/cookieyes.ts",
      "src/routes/cookieyes/styles[.]css.ts",
      "src/routes/__root.tsx",
    ];
    const first = files.map(read);

    await runInit(["--yes", "--no-install", "--regulation", "CCPA"]);

    expect(files.map(read)).toEqual(first);
    expect(manualNotes()).toEqual([]);
  });

  it("leaves a root route it does not recognise untouched and prints the lines to add", async () => {
    const custom = `import { createRootRoute, Outlet } from "@tanstack/react-router";\n\nexport const Route = createRootRoute({ component: () => <Outlet /> });\n`;
    write("src/routes/__root.tsx", custom);

    await runInit(["--yes", "--framework", "tanstackstart", "--no-install"]);

    expect(read("src/routes/__root.tsx")).toBe(custom);
    const [manual] = manualNotes();
    expect(manualNotes()).toHaveLength(1);
    expect(manual).toContain("loader: () => loadConsent(config),");
    expect(manual).toContain("<CookieYesStyles />");
    expect(manual).toContain("<CookieYesRoot config={config} state={consent}>");
    expect(manual).toContain("Add Outlet to your existing @tanstack/react-router import");
    expect(manual).not.toContain(`import { Outlet }`);
    // About ten lines of code to paste, leaving out the blank lines and comments.
    const code = (manual ?? "")
      .split("\n")
      .slice(1)
      .filter((l) => l.trim() !== "" && !l.trim().startsWith("//"));
    expect(code.length).toBeGreaterThanOrEqual(8);
    expect(code.length).toBeLessThanOrEqual(16);
  });

  it("prints the manual step when there is no root route", async () => {
    await runInit(["--yes", "--no-install"]);
    expect(manualNotes()).toHaveLength(1);
  });
});
