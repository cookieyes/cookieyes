import { createFileRoute, Link, useLocation } from "@tanstack/react-router";

// "/?mismatch" renders different text on the server and in the browser, so the browser tests can
// show that a hydration mismatch is caught.
function Home() {
  const mismatch = useLocation().searchStr.includes("mismatch");
  return (
    <main>
      <h1>Home</h1>
      <Link to="/about">About</Link>
      {mismatch && <p id="control">{typeof window === "undefined" ? "server" : "browser"}</p>}
    </main>
  );
}

export const Route = createFileRoute("/")({ component: Home });
