import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

// The marks are drawn by TSX modules that `node --test` cannot import, so these checks read the source text and
// assert which mark each framework resolves to, not how the file is formatted.

const webRoot = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const read = (file) => readFileSync(join(webRoot, file), "utf8");

/** The start of TanStack's emblem outline (the oval), which no other mark here shares. */
const EMBLEM_START = "M12 0c6.627 0 9.166 4.102 9.166 12S18.626 24 12 24s-9.166-4.096-9.166-12";

/** Source of the record entry `key: ...` in `source`, up to the next sibling key or the end of the record. */
function entryOf(source, key) {
  const start = source.search(new RegExp(`^  ${key}:`, "m"));
  assert.ok(start >= 0, `no ${key} entry`);
  const rest = source.slice(start + 1);
  const end = rest.search(/\n( {2}(\/\/|\w+:)|\})/);
  return end < 0 ? rest : rest.slice(0, end);
}

/** The body of `function name(...) { ... }` up to the next top-level function. */
function functionBody(source, name) {
  const start = source.indexOf(`function ${name}(`);
  assert.ok(start >= 0, `no ${name} function`);
  const rest = source.slice(start + 1);
  const next = rest.search(/\nfunction |\n\/\*\*/);
  return next < 0 ? rest : rest.slice(0, next);
}

describe("header menu, mobile menu and stack illustration marks", () => {
  const menu = read("src/app/sections/FrameworksMenu.tsx");

  it("draws TanStack Start with the TanStack emblem, not React's mark", () => {
    // The BRAND record has a tanstackstart key too; the mark lives in PATHS.
    const pathsBlock = menu.slice(menu.indexOf("export const PATHS"));
    const pathsEntry = entryOf(pathsBlock, "tanstackstart");
    assert.doesNotMatch(pathsEntry, /REACT_PATH/);
    assert.ok(menu.includes(EMBLEM_START), "the emblem path is missing");
    assert.match(pathsEntry, /^\s*tanstackstart:\s*TANSTACK_PATH,?\s*$/);
  });

  it("keeps React on its own mark", () => {
    const pathsBlock = menu.slice(menu.indexOf("export const PATHS"));
    assert.match(entryOf(pathsBlock, "react"), /REACT_PATH/);
  });

  it("keeps the text colour as TanStack Start's hover colour", () => {
    assert.match(
      entryOf(menu.slice(0, menu.indexOf("export const PATHS")), "tanstackstart"),
      /var\(--cy-fg\)/,
    );
  });
});

describe("docs package picker", () => {
  const picker = read("src/components/docs/SidebarControls.tsx");

  it("draws the TanStack Start row with a TanStack logo, not the React logo", () => {
    const entry = entryOf(picker, "tanstackstart");
    assert.doesNotMatch(entry, /ReactLogo/);
    assert.match(entry, /TanStackLogo/);
  });

  it("draws the TanStack emblem in the theme's text colour", () => {
    const body = functionBody(picker, "TanStackLogo");
    assert.ok(body.includes(EMBLEM_START), "the emblem path is missing");
    assert.match(body, /var\(--cy-doc-tx\)/);
  });

  it("draws the same emblem path as the landing menu", () => {
    const menu = read("src/app/sections/FrameworksMenu.tsx");
    const landing = menu.match(/const TANSTACK_PATH =\s*"([^"]+)"/)?.[1];
    const docs = functionBody(picker, "TanStackLogo").match(/d="([^"]+)"/)?.[1];
    assert.ok(landing, "no TANSTACK_PATH in the landing menu");
    assert.equal(docs, landing);
  });

  it("leaves the other rows' logos unchanged", () => {
    assert.match(entryOf(picker, "react"), /<ReactLogo \/>/);
    assert.match(entryOf(picker, "nextjs"), /<NextjsLogo \/>/);
  });

  it("gives the TanStack Start row the one-word hint TanStack, and the others their framework label", () => {
    assert.match(entryOf(picker, "tanstackstart"), /hint:\s*"TanStack"/);
    const keys = [...picker.matchAll(/^ {2}(\w+): \{/gm)].map((m) => m[1]);
    assert.ok(keys.length >= 9, `found only ${keys.length} picker rows`);
    for (const key of keys.filter((k) => k !== "tanstackstart")) {
      assert.match(entryOf(picker, key), new RegExp(`hint:\\s*FRAMEWORK_LABEL\\.${key}\\b`), key);
    }
  });
});

describe("header Frameworks menu layout", () => {
  const menu = read("src/app/sections/FrameworksMenu.tsx");
  const css = read("src/app/landing.css");
  const rule = (selector) => {
    const start = css.search(
      new RegExp(`^${selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*\\{`, "m"),
    );
    assert.ok(start >= 0, `no ${selector} rule`);
    return css.slice(start, css.indexOf("}", start));
  };

  it("is wide enough for the longest install command", () => {
    // 30 chars at 7.2px plus 78px of item chrome, two columns, 4px gap, 24px padding, 1px border, the 220px aside, 2px of borders.
    const width = Number(rule(".cy-nav-panel-fw").match(/(?:^|[\s;])width:\s*(\d+)px/)?.[1]);
    assert.ok(width >= 840, `panel is ${width}px wide, needs at least 840px`);
  });

  it("opens from the header bar's left gutter, like the Integrations menu", () => {
    assert.match(rule(".cy-nav-panel-fw"), /left:\s*var\(--cy-space-gutter\)/);
    assert.match(menu, /className="cy-nav-dd-wide"/);
  });

  it("opens at the same height below the bar as the Integrations menu", () => {
    const top = (selector) => rule(selector).match(/(?:^|[\s;])top:\s*([^;]+);/)?.[1];
    assert.ok(top(".cy-nav-panel-int"), "the Integrations panel sets no top");
    assert.equal(top(".cy-nav-panel-fw"), top(".cy-nav-panel-int"));
  });
});
