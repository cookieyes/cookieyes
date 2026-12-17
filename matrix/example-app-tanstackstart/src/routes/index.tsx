import { createFileRoute } from "@tanstack/react-router";
import { readConsent } from "../server-consent";

// Prints what `getServerConsent` read, so the HTTP assertions can compare it with the cookie sent.
function Home() {
  const consent = Route.useLoaderData();
  return (
    <main>
      <h1>Home</h1>
      <p id="consent" data-consent={JSON.stringify(consent)} />
    </main>
  );
}

export const Route = createFileRoute("/")({ loader: () => readConsent(), component: Home });
