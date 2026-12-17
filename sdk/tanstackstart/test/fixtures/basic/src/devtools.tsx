/// <reference types="vite/client" />
import { CookieYesDevtools } from "@cookieyes/devtools";
import devtoolsStyles from "@cookieyes/devtools/styles.css?url";
import { useEffect, useState } from "react";

// The panel on the dev server only. A production build resolves the package's empty stub, and the
// DEV check drops this component's body as well. Mounted after hydration: the panel reads the
// browser's runtime, which the server render never sees.
export function DevtoolsRoot() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!import.meta.env.DEV || !mounted) return null;
  return (
    <>
      <link rel="stylesheet" href={devtoolsStyles} />
      <CookieYesDevtools />
    </>
  );
}
