import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import vm from "node:vm";
import { ASSISTANTS } from "../ai-assistants.ts";
import {
  DEFAULT_ACTION_KEY,
  DEFAULT_ACTION_SCRIPT,
  readDefaultAction,
  writeDefaultAction,
} from "../default-action.ts";

const ALLOWED = ["copy", "view", "chatgpt", "claude"];

function memoryStorage(initial = {}) {
  const items = new Map(Object.entries(initial));
  return {
    items,
    getItem: (key) => (items.has(key) ? items.get(key) : null),
    setItem: (key, value) => items.set(key, String(value)),
  };
}

const blockedStorage = {
  getItem() {
    throw new Error("SecurityError");
  },
  setItem() {
    throw new Error("SecurityError");
  },
};

describe("readDefaultAction", () => {
  it("copies Markdown until a choice has been made", () => {
    assert.equal(readDefaultAction(memoryStorage(), ALLOWED), "copy");
  });

  it("returns a remembered id that this page allows", () => {
    const storage = memoryStorage({ [DEFAULT_ACTION_KEY]: "claude" });
    assert.equal(readDefaultAction(storage, ALLOWED), "claude");
    assert.equal(
      readDefaultAction(memoryStorage({ [DEFAULT_ACTION_KEY]: "view" }), ALLOWED),
      "view",
    );
  });

  it("falls back to copy for an id nobody knows", () => {
    const storage = memoryStorage({ [DEFAULT_ACTION_KEY]: "bard" });
    assert.equal(readDefaultAction(storage, ALLOWED), "copy");
  });

  it("falls back to copy for an id this page does not offer, such as v0 on Vue", () => {
    const storage = memoryStorage({ [DEFAULT_ACTION_KEY]: "v0" });
    assert.equal(readDefaultAction(storage, ALLOWED), "copy");
  });

  it("falls back to copy when storage is missing or blocked", () => {
    assert.equal(readDefaultAction(null, ALLOWED), "copy");
    assert.equal(readDefaultAction(blockedStorage, ALLOWED), "copy");
  });

  it("falls back to copy when the stored value is not a string", () => {
    assert.equal(readDefaultAction({ getItem: () => 42 }, ALLOWED), "copy");
    assert.equal(readDefaultAction({ getItem: () => undefined }, ALLOWED), "copy");
  });
});

describe("writeDefaultAction", () => {
  it("stores only the id, under one key", () => {
    const storage = memoryStorage();
    writeDefaultAction(storage, "chatgpt");
    assert.deepEqual([...storage.items], [["cy-doc-action", "chatgpt"]]);
  });

  it("does not throw when storage is missing or blocked", () => {
    assert.doesNotThrow(() => writeDefaultAction(null, "view"));
    assert.doesNotThrow(() => writeDefaultAction(blockedStorage, "view"));
  });
});

describe("DEFAULT_ACTION_SCRIPT", () => {
  function run(storage) {
    const attributes = new Map();
    const context = {
      document: {
        documentElement: { setAttribute: (name, value) => attributes.set(name, value) },
      },
      localStorage: storage,
    };
    vm.runInNewContext(DEFAULT_ACTION_SCRIPT, context);
    return attributes;
  }

  it("marks the page with the remembered id before paint", () => {
    const attributes = run(memoryStorage({ [DEFAULT_ACTION_KEY]: "claude" }));
    assert.equal(attributes.get("data-cy-doc-action"), "claude");
  });

  it("sets nothing when no choice was made", () => {
    assert.equal(run(memoryStorage()).size, 0);
  });

  it("sets nothing for a value that is not a plain id", () => {
    assert.equal(run(memoryStorage({ [DEFAULT_ACTION_KEY]: '"] x' })).size, 0);
  });

  it("does nothing harmful when storage throws", () => {
    assert.equal(run(blockedStorage).size, 0);
  });

  it("does not let a closing script tag end the inline script", () => {
    assert.ok(!DEFAULT_ACTION_SCRIPT.includes("</script"));
  });
});

describe("pre-paint stylesheet", () => {
  it("names every assistant id, so a remembered choice shows its label from first paint", () => {
    const css = readFileSync(new URL("../../styles/docs/theme.css", import.meta.url), "utf8");
    for (const id of ["view", ...ASSISTANTS.map((assistant) => assistant.id)]) {
      assert.ok(css.includes(`data-cy-doc-action="${id}"`), `theme.css has no rule for ${id}`);
    }
  });
});
