import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { trackDocsEvent } from "../docs-analytics.ts";

function fakeGtag() {
  const calls = [];
  const gtag = (...args) => calls.push(args);
  return { gtag, calls };
}

const params = { action: "copy", page_path: "/docs/nextjs/setup", framework: "nextjs" };

describe("trackDocsEvent", () => {
  it("sends one event with exactly the allow-listed params when granted and gtag exists", () => {
    const { gtag, calls } = fakeGtag();
    trackDocsEvent("docs_markdown_action", params, { granted: true, gtag });
    assert.deepEqual(calls, [["event", "docs_markdown_action", params]]);
  });

  it("carries no framework param when the page has no framework", () => {
    const { gtag, calls } = fakeGtag();
    trackDocsEvent(
      "docs_markdown_action",
      { action: "copy", page_path: "/docs/overview", framework: undefined },
      { granted: true, gtag },
    );
    assert.deepEqual(calls, [
      ["event", "docs_markdown_action", { action: "copy", page_path: "/docs/overview" }],
    ]);
  });

  it("sends the default-action event with only the action", () => {
    const { gtag, calls } = fakeGtag();
    trackDocsEvent(
      "docs_default_action_set",
      { action: "claude", page_path: "/docs/x", framework: "react" },
      { granted: true, gtag },
    );
    assert.deepEqual(calls, [["event", "docs_default_action_set", { action: "claude" }]]);
  });

  it("sends nothing when analytics is not granted", () => {
    const { gtag, calls } = fakeGtag();
    trackDocsEvent("docs_markdown_action", params, { granted: false, gtag });
    assert.equal(calls.length, 0);
  });

  it("sends nothing when gtag is missing or not a function", () => {
    assert.doesNotThrow(() => {
      trackDocsEvent("docs_markdown_action", params, { granted: true, gtag: undefined });
      trackDocsEvent("docs_markdown_action", params, { granted: true, gtag: "nope" });
    });
  });

  it("drops unknown param keys and non-string values", () => {
    const { gtag, calls } = fakeGtag();
    trackDocsEvent(
      "docs_markdown_action",
      { ...params, prompt: "secret text", query: "?q=1", framework: 5 },
      { granted: true, gtag },
    );
    assert.deepEqual(calls[0][2], { action: "copy", page_path: "/docs/nextjs/setup" });
  });

  it("strips the query and fragment from page_path", () => {
    const { gtag, calls } = fakeGtag();
    trackDocsEvent(
      "docs_markdown_action",
      { ...params, page_path: "/docs/a?token=1#section" },
      { granted: true, gtag },
    );
    assert.equal(calls[0][2].page_path, "/docs/a");
    trackDocsEvent(
      "docs_markdown_action",
      { ...params, page_path: "/docs/b#top?x=1" },
      { granted: true, gtag },
    );
    assert.equal(calls[1][2].page_path, "/docs/b");
  });

  it("rejects unknown event names", () => {
    const { gtag, calls } = fakeGtag();
    trackDocsEvent("page_view", params, { granted: true, gtag });
    assert.equal(calls.length, 0);
  });

  it("does not throw when gtag throws", () => {
    const gtag = () => {
      throw new Error("blocked");
    };
    assert.doesNotThrow(() =>
      trackDocsEvent("docs_markdown_action", params, { granted: true, gtag }),
    );
  });
});
