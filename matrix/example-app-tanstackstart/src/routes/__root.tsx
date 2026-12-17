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

export const Route = createRootRoute({
  head: () => ({ meta: [{ charSet: "utf-8" }, { title: "Peer matrix" }] }),
  loader: () => loadConsent(config),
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
  return (
    <CookieYesRoot config={config} state={consent}>
      <Outlet />
      <DevtoolsRoot />
    </CookieYesRoot>
  );
}
