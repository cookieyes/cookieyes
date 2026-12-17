// matrix/example-app-tanstackstart/tests/behaviour.test.tsx
//
// Client behaviour in jsdom, run inside the scratch project so it exercises this combination's
// installed React and @cookieyes/tanstackstart, never the repo's copies: <CookieYesRoot> shows the
// banner, writes the decision to the cookie the server reads on the next request, and `asChild`
// forwards a real ref to the developer's element. Hydration of the server HTML is covered by the
// HTTP assertions, not here.

import { Banner, CookieYesRoot, resetConsentRuntime } from "@cookieyes/tanstackstart";
import { act, cleanup, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { afterEach, expect, test } from "vitest";
import { config } from "../src/cookieyes";

// React only flushes effects inside act() when it is told it runs in a test.
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/** The state the root loader hands over for a first-time visitor with no region header. */
const freshVisitor = {
  read: true,
  initialConsent: null,
  region: undefined,
  forcedRegion: undefined,
};

afterEach(() => {
  cleanup();
  resetConsentRuntime();
  document.body.innerHTML = "";
  document.cookie = "cookieyes-consent=; max-age=0; path=/";
});

/** A few turns of the event loop, so effects and the banner's portal have run. */
async function settle() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

test("CookieYesRoot shows the banner to a first-time visitor", async () => {
  render(<CookieYesRoot config={config} state={freshVisitor} />);
  await settle();

  expect(document.querySelector('[data-cy-part="banner"]')).not.toBeNull();
});

test("accepting in the banner writes the consent cookie and hides the banner", async () => {
  render(<CookieYesRoot config={config} state={freshVisitor} />);
  await settle();

  await act(async () => {
    document.querySelector<HTMLButtonElement>('[data-cy-part="accept-all"]')?.click();
  });
  await settle();

  expect(document.cookie).toMatch(/(?:^|;\s*)cookieyes-consent=/);
  expect(document.querySelector('[data-cy-part="banner"]')).toBeNull();
});

test("Banner asChild forwards a real ref to the developer's element", async () => {
  const childRef = createRef<HTMLAnchorElement>();
  render(
    <CookieYesRoot config={config} state={freshVisitor} ui={<span />}>
      <Banner.AcceptAll asChild>
        <a href="#accept" ref={childRef} data-testid="accept-native">
          Accept
        </a>
      </Banner.AcceptAll>
    </CookieYesRoot>,
  );
  await settle();

  const node = screen.getByTestId("accept-native");
  expect(node.tagName).toBe("A");
  expect(node.getAttribute("data-cy-part")).toBe("accept-all");
  expect(childRef.current).toBe(node);
});
