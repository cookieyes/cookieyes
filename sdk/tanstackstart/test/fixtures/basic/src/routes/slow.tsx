import { Await, createFileRoute } from "@tanstack/react-router";
import { Suspense } from "react";

// The loader hands back a promise it does not wait for, so the page streams: the shell and the
// banner first, the slow part when it resolves.
export const Route = createFileRoute("/slow")({
  loader: () => ({
    slow: new Promise<string>((resolve) => setTimeout(() => resolve("slow data"), 1500)),
  }),
  component: Slow,
});

function Slow() {
  const { slow } = Route.useLoaderData();
  return (
    <Suspense fallback={<p>loading</p>}>
      <Await promise={slow}>{(value) => <p id="slow">{value}</p>}</Await>
    </Suspense>
  );
}
