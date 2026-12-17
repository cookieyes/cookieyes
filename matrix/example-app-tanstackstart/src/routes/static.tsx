import { createFileRoute } from "@tanstack/react-router";

// Prerendered at build time (vite.config.ts), so its HTML is the same for every visitor.
export const Route = createFileRoute("/static")({ component: () => <h1>Static</h1> });
