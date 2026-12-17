import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  // An installed app needs this: Vite pre-bundles the panel with its own copy of the consent
  // runtime, while Start keeps this adapter (and so @cookieyes/react) out of pre-bundling, and the
  // panel would find no runtime. A workspace link is never pre-bundled, so here it only mirrors
  // the documented setup.
  optimizeDeps: { exclude: ["@cookieyes/devtools"] },
  // The /server leak test builds a copy of this app in .leak/. Watched, the copy's tsconfig.json
  // makes the dev server the other tests share reload, and a request during the reload gets a 404.
  server: { watch: { ignored: ["**/.leak/**"] } },
  plugins: [
    tanstackStart({ pages: [{ path: "/prerendered", prerender: { enabled: true } }] }),
    viteReact(),
  ],
});
