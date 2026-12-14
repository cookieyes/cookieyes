import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  ASSISTANTS,
  assistantsFor,
  buildAssistantUrl,
  LIVE_ORIGIN,
  PROMPT_MAX_LENGTH,
} from "../ai-assistants.ts";
import { FRAMEWORK_LABEL, FRAMEWORKS } from "../framework-docs.ts";
import { LIVE_SITE_URL } from "../site.ts";

const MD = "https://developers.cookieyes.com/docs/react/getting-started/installation.md";
const byId = (id) => ASSISTANTS.find((a) => a.id === id);
const promptOf = (assistant, input) => {
  const url = buildAssistantUrl(assistant, input);
  assert.ok(url.startsWith(assistant.urlTemplate), `${assistant.id} keeps its template`);
  return decodeURIComponent(url.slice(assistant.urlTemplate.length));
};
const input = { mdUrl: MD, title: "Installation", frameworkLabel: "React" };

describe("assistant list", () => {
  it("restates the live origin the site exports", () => {
    assert.equal(LIVE_ORIGIN, LIVE_SITE_URL);
  });

  it("lists ChatGPT, Claude, T3 Chat, v0 and Cursor in that order", () => {
    assert.deepEqual(
      ASSISTANTS.map((a) => a.id),
      ["chatgpt", "claude", "t3", "v0", "cursor"],
    );
  });

  it("gives every entry a label, description and icon", () => {
    for (const a of ASSISTANTS) {
      assert.ok(a.label && a.description, a.id);
      assert.ok(a.icon?.viewBox && a.icon.path, a.id);
    }
  });

  it("offers v0 only for Next.js and React", () => {
    for (const fw of FRAMEWORKS) {
      const ids = assistantsFor(fw).map((a) => a.id);
      assert.equal(ids.includes("v0"), fw === "nextjs" || fw === "react", fw);
      assert.equal(ids.includes("chatgpt"), true, fw);
    }
  });

  it("keeps list order and drops switched-off entries", () => {
    const all = assistantsFor("react").map((a) => a.id);
    assert.deepEqual(all, ["chatgpt", "claude", "t3", "v0", "cursor"]);
    assert.deepEqual(
      assistantsFor(
        "react",
        ASSISTANTS.map((a) => (a.id === "claude" ? { ...a, enabled: false } : a)),
      ).map((a) => a.id),
      ["chatgpt", "t3", "v0", "cursor"],
    );
  });
});

describe("buildAssistantUrl", () => {
  it("builds the ask prompt for chat assistants", () => {
    assert.equal(
      promptOf(byId("chatgpt"), input),
      `Read ${MD}. It is the CookieYes developer docs page "Installation" for React. The other pages are listed at https://developers.cookieyes.com/llms.txt. Help me with: `,
    );
  });

  it("builds the build prompt for v0 and Cursor", () => {
    for (const id of ["v0", "cursor"]) {
      assert.equal(
        promptOf(byId(id), input),
        `Read ${MD}, the CookieYes developer docs page "Installation" for React, and use it to build with the CookieYes SDK. The other pages are listed at https://developers.cookieyes.com/llms.txt.`,
      );
    }
  });

  it("uses each assistant's own template", () => {
    assert.ok(buildAssistantUrl(byId("claude"), input).startsWith("https://claude.ai/new?q="));
    assert.ok(
      buildAssistantUrl(byId("cursor"), input).startsWith("https://cursor.com/link/prompt?text="),
    );
  });

  it("forces the production origin and strips query and fragment", () => {
    const url = promptOf(byId("claude"), {
      ...input,
      mdUrl: "http://localhost:3000/docs/react/a.md?token=abc&x=1#section",
    });
    assert.match(url, /Read https:\/\/developers\.cookieyes\.com\/docs\/react\/a\.md\. /);
    assert.doesNotMatch(url, /localhost|token|section|\?/);
  });

  it("accepts a root-relative address", () => {
    assert.match(
      promptOf(byId("t3"), { ...input, mdUrl: "/docs/react/a.md" }),
      /Read https:\/\/developers\.cookieyes\.com\/docs\/react\/a\.md\. /,
    );
  });

  it("delivers quotes, ampersands and accents exactly as written", () => {
    const title = `Consent "Mode" & Données été #1?`;
    for (const a of ASSISTANTS) {
      assert.ok(promptOf(a, { ...input, title }).includes(`"${title}"`), a.id);
    }
  });

  it("keeps the prompt for the longest real title under the cap", () => {
    const title = "x".repeat(150);
    for (const a of ASSISTANTS) {
      assert.ok(
        promptOf(a, { ...input, title, frameworkLabel: FRAMEWORK_LABEL.sveltekit }).length <
          PROMPT_MAX_LENGTH,
      );
    }
  });

  it("names the page in the over-length error", () => {
    assert.throws(
      () =>
        buildAssistantUrl(byId("claude"), {
          ...input,
          title: `Findme ${"x".repeat(PROMPT_MAX_LENGTH)}`,
        }),
      /Findme/,
    );
  });

  it("throws rather than truncating a prompt over the cap", () => {
    assert.throws(() =>
      buildAssistantUrl(byId("claude"), { ...input, title: "x".repeat(PROMPT_MAX_LENGTH) }),
    );
  });
});
