import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

// The catalog is TypeScript and these tests are plain scripts, so they read its source text.
// What they guard: the list the menu, hub and count read is exactly what `@cookieyes/scripts`
// exports and what the integrations pages document, so a new vendor added to one place and
// forgotten in another fails here, not in front of a reader.

const webRoot = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const repoRoot = join(webRoot, "..", "..");
const read = (path) => readFileSync(path, "utf8");

const catalogSource = read(join(webRoot, "src/lib/integrations-catalog.ts"));
const pagesDir = join(webRoot, "content/shared/integrations");

/** Framework lists the catalog names once and reuses: `const NAME: readonly Framework[] = [...]`. */
function frameworkConstants() {
  const frameworks = JSON.parse(
    /FRAMEWORKS = (\[[^\]]*\])/
      .exec(read(join(webRoot, "src/lib/framework-docs.ts")))[1]
      .replace(/,\s*\]$/, "]"),
  );
  const constants = { FRAMEWORKS: frameworks };
  for (const match of catalogSource.matchAll(
    /const (\w+): readonly Framework\[\] =\s*(\[[^\]]*\]|\w+);/g,
  )) {
    constants[match[1]] = match[2].startsWith("[")
      ? JSON.parse(match[2].replace(/,\s*\]$/, "]"))
      : constants[match[2]];
  }
  return constants;
}

/** The `INTEGRATIONS` entries, one object literal per line. */
function entries() {
  const constants = frameworkConstants();
  const block = /export const INTEGRATIONS[^=]*= \[([\s\S]*?)\n\];/.exec(catalogSource);
  assert.ok(block, "no INTEGRATIONS list found");
  return [...block[1].matchAll(/^\s*\{(.*)\},?$/gm)].map((line) => {
    const body = line[1];
    const field = (name) => new RegExp(`${name}: "([^"]*)"`).exec(body)?.[1];
    const exportsMatch = /exports: \[([^\]]*)\]/.exec(body);
    const frameworksMatch = /frameworks: (\w+)/.exec(body);
    assert.ok(exportsMatch && frameworksMatch, `unparsable entry: ${body}`);
    assert.ok(frameworksMatch[1] in constants, `unknown framework list ${frameworksMatch[1]}`);
    return {
      slug: field("slug"),
      name: field("name"),
      group: field("group"),
      kind: field("kind"),
      category: /category: null/.test(body) ? null : field("category"),
      exports: [...exportsMatch[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]),
      frameworks: constants[frameworksMatch[1]],
    };
  });
}

/** Value (non-type) names exported by the scripts package's entry point. */
function scriptsExports() {
  const source = read(join(repoRoot, "sdk/scripts/src/index.ts"));
  const names = [];
  for (const block of source.matchAll(/export \{([^}]*)\}/g)) {
    for (const item of block[1].split(",")) {
      const name = item.trim();
      if (name && !name.startsWith("type ")) names.push(name);
    }
  }
  return names;
}

/** The scripts module each value export comes from: `ga4` → `google.ts`. */
function scriptsModules() {
  const source = read(join(repoRoot, "sdk/scripts/src/index.ts"));
  const modules = {};
  for (const block of source.matchAll(/export \{([^}]*)\} from "\.\/([\w-]+)\.js"/g)) {
    for (const item of block[1].split(",")) {
      const name = item.trim();
      if (name && !name.startsWith("type ")) modules[name] = `${block[2]}.ts`;
    }
  }
  return modules;
}

function frontMatter(file) {
  const source = read(join(pagesDir, file));
  return {
    title: /^title: (.*)$/m.exec(source)?.[1],
    frameworks: JSON.parse(/^frameworks: (\[.*\])$/m.exec(source)[1].replace(/(\w+)/g, '"$1"')),
  };
}

const list = entries();
const internals = JSON.parse(
  /SCRIPTS_INTERNALS: readonly string\[\] = (\[[^\]]*\])/.exec(catalogSource)[1],
);
const custom = /CUSTOM_INTEGRATION = \{[\s\S]*?exports: (\[[^\]]*\])/.exec(catalogSource);

