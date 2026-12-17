import { mergeConfig } from "vitest/config";
import { sharedTestConfig } from "../../vitest.shared.js";

// The root component and the request reader render and run without a DOM (react-dom/server),
// so `node` is enough. The real Start app is built and served by `vitest.browser.config.ts`.
export default mergeConfig(sharedTestConfig, {
  // `@cookieyes/react` is a workspace link with its own React dev install; two Reacts in one
  // render break hooks, and an installed app only ever has one.
  resolve: { dedupe: ["react", "react-dom"] },
  test: {
    environment: "node",
    include: ["src/__tests__/**/*.test.{ts,tsx}"],
    exclude: ["src/__tests__/**/*.browser.test.ts"],
  },
});
