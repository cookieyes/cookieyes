// matrix/example-app-tanstackstart/tests/vitest.config.mts
//
// Config for the jsdom behaviour test only. The server-render assertions (ssr.assert.mjs) run over
// HTTP against the production build in plain Node and are deliberately not wired in here. The
// packages are inlined so Vite transforms them, and React is deduplicated so the adapter, the
// React package and the test share one copy, as in the built app.
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Rooted one level up (the app's package root), not wherever vitest is invoked from: `include`
// below is relative to `root`, not to this config file's directory.
const appRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");

export default defineConfig({
  root: appRoot,
  resolve: { dedupe: ["react", "react-dom"] },
  test: {
    environment: "jsdom",
    include: ["tests/behaviour.test.tsx"],
    globals: false,
    server: { deps: { inline: [/@cookieyes\//] } },
  },
});
