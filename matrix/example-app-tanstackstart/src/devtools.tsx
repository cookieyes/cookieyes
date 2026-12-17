import { CookieYesDevtools } from "@cookieyes/devtools";
import devtoolsStyles from "@cookieyes/devtools/styles.css?url";
import { useEffect, useState } from "react";

// The panel on the dev server only: a production build drops this component's body. Mounted after
// hydration, because the panel reads the browser's runtime, which the server render never sees.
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
