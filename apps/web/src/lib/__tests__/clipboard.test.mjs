import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { writeToClipboard } from "../../components/docs/clipboard.ts";

const fakeDom = (execResult) => {
  const removed = [];
  globalThis.document = {
    createElement: () => ({ style: {}, select() {}, remove: () => removed.push(1) }),
    body: { appendChild() {} },
    execCommand: () => execResult,
  };
  return removed;
};

afterEach(() => {
  delete globalThis.document;
  Object.defineProperty(globalThis, "navigator", { value: {}, configurable: true });
});

describe("writeToClipboard", () => {
  it("uses the async Clipboard API when available", async () => {
    let written;
    Object.defineProperty(globalThis, "navigator", {
      value: {
        clipboard: {
          writeText: async (t) => {
            written = t;
          },
        },
      },
      configurable: true,
    });
    await writeToClipboard("hi");
    assert.equal(written, "hi");
  });

  it("rejects when the execCommand fallback is refused, and cleans up", async () => {
    Object.defineProperty(globalThis, "navigator", { value: {}, configurable: true });
    const removed = fakeDom(false);
    await assert.rejects(writeToClipboard("x"));
    assert.equal(removed.length, 1);
  });

  it("resolves when the fallback succeeds", async () => {
    Object.defineProperty(globalThis, "navigator", { value: {}, configurable: true });
    fakeDom(true);
    await writeToClipboard("x");
  });

  const denyApi = () =>
    Object.defineProperty(globalThis, "navigator", {
      value: {
        clipboard: {
          writeText: async () => {
            throw new Error("denied");
          },
        },
      },
      configurable: true,
    });

  it("falls back to the textarea copy when the async Clipboard API is denied", async () => {
    denyApi();
    const removed = fakeDom(true);
    await writeToClipboard("x");
    assert.equal(removed.length, 1);
  });

  it("rejects when the Clipboard API is denied and the fallback also fails, removing the textarea", async () => {
    denyApi();
    const removed = fakeDom(false);
    await assert.rejects(writeToClipboard("x"));
    assert.equal(removed.length, 1);
  });

  it("cleans up the fallback textarea when the copy command throws", async () => {
    Object.defineProperty(globalThis, "navigator", { value: {}, configurable: true });
    const removed = fakeDom(true);
    globalThis.document.execCommand = () => {
      throw new Error("blocked");
    };
    await assert.rejects(writeToClipboard("x"), /blocked/);
    assert.equal(removed.length, 1);
  });
});
