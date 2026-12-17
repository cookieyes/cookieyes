import { createFileRoute } from "@tanstack/react-router";

// A Google tag added through head(), which must come after the Consent Mode default. It is
// deferred: React 19 hoists an async external script above everything else in the head.
export const Route = createFileRoute("/tagged")({
  head: () => ({
    scripts: [{ src: "https://www.googletagmanager.com/gtag/js?id=G-FIXTURE", defer: true }],
  }),
  component: () => <h1>tagged</h1>,
});
