import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  // The documented setup for an app that mounts the DevTools panel: Vite would otherwise
  // pre-bundle the panel with its own copy of the consent runtime, while Start keeps the adapter
  // out of pre-bundling, and the panel would find no runtime.
  optimizeDeps: { exclude: ["@cookieyes/devtools"] },
  preview: { port: 4100, strictPort: true },
  plugins: [
    tanstackStart({ pages: [{ path: "/static", prerender: { enabled: true } }] }),
    viteReact(),
  ],
});
