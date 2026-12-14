/**
 * Builds the changelog pages from the package CHANGELOG.md files.
 *
 * Those files are written by changesets on every release and are the only record
 * of what shipped. Until now the docs restated them by hand in MDX, which is how
 * the site fell five releases behind: publishing a release and describing it were
 * two separate jobs, and only one of them was automated.
 *
 * Releases are grouped and addressed by the date they were published, read from
 * `tools/changelog/release-dates.json` (see tools/changelog/collect-dates.mjs).
 * There is no invented "v1.4.0"-style umbrella number: every version a reader sees
 * is one they can pass to npm.
 *
 * Output is `apps/web/content/docs/changelog/`: index, one page per release, and
 * meta.json for the sidebar. The whole directory is generated and gitignored.
 */

import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  groupReleases,
  longDate,
  releaseName as modelReleaseName,
  orderPackages,
  releaseTitle,
  splitMonths,
} from "./changelog-model.mjs";
import { replaceEmDashes } from "./lib/replace-em-dashes.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(here, "..", "..", "..");
const sdkDir = join(repoRoot, "sdk");
const outDir = join(here, "..", "content", "docs", "changelog");

function fail(message) {
  process.stderr.write(`[generate-changelog] ${message}\n`);
  process.exit(1);
}

const datesFile = join(repoRoot, "tools", "changelog", "release-dates.json");
if (!existsSync(datesFile)) {
  fail(`no release dates at ${datesFile}. Run \`pnpm changelog:dates\` and commit the result.`);
}
const releaseDates = JSON.parse(readFileSync(datesFile, "utf8"));
// Each date becomes a page slug, a filename and MDX attribute text, so anything but a plain
// calendar date stops the build here.
for (const [tag, date] of Object.entries(releaseDates)) {
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    fail(`release date for ${tag} is not YYYY-MM-DD: ${JSON.stringify(date)}`);
  }
}

// The one authored part of the changelog: see the file's own note. Optional: a
// release with no line is labelled by its package version alone.
const titlesFile = join(repoRoot, "tools", "changelog", "release-titles.json");
const releaseTitles = existsSync(titlesFile) ? JSON.parse(readFileSync(titlesFile, "utf8")) : {};

/**
 * Points links at a docs page's source on GitHub to the page itself. The package
 * changelogs link to the MDX file because they are also read on GitHub and npm, but that
 * path moves whenever the docs are reorganised, and the site has the page anyway.
 */
function siteLinks(body) {
  return body.replace(
    /https:\/\/github\.com\/cookieyes\/cookieyes\/blob\/main\/apps\/web\/content\/(?:docs|shared)\/([\w/-]+?)(?:\/index)?\.mdx/g,
    "/docs/$1",
  );
}

/**
 * A changeset body is written into MDX as it is, where a raw `<` or `{` outside code would
 * be read as JSX or an expression. Fails the build on one instead of emitting a broken or
 * injected page.
 */
