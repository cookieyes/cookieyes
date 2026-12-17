import { createFileRoute } from "@tanstack/react-router";
import { readInRouteHook } from "../../server-reads";

export const Route = createFileRoute("/api/consent")({
  server: { handlers: { GET: async () => Response.json(await readInRouteHook()) } },
});