describe("integrations catalog", () => {
  it("gives every entry a one-line hub blurb", () => {
    for (const entry of list) {
      const blurb = new RegExp(`slug: "${entry.slug}"[^}]*blurb: "([^"]+)"`).exec(catalogSource);
      assert.ok(blurb?.[1]?.endsWith("."), entry.slug);
    }
  });

  it("lists every slug once and only in a known group", () => {
    const slugs = list.map((entry) => entry.slug);
    assert.equal(new Set(slugs).size, slugs.length);
    const groups = JSON.parse(
      /INTEGRATION_GROUPS[^=]*= (\[[^\]]*\])/.exec(catalogSource)[1].replace(/,\s*\]$/, "]"),
    );
    for (const entry of list) assert.ok(groups.includes(entry.group), entry.slug);
  });

  it("covers every value export of @cookieyes/scripts, and only those", () => {
    const claimed = [
      ...list.flatMap((entry) => entry.exports),
      ...JSON.parse(custom[1]),
      ...internals,
    ];
    const shipped = scriptsExports();
    assert.deepEqual([...claimed].sort(), [...shipped].sort());
    assert.equal(new Set(claimed).size, claimed.length, "an export is claimed twice");
  });

  it("matches the integrations pages: same slugs, titles and frameworks", () => {
    const pages = readdirSync(pagesDir)
      .filter(
        (file) =>
          file.endsWith(".mdx") && file !== "index.mdx" && file !== "custom-integration.mdx",
      )
      .map((file) => file.replace(/\.mdx$/, ""));
    assert.deepEqual(list.map((entry) => entry.slug).sort(), pages.sort());
    for (const entry of list) {
      const page = frontMatter(`${entry.slug}.mdx`);
      assert.equal(entry.name, page.title, entry.slug);
      assert.deepEqual([...entry.frameworks].sort(), [...page.frameworks].sort(), entry.slug);
    }
  });

  it("is the sidebar's list of pages", () => {
    const meta = JSON.parse(read(join(pagesDir, "meta.json")));
    const pagesInOrder = meta.pages.filter((page) => !page.startsWith("---"));
    const inSidebar = pagesInOrder.filter(
      (page) => page !== "index" && page !== "custom-integration" && page !== "google-consent-mode",
    );
    assert.deepEqual(
      list
        .map((entry) => entry.slug)
        .filter((slug) => slug !== "google-consent-mode")
        .sort(),
      [...inSidebar].sort(),
    );
    assert.ok(pagesInOrder.includes("google-consent-mode"));
    assert.ok(pagesInOrder.includes("custom-integration"));
  });

  it("gives every script integration the default category its scripts module applies", () => {
    const modules = scriptsModules();
    for (const entry of list) {
      if (
        entry.kind === "embed" ||
        ["google-consent-mode", "cloudflare-zaraz"].includes(entry.slug)
      ) {
        assert.equal(entry.category, null, `${entry.slug} should have no category`);
        continue;
      }
      assert.ok(entry.category, `${entry.slug} has no category`);
      const module = modules[entry.exports[0]];
      assert.ok(module, `no scripts module for ${entry.exports[0]}`);
      assert.ok(
        read(join(repoRoot, "sdk/scripts/src", module)).includes(`?? "${entry.category}"`),
        `${entry.slug}: ${module} has no "${entry.category}" default`,
      );
    }
  });

  it("counts every entry the menu lists, embeds included", () => {
    assert.match(
      catalogSource,
      /export function integrationCount\(\): number \{\n {2}return INTEGRATIONS\.length;\n\}/,
    );
  });

  it("gives script integrations their exports and embeds none", () => {
    const loaded = list.filter((entry) => entry.kind === "integration");
    assert.ok(loaded.length > 0);
    assert.ok(
      list.filter((entry) => entry.kind === "embed").every((entry) => entry.exports.length === 0),
    );
    assert.ok(loaded.every((entry) => entry.exports.length > 0));
  });
});
