import { createFileRoute } from "@tanstack/react-router";
import { readInRouteHook, readInServerFn, readRegion, trackPageView } from "../server-reads";

export const Route = createFileRoute("/server-consent")({
  beforeLoad: async () => ({ beforeLoad: await readInRouteHook() }),
  loader: async ({ context }) => ({
    beforeLoad: context.beforeLoad,
    loader: await readInRouteHook(),
    serverFn: await readInServerFn(),
    region: await readRegion(),
    tracked: await trackPageView(),
  }),
  component: () => <pre id="reads">{JSON.stringify(Route.useLoaderData())}</pre>,
});