function assertPlainMdx(body, id) {
  const prose = body.replace(/```[\s\S]*?```/g, "").replace(/`[^`\n]*`/g, "");
  if (/[<{]/.test(prose)) {
    fail(`changeset ${id} has a raw '<' or '{' outside a code span. Wrap it in backticks.`);
  }
}

/**
 * Splits one CHANGELOG.md into `version -> [{ bump, id, body }]`.
 *
 * Every version is a key, including one whose only entries were dependency bumps:
 * it was still published, so it belongs in that release's Install list.
 *
 * The dependency-bump entries themselves are dropped: "Updated dependencies
 * [abc1234]" and the `- @cookieyes/core@0.7.0` lines under it say only that a
 * sibling moved, which the Install list already shows.
 */
function parseChangelog(markdown) {
  const versions = new Map();
  const versionBlocks = markdown.split(/^## (?=\S)/m).slice(1);

  for (const block of versionBlocks) {
    const version = block.slice(0, block.indexOf("\n")).trim();
    const entries = [];
    versions.set(version, entries);
    for (const kindBlock of block.split(/^### /m).slice(1)) {
      const heading = kindBlock.slice(0, kindBlock.indexOf("\n")).trim();
      const bump = heading.replace(/ Changes$/, "").toLowerCase();
      const lines = kindBlock.slice(kindBlock.indexOf("\n") + 1).split("\n");

      let current = null;
      const flush = () => {
        if (!current) return;
        const text = current.join("\n").trim();
        // Changesets prefixes each entry with its changeset id, which is how the
        // same change is recognised across the packages it touched.
        const match = /^([0-9a-f]{7,40}): ([\s\S]*)$/.exec(text);
        if (match?.[2]) {
          assertPlainMdx(match[2], match[1]);
          entries.push({ bump, id: match[1], body: siteLinks(match[2]) });
        }
        current = null;
      };

      for (const line of lines) {
        if (line.startsWith("- ")) {
          flush();
          if (line.startsWith("- Updated dependencies")) continue;
          current = [line.slice(2)];
        } else if (current) {
          // Continuation lines are indented two spaces by changesets; un-indent them
          // so the body is valid markdown on its own.
          current.push(line.startsWith("  ") ? line.slice(2) : line);
        }
      }
      flush();
    }
  }
  return versions;
}

/** Collect every dated release, keyed by date. */
const releases = new Map();
const undated = [];
const upcoming = [];

for (const dir of readdirSync(sdkDir)) {
  const manifestPath = join(sdkDir, dir, "package.json");
  const changelogPath = join(sdkDir, dir, "CHANGELOG.md");
  if (!existsSync(manifestPath) || !existsSync(changelogPath)) continue;

  const { name, version: currentVersion } = JSON.parse(readFileSync(manifestPath, "utf8"));
  // A package with no tag at all has never been released through the workflow, so
  // it has nothing to appear in the changelog for: @cookieyes/test is one.
  const everReleased = Object.keys(releaseDates).some((tag) => tag.startsWith(`${name}@`));
  if (!everReleased) continue;

  for (const [version, entries] of parseChangelog(readFileSync(changelogPath, "utf8"))) {
    const date = releaseDates[`${name}@${version}`];
    if (!date) {
      // The version package.json is at, with no tag yet, is the next release: the
      // "Version Packages" PR bumps both before anything is published, and the date only
      // exists once the release workflow tags it. It is left out until then. An undated
      // version that is not the current one really was released without a date.
      if (version === currentVersion) upcoming.push(`${name}@${version}`);
      else undated.push(`${name}@${version}`);
      continue;
    }
    if (!releases.has(date)) releases.set(date, { date, packages: new Map(), changes: new Map() });
    const release = releases.get(date);
    release.packages.set(name, version);

    for (const entry of entries) {
      // Keyed by id *and* body. The id is the commit's short sha, so every change
      // released in the same commit shares one: keying by id alone silently
      // collapsed four separate changes into one. The body is what is actually
      // identical when one change lands in several packages.
      const key = `${entry.id}::${entry.body}`;
      const existing = release.changes.get(key);
      // One change lands in several packages. Keep it once, under the largest bump
      // it caused, and remember every package it moved.
      if (existing) {
        existing.packages.add(name);
        if (rank(entry.bump) > rank(existing.bump)) existing.bump = entry.bump;
      } else {
        release.changes.set(key, { ...entry, packages: new Set([name]) });
      }
    }
  }
}

function rank(bump) {
  return bump === "major" ? 3 : bump === "minor" ? 2 : 1;
}

if (upcoming.length > 0) {
  process.stdout.write(
    `[generate-changelog] not yet released, left out until dated: ${upcoming.join(", ")}\n` +
      "  After the release, run `pnpm changelog:dates` and commit tools/changelog/release-dates.json.\n",
  );
}
if (undated.length > 0) {
  fail(
    `these released versions have no date:\n  ${[...new Set(undated)].join("\n  ")}\n` +
      "  Run `pnpm changelog:dates` and commit tools/changelog/release-dates.json.",
  );
}
if (releases.size === 0) fail("no releases found. Are the package CHANGELOG.md files present?");

const ordered = [...releases.values()].sort((a, b) => b.date.localeCompare(a.date));

/** "@cookieyes/react" -> "react", the short name ReleaseInstall renders. */
function shortName(name) {
  return name.replace("@cookieyes/", "");
}

/** The model's view of a release: short package names, no change data. */
function modelOf(release) {
  return {
    date: release.date,
    packages: [...release.packages.entries()].map(([name, version]) => ({
      name: shortName(name),
      version,
    })),
  };
}

function releaseName(release) {
  return modelReleaseName(modelOf(release));
}
function releaseLabel(release) {
  return releaseTitle(modelOf(release), releaseTitles);
}
function orderedPackages(release) {
  return orderPackages(modelOf(release));
}

/**
 * The changeset's opening sentence, which is its own summary of itself.
 *
 * The card renders plain text, so the inline markdown a changeset author used:
 * backticks, bold, italics: is stripped rather than shown as punctuation.
 */
function summarise(body) {
  const firstLine = body.split("\n", 1)[0].trim();
  const sentence = /^(.+?[.!?])(\s|$)/.exec(firstLine);
  return (sentence?.[1] ?? firstLine).replace(/\*\*|[`_*]/g, "");
}

