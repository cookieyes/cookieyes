import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import {
  absolutiseLinks,
  archArrowMarkdown,
  backendEndpointsMarkdown,
  backendFieldsMarkdown,
  backendOptionsMarkdown,
  cssBlockMarkdown,
  cssTokensMarkdown,
  expandPackageManagers,
  flattenDocComponents,
  hardcodedColorsMarkdown,
  ifOmittedSentence,
  linkListMarkdown,
  markdownHeader,
  markdownTable,
  stripMdxComments,
} from "../framework-docs.ts";

const base = {
  title: "Installation",
  url: "https://developers.cookieyes.com/docs/react/getting-started/installation",
  pkg: "react",
  version: "1.2.3",
  released: "2026-05-01",
};

describe("markdownHeader", () => {
  it("opens with the title, the live address and the package line", () => {
    assert.equal(
      markdownHeader(base),
      "# Installation\n\nURL: https://developers.cookieyes.com/docs/react/getting-started/installation\nPackage: @cookieyes/react 1.2.3 (released 2026-05-01)\n",
    );
  });

  it("omits the release parenthetical when no date is known", () => {
    const out = markdownHeader({ ...base, released: undefined });
    assert.match(out, /\nPackage: @cookieyes\/react 1\.2\.3\n$/);
    assert.doesNotMatch(out, /released/);
  });

  it("names core as @cookieyes/core", () => {
    assert.match(markdownHeader({ ...base, pkg: "core" }), /Package: @cookieyes\/core 1\.2\.3/);
  });

  it("leaves the package line out for a page with no package", () => {
    const out = markdownHeader({ title: "Changelog", url: base.url });
    assert.doesNotMatch(out, /Package:/);
    assert.match(out, /^# Changelog\n\nURL: /);
  });
});

const npmFence = (cmd) => `\`\`\`npm\n${cmd}\n\`\`\`\n`;
const blocks = (md) =>
  [...md.matchAll(/^(\w+):\n\n```bash\n([\s\S]*?)\n```$/gm)].map((m) => [m[1], m[2]]);

describe("expandPackageManagers", () => {
  it("turns an install fence into four labelled blocks", () => {
    assert.deepEqual(blocks(expandPackageManagers(npmFence("npm install @cookieyes/react"))), [
      ["npm", "npm install @cookieyes/react"],
      ["pnpm", "pnpm add @cookieyes/react"],
      ["yarn", "yarn add @cookieyes/react"],
      ["bun", "bun add @cookieyes/react"],
    ]);
  });

  it("converts the dev-dependency form", () => {
    const got = blocks(
      expandPackageManagers(npmFence("npm install --save-dev @cookieyes/devtools")),
    );
    assert.deepEqual(
      got.map(([, c]) => c),
      [
        "npm install --save-dev @cookieyes/devtools",
        "pnpm add -D @cookieyes/devtools",
        "yarn add -D @cookieyes/devtools",
        "bun add --dev @cookieyes/devtools",
      ],
    );
  });

  it("converts npx, keeping every argument", () => {
    const got = blocks(
      expandPackageManagers(npmFence("npx @cookieyes/cli init --yes --regulation GDPR")),
    );
    assert.deepEqual(
      got.map(([, c]) => c),
      [
        "npx @cookieyes/cli init --yes --regulation GDPR",
        "pnpm dlx @cookieyes/cli init --yes --regulation GDPR",
        "yarn dlx @cookieyes/cli init --yes --regulation GDPR",
        "bunx @cookieyes/cli init --yes --regulation GDPR",
      ],
    );
  });

  it("converts npm run, bare install and uninstall", () => {
    const cmds = (c) => blocks(expandPackageManagers(npmFence(c))).map(([, x]) => x);
    assert.deepEqual(cmds("npm run build"), [
      "npm run build",
      "pnpm run build",
      "yarn run build",
      "bun run build",
    ]);
    assert.deepEqual(cmds("npm install"), [
      "npm install",
      "pnpm install",
      "yarn install",
      "bun install",
    ]);
    assert.deepEqual(cmds("npm uninstall x"), [
      "npm uninstall x",
      "pnpm remove x",
      "yarn remove x",
      "bun remove x",
    ]);
  });

  it("leaves other fences and their language and title alone", () => {
    const md = '```tsx title="app/layout.tsx"\nnpm install x\n```\n';
    assert.equal(expandPackageManagers(md), md);
  });
});

describe("stripMdxComments", () => {
  it("removes single and multi-line comments from prose", () => {
    const md = "Before\n\n{/* one\n   two */}\n\nAfter {/* inline */}text\n";
    assert.equal(stripMdxComments(md), "Before\n\nAfter text\n");
  });

  it("never touches a comment inside a code fence", () => {
    const md = "```tsx\n{/* keep me */}\n```\n";
    assert.equal(stripMdxComments(md), md);
  });

  it("copes with a fence marker inside a comment", () => {
    const md = "{/* the ```npm fences\n   below */}\n\ntext\n";
    assert.equal(stripMdxComments(md), "text\n");
  });
});

describe("markdownTable", () => {
  it("escapes pipes and flattens newlines in cells", () => {
    assert.equal(
      markdownTable(["A", "B"], [["`'x' | 'y'`", "one\ntwo"]]),
      "| A | B |\n| --- | --- |\n| `'x' \\| 'y'` | one two |",
    );
  });

  it("escapes backslashes so a trailing backslash cannot unescape the next pipe", () => {
    assert.equal(markdownTable(["A"], [["a\\|b"]]), "| A |\n| --- |\n| a\\\\\\|b |");
  });
});

describe("flattenDocComponents", () => {
  const tables = (tag, attrs) =>
    tag === "ConfigOptionsTable" ? `TABLE(${attrs.group})` : undefined;

  it("turns a Card into a Markdown link", () => {
    assert.equal(
      flattenDocComponents('<Card href="/docs/x" title="t">\n  Read more\n</Card>', tables),
      "[Read more](/docs/x)",
    );
  });

  it("replaces a reference table with the table for its props", () => {
    assert.equal(
      flattenDocComponents('a\n\n<ConfigOptionsTable group="setup" />\n\nb', tables),
      "a\n\nTABLE(setup)\n\nb",
    );
  });

  it("drops a table component that has no Markdown form", () => {
    assert.doesNotMatch(flattenDocComponents("<BackendOptionsTable />", tables), /</);
  });

  it("keeps the text of HookCard, ArchBox and Callout", () => {
    const md = [
      '<HookCard name="useConsent()" returns="CookieYesSnapshot">',
      "",
      "The visitor's consent.",
      "",
      "</HookCard>",
      "<ArchRow>",
      "    <ArchBox>Your application</ArchBox>",
      "</ArchRow>",
      '<Callout type="warn" title="Careful">',
      "Body text.",
      "</Callout>",
    ].join("\n");
    const out = flattenDocComponents(md, tables);
    assert.doesNotMatch(out, /<|>/);
    assert.match(out, /\*\*`useConsent\(\)`\*\* returns `CookieYesSnapshot`/);
    assert.match(out, /The visitor's consent\./);
    assert.match(out, /^Your application$/m);
    assert.match(out, /\*\*Careful\*\*\n\nBody text\./);
  });

  it("handles an attribute value holding a greater-than sign", () => {
    assert.doesNotMatch(flattenDocComponents("<Widget on={(a) => a}>hi</Widget>", tables), /</);
  });

  it("leaves code fences and inline code untouched", () => {
    const md =
      "```tsx\n<CookieYesRoot config={c}>\n  <Banner />\n</CookieYesRoot>\n```\n\nUse `<CookieYesRoot>` here.\n";
    assert.equal(flattenDocComponents(md, tables), md);
  });
});

describe("absolutiseLinks", () => {
  const origin = "https://developers.cookieyes.com";

  it("makes root-relative links absolute", () => {
    assert.equal(
      absolutiseLinks("See [Hooks](/docs/react/hooks#a) and [def]: x\n", origin),
      `See [Hooks](${origin}/docs/react/hooks#a) and [def]: x\n`,
    );
  });

  it("leaves anchors, external and protocol-relative links alone", () => {
    const md = "[a](#top) [b](https://example.com/x) [c](//cdn.example.com/y)\n";
    assert.equal(absolutiseLinks(md, origin), md);
  });

  it("leaves links inside code fences alone", () => {
    const md = "```md\n[a](/docs/x)\n```\n";
    assert.equal(absolutiseLinks(md, origin), md);
  });

  it("handles a link whose text is inline code", () => {
    assert.equal(absolutiseLinks("[`x`](/docs/y)", origin), `[\`x\`](${origin}/docs/y)`);
  });
});

describe("ifOmittedSentence", () => {
  it("is empty when nothing is recorded", () => {
    for (const v of [undefined, null, "", "   "]) assert.equal(ifOmittedSentence(v), "");
  });

  it("prefixes a recorded value", () => {
    assert.equal(ifOmittedSentence("Nothing renders."), " If omitted: Nothing renders.");
  });
});

describe("generated reference Markdown", () => {
  it("renders backend options with defaults and requirement", () => {
    const out = backendOptionsMarkdown([
      { path: "a", type: "string", required: true, default: null, description: "d" },
      { path: "b", type: "A | B", required: false, default: '"x"', description: "e" },
    ]);
    assert.match(out, /^\| Option \| Type \| Required \| Default \| Description \|/);
    assert.match(out, /\| `a` \| `string` \| Yes \| - \| d \|/);
    assert.match(out, /\| `b` \| `A \\\| B` \| No \| `"x"` \| e \|/);
  });

  it("renders endpoints, joining the description to the summary", () => {
    const out = backendEndpointsMarkdown([
      { method: "POST", path: "/c", access: "Public", summary: "Save", description: "Extra." },
      { method: "GET", path: "/d", access: "Owner key", summary: "Read", description: "" },
    ]);
    assert.match(out, /\| `POST \/c` \| Public \| Save\. Extra\. \|/);
    assert.match(out, /\| `GET \/d` \| Owner key \| Read \|/);
  });

  it("renders backend fields", () => {
    assert.match(
      backendFieldsMarkdown([
        { name: "id", type: "string", personalData: "No", description: "Key" },
      ]),
      /\| `id` \| `string` \| No \| Key \|/,
    );
  });

  it("renders CSS tokens, marking derived keys and unchanged dark values", () => {
    const out = cssTokensMarkdown([
      {
        name: "--cy-a",
        type: "color",
        configKey: null,
        description: "d",
        defaultLight: "#fff",
        defaultDark: null,
      },
      {
        name: "--cy-b",
        type: "color",
        configKey: "bKey",
        description: "e",
        defaultLight: "#000",
        defaultDark: "#111",
      },
    ]);
    assert.match(out, /\| `--cy-a` \| `color` \| derived \| `#fff` \| unchanged \| d \|/);
    assert.match(out, /\| `--cy-b` \| `color` \| `bKey` \| `#000` \| `#111` \| e \|/);
  });

  it("renders hardcoded colours with the follow-up flag", () => {
    const out = hardcodedColorsMarkdown([
      {
        selector: ".x",
        property: "color",
        value: "red",
        plainLanguageName: "the thing",
        overrideSelector: ".y",
        overrideNote: "Wins.",
        followUpCandidate: true,
      },
    ]);
    assert.match(
      out,
      /the thing \(no dedicated token yet\) \| `\.x \{ color: red; \}` \| `\.y` Wins\./,
    );
  });

  it("fences a CSS block", () => {
    assert.equal(cssBlockMarkdown(":root {}\n"), "```css\n:root {}\n```");
  });

  it("lists links with their blurbs and draws arrows", () => {
    assert.equal(
      linkListMarkdown([{ name: "A", href: "/docs/a", blurb: "Does a." }]),
      "- [A](/docs/a): Does a.",
    );
    assert.equal(archArrowMarkdown({ direction: "down", label: "renders" }), "\u2193 renders");
    assert.equal(archArrowMarkdown({}), "\u2192");
  });
});

describe("reference Markdown has no empty sections", () => {
  it("a props description never ends in an empty or undefined 'If omitted'", () => {
    for (const v of [undefined, null, "", "  "]) {
      const out = `Desc.${ifOmittedSentence(v)}`;
      assert.doesNotMatch(out, /If omitted/);
      assert.doesNotMatch(out, /undefined/);
    }
  });

  it("each reference helper yields a header, a divider and one line per row", () => {
    const lines = (md) => md.split("\n").length;
    assert.equal(
      lines(
        backendFieldsMarkdown([
          { name: "a", type: "string", personalData: "No", description: "d" },
          { name: "b", type: "string", personalData: "Yes", description: "e" },
        ]),
      ),
      4,
    );
    assert.equal(lines(linkListMarkdown([{ name: "A", href: "/a", blurb: "x" }])), 1);
  });
});

describe("llms.txt opening", () => {
  const src = readFileSync(new URL("../../app/llms.txt/route.ts", import.meta.url), "utf8");

  it("has exactly one summary blockquote", () => {
    assert.equal(src.match(/^\s*"> /gm)?.length, 1);
  });

  it("still says adding .md to a page address returns Markdown", () => {
    assert.match(src, /add \\`\.md\\` to its address/);
  });
});
