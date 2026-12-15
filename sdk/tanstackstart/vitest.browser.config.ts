import { defineConfig } from "vitest/config";

/**
 * Builds and serves a real TanStack Start app with the built package, in production and in dev,
 * and checks the server HTML for each kind of visitor. Separate from `vitest.config.ts` so the
 * default run stays fast and needs no build.
 */
export default defineConfig({
  test: {
    environment: "node",
    include: ["src/__tests__/**/*.browser.test.ts"],
    globalSetup: ["test/global-setup.ts"],
    testTimeout: 30_000,
    hookTimeout: 240_000,
  },
});
