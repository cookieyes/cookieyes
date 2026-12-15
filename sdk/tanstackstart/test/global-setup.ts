/// <reference path="../src/__tests__/provided.d.ts" />
import { type ChildProcess, execFileSync, spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { TestProject } from "vitest/node";

const here = dirname(fileURLToPath(import.meta.url));
const fixture = join(here, "fixtures", "basic");
// Resolved from the fixture, so the build uses the Vite its Start plugin was installed against.
const vite = join(
  dirname(createRequire(join(fixture, "package.json")).resolve("vite/package.json")),
  "bin",
  "vite.js",
);

const servers: ChildProcess[] = [];

/**
 * Builds the fixture app with the built package and serves the build, starts the fixture's dev
 * server, and hands the prerendered page's file to the tests. Uses `dist/`, so run `pnpm build`
 * first.
 */
export async function setup(project: TestProject): Promise<void> {
  if (!existsSync(join(here, "..", "dist", "server.js"))) {
    throw new Error("Build @cookieyes/tanstackstart first: these tests use dist/.");
  }
  // Vitest sets NODE_ENV to "test", which would build React's development code.
  const env = { ...process.env, NODE_ENV: "production" };
  execFileSync(process.execPath, [vite, "build"], { cwd: fixture, env, stdio: "pipe" });
  project.provide(
    "prerenderedHtml",
    readFileSync(join(fixture, "dist", "client", "prerendered", "index.html"), "utf8"),
  );
  project.provide("productionUrl", await serve("preview", env));
  project.provide("devUrl", await serve("dev", { ...process.env, NODE_ENV: "development" }));
}

async function serve(command: "preview" | "dev", env: NodeJS.ProcessEnv): Promise<string> {
  const port = 4000 + Math.floor(Math.random() * 1000);
  const url = `http://127.0.0.1:${port}`;
  servers.push(
    spawn(
      process.execPath,
      [vite, command, "--port", String(port), "--strictPort", "--host", "127.0.0.1"],
      { cwd: fixture, env, stdio: "ignore" },
    ),
  );
  for (let i = 0; i < 300; i++) {
    try {
      if ((await fetch(url)).ok) break;
    } catch {
      // Not listening yet.
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  return url;
}

export function teardown(): void {
  for (const server of servers) server.kill();
}
