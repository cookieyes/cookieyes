import {
  CookieYesRoot,
  CookieYesStyles,
  GoogleConsentMode,
  loadConsent,
} from "@cookieyes/tanstackstart";
import { createRootRoute, HeadContent, Outlet, Scripts } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { config } from "../cookieyes";
import { DevtoolsRoot } from "../devtools";

// "/without" renders the same app with no consent package, to compare response headers.
// "/spa" turns server rendering off for the whole tree, as `ssr: false` on the root route does.
export const Route = createRootRoute({
  head: () => ({ meta: [{ charSet: "utf-8" }, { title: "Fixture" }] }),
  ssr: ({ location }) => location.pathname !== "/spa",
  loader: ({ location }) =>
    location.pathname === "/without" ? { consent: undefined } : loadConsent(config),
  shellComponent: RootDocument,
  component: RootComponent,
});

function RootDocument({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <GoogleConsentMode />
        <HeadContent />
        <CookieYesStyles />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { consent } = Route.useLoaderData();
  if (!consent) return <Outlet />;
  return (
    <CookieYesRoot config={config} state={consent}>
      <Outlet />
      <DevtoolsRoot />
    </CookieYesRoot>
  );
}
