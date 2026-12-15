import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

const webDir = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const read = (rel) => readFileSync(join(webDir, rel), "utf8");

const FRAMEWORKS = [
  "nextjs",
  "react",
  "vue",
  "nuxt",
  "svelte",
  "sveltekit",
  "astro",
  "tanstackstart",
  "core",
];
const EM_DASH = "—";

describe("robots.txt", () => {
  const src = read("src/app/robots.txt/route.ts");

  it("lists the Agentmap as a comment so it is not an unknown directive", () => {
    assert.match(src, /`# Agentmap: \$\{SITE_URL\}\/\.well-known\/ai-catalog\.json`/);
    assert.doesNotMatch(src, /^\s*`Agentmap:/m);
  });

  it("puts the Agentmap comment on line 22 of the served file", () => {
    // Line count: group 1 (1 + 3 rules + blank), 11 crawlers + 3 rules + blank, Sitemap, Agentmap.
    const block = src.match(/AI_CRAWLERS = \[([\s\S]*?)\];/)[1];
    const crawlers = (block.match(/"[A-Za-z-]+"/g) ?? []).length;
    assert.equal(1 + 3 + 1 + crawlers + 3 + 1 + 1 + 1, 22);
  });

  it("keeps every directive unchanged", () => {
    for (const line of [
      '"Allow: /"',
      '"Disallow: /api/"',
      '"Content-Signal: search=yes, ai-input=yes, ai-train=yes"',
      "/sitemap.xml`",
      "User-agent: *",
    ]) {
      assert.ok(src.includes(line), `missing ${line}`);
    }
  });

  it("says adding .md to a page address returns Markdown", () => {
    assert.match(src, /# Markdown: add \.md to a page address/);
  });
});

describe("llms.txt", () => {
  it("opens by saying adding .md to a page address returns Markdown", () => {
    const src = read("src/app/llms.txt/route.ts");
    assert.match(src, /add \\`\.md\\` to its address/);
  });
});

describe("Markdown page headers", () => {
  for (const page of ["home", "playground"]) {
    it(`${page} says to add .md to a docs page address`, () => {
      assert.match(read(`content/pages/${page}.md`), /add `\.md` to a docs page address/);
    });
  }
});

describe("AI coding assistants page", () => {
  const shared = read("content/shared/ai-agents.mdx");

  it("mentions the assistant links and the .md addresses", () => {
    for (const name of ["ChatGPT", "Claude", "T3 Chat", "v0", "Cursor"]) {
      assert.ok(shared.includes(name), `missing ${name}`);
    }
    assert.match(shared, /Add `\.md` to any docs address/);
  });

  for (const fw of FRAMEWORKS) {
    it(`${fw} section includes the shared text`, () => {
      assert.match(
        read(`content/docs/${fw}/ai-agents.mdx`),
        /<include>\.\.\/\.\.\/shared\/ai-agents\.mdx<\/include>/,
      );
    });
  }
});

describe("changed docs text", () => {
  it("contains no em dashes", () => {
    for (const rel of [
      "src/app/robots.txt/route.ts",
      "src/app/llms.txt/route.ts",
      "content/shared/ai-agents.mdx",
      "content/pages/home.md",
      "content/pages/playground.md",
    ]) {
      assert.ok(!read(rel).includes(EM_DASH), `em dash in ${rel}`);
    }
  });
});