function changesByBump(release) {
  const all = [...release.changes.values()];
  return [
    { label: "Minor", items: all.filter((c) => c.bump === "major" || c.bump === "minor") },
    { label: "Patch", items: all.filter((c) => c.bump === "patch") },
  ].filter((group) => group.items.length > 0);
}

/** JSON is valid JSX expression syntax, and safely escapes whatever is in the text. */
function jsx(value) {
  return JSON.stringify(value);
}

function releasePage(release) {
  const name = releaseName(release);
  const headline = releaseTitles[release.date];
  const lines = [
    "---",
    // The full label titles the sidebar entry and the breadcrumb; the page's own h1
    // shows just the part before the colon, which the docs route already handles.
    `title: ${jsx(releaseLabel(release))}`,
    `description: ${jsx(`${headline ?? name}. The CookieYes SDK release of ${longDate(release.date)}.`)}`,
    "---",
    "",
    `<ReleaseBadges date="${release.date}" />`,
    "",
    `<ReleaseSummary headline=${jsx(headline ?? name)}>`,
    `This release published ${orderedPackages(release)
      .map((p) => `\`@cookieyes/${p.name}@${p.version}\``)
      .join(", ")
      .replace(/, ([^,]*)$/, " and $1")}.`,
    "</ReleaseSummary>",
    "",
    "<ReleaseRule />",
    "",
    "## Install",
    "",
    `<ReleaseInstall packages={${JSON.stringify(orderedPackages(release))}} />`,
    "",
  ];

  for (const group of changesByBump(release)) {
    lines.push(`## ${group.label} changes`, "");
    for (const change of group.items) {
      lines.push(change.body.trim(), "");
      lines.push(
        `*In ${[...change.packages]
          .map((n) => `\`${n}\``)
          .sort()
          .join(", ")}.*`,
        "",
      );
    }
  }

  lines.push("## Source", "", `<ReleaseSource version=${jsx(name)} />`, "");
  return lines.join("\n");
}

function indexCard(release) {
  const highlights = changesByBump(release).flatMap((group) =>
    group.items.map((change) => ({ kind: group.label, text: summarise(change.body) })),
  );
  const headline = releaseTitles[release.date];
  return [
    "<ChangelogEntry",
    `  version=${jsx(releaseName(release))}`,
    ...(headline ? [`  title=${jsx(headline)}`] : []),
    `  date="${release.date}"`,
    `  highlights={${JSON.stringify(highlights, null, 2).replace(/\n/g, "\n  ")}}`,
    "/>",
  ].join("\n");
}

function indexPage() {
  const lines = [
    "---",
    "title: Changelog",
    "description: All notable changes to the CookieYes SDK. Follows Keep a Changelog and Semantic Versioning.",
    "---",
    "",
    '<div className="cy-doc-cl-page">',
    "",
  ];

  const byDate = new Map(ordered.map((r) => [r.date, r]));
  const { recent, older } = splitMonths(groupReleases(ordered.map(modelOf)));
  const monthBlock = (group) => {
    lines.push(`## ${group.label}`, "");
    for (const item of group.releases) lines.push(indexCard(byDate.get(item.date)), "");
  };
  for (const group of recent) monthBlock(group);
  if (older.length > 0) {
    lines.push("<ChangelogOlder>", "");
    for (const group of older) monthBlock(group);
    lines.push("</ChangelogOlder>", "");
  }

  lines.push("</div>", "");
  return lines.join("\n");
}

function metaJson() {
  // "index" stays: it is what binds this folder's `root: true` to the changelog pages,
  // and dropping it makes the sidebar fall back to the whole docs tree. Its own nav
  // link is hidden in CSS instead, so the sidebar lists releases and nothing else.
  const pages = ["index"];
  for (const group of groupReleases(ordered.map(modelOf))) {
    pages.push(`--- ${group.label} ---`);
    for (const release of group.releases) pages.push(release.date);
  }
  return `${JSON.stringify({ title: "Changelog", root: true, pages }, null, 2)}\n`;
}

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "index.mdx"), replaceEmDashes(indexPage()));
writeFileSync(join(outDir, "meta.json"), metaJson());
for (const release of ordered) {
  // The release text is copied from the packages' own CHANGELOG.md files; the site
  // prints it with plain punctuation, and those files are left as written.
  writeFileSync(join(outDir, `${release.date}.mdx`), replaceEmDashes(releasePage(release)));
}

process.stdout.write(
  `[generate-changelog] ${ordered.length} releases, ${ordered[0].date} to ${
    ordered[ordered.length - 1].date
  }\n`,
);
