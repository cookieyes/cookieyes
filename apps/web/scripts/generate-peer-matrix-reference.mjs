#!/usr/bin/env node
// Reads `matrix/matrix-results.json` (produced by the CI peer-dependency matrix) and
// `matrix/matrix.config.mjs` (the latter only to know which combination IDs *should* be present),
// then writes `apps/web/.generated/peer-matrix-reference.json` and injects marker-delimited
// markdown compatibility tables into `README.md`, `sdk/react/README.md`, `sdk/nextjs/README.md`,
// `sdk/vue/README.md`, `sdk/nuxt/README.md`, `sdk/svelte/README.md`, `sdk/sveltekit/README.md`, `sdk/astro/README.md` and
// `sdk/tanstackstart/README.md`. Combinations are split by `app`: the
// Next.js/React table goes to the root and the React and Next.js READMEs, the Vue table to the
// root and the Vue README, the Nuxt table to the root and the Nuxt README, the Svelte table to the root and the Svelte
// README, the SvelteKit table to the root and the SvelteKit README, the Astro table to the root and
// the Astro README, the TanStack Start table to the root and the TanStack Start README.
//
// Sibling to `generate-config-reference.mjs` / `generate-component-reference.mjs` /
// `generate-css-variables-reference.mjs`: same fail-closed discipline, adapted to this contract's
// failure modes. Fails closed (process.exit(1), naming the offending value) on any of:
//   1. missing results file
//   2. malformed JSON
//   3. schema mismatch (missing required top-level fields, `combinations` not an array)
//   4. zero combinations
//   5. combination count below a plausibility floor
//   6. `matrix/matrix.config.mjs` missing/unloadable (needed for the ID cross-check below)
//   7. the set of combination IDs in the results file doesn't exactly match the set of IDs in
//      matrix.config.mjs (missing and/or extra)
//   8. stale: `generatedAt` older than STALE_DAYS
//   9. not a full run: `subset !== "full"`
//  10. any combination missing a required field
//
// A missing or malformed results file must NEVER publish an empty or hand-stale table: that is
// the entire point of this generator.
//
// Modes:
//   node generate-peer-matrix-reference.mjs           write mode: updates .generated/*.json and
//                                                      injects/replaces the marker block in each README.
//   node generate-peer-matrix-reference.mjs --check    check mode: no writes; exits 1 with a diff
//                                                      if any target file is out of date.
//
// Path overrides (test-only: production always uses matrix/matrix-results.json and
// matrix/matrix.config.mjs relative to the repo root; these env vars exist so this generator is
// testable against a fixture without the producer's `matrix/` directory having landed yet):
//   PEER_MATRIX_RESULTS_PATH, PEER_MATRIX_CONFIG_PATH

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const webRoot = join(here, "..");
const repoRoot = join(webRoot, "..", "..");

const resultsPath = process.env.PEER_MATRIX_RESULTS_PATH
  ? resolveMaybeRelative(process.env.PEER_MATRIX_RESULTS_PATH)
  : join(repoRoot, "matrix", "matrix-results.json");
const configPath = process.env.PEER_MATRIX_CONFIG_PATH
  ? resolveMaybeRelative(process.env.PEER_MATRIX_CONFIG_PATH)
  : join(repoRoot, "matrix", "matrix.config.mjs");

const outDir = join(webRoot, ".generated");
const outFile = join(outDir, "peer-matrix-reference.json");

const README_TARGETS = [
  {
    path: join(repoRoot, "README.md"),
    kind: "root",
    apps: ["next", "vue", "nuxt", "svelte", "sveltekit", "astro", "tanstackstart"],
  },
  { path: join(repoRoot, "sdk", "react", "README.md"), kind: "package", apps: ["next"] },
  { path: join(repoRoot, "sdk", "nextjs", "README.md"), kind: "package", apps: ["next"] },
  { path: join(repoRoot, "sdk", "vue", "README.md"), kind: "package", apps: ["vue"] },
  { path: join(repoRoot, "sdk", "nuxt", "README.md"), kind: "package", apps: ["nuxt"] },
  { path: join(repoRoot, "sdk", "svelte", "README.md"), kind: "package", apps: ["svelte"] },
  { path: join(repoRoot, "sdk", "sveltekit", "README.md"), kind: "package", apps: ["sveltekit"] },
  { path: join(repoRoot, "sdk", "astro", "README.md"), kind: "package", apps: ["astro"] },
  {
    path: join(repoRoot, "sdk", "tanstackstart", "README.md"),
    kind: "package",
    apps: ["tanstackstart"],
  },
];

/** `generatedAt` older than this many days is treated as "the workflow stopped running." */
const STALE_DAYS = 45;
/** Plausibility floor: see the module doc comment above. */
const MIN_PLAUSIBLE_COMBINATIONS = 1;

const REQUIRED_TOP_LEVEL_FIELDS = [
  "schemaVersion",
  "generatedAt",
  "subset",
  "combinations",
  "summary",
];
const REQUIRED_COMBINATION_FIELDS = [
  "id",
  "role",
  "label",
  "packagesUnderTest",
  "requested",
  "resolved",
  "node",
  "packageManager",
  "moduleResolution",
  "outcome",
  "steps",
];
const REQUIRED_VERSION_FIELDS = {
  next: ["next", "react", "reactDom"],
  vue: ["vue"],
  // Only `nuxt` is requested; the Vue a Nuxt row shows is the one Nuxt resolved.
  nuxt: ["nuxt"],
  svelte: ["svelte", "vite", "vitePluginSvelte"],
  sveltekit: ["kit", "svelte", "vite", "vitePluginSvelte"],
  astro: ["astro", "adapterNode"],
  tanstackstart: ["start", "router", "react", "reactDom"],
};

/** A combination without an `app` field is a Next.js one, as in matrix.config.mjs. */
function appOf(combo) {
  return combo.app ?? "next";
}
const REQUIRED_STEP_FIELDS = [
  "install",
  "typePackageCheck",
  "typecheck",
  "build",
  "ssrRender",
  "jsdomBehaviour",
];

const MARKER_START =
  "<!-- PEER-MATRIX:START: generated by apps/web/scripts/generate-peer-matrix-reference.mjs from\n" +
  "     matrix/matrix-results.json. Do not hand-edit between these markers; run\n" +
  "     `pnpm generate:peer-matrix-readme` instead. -->";
const MARKER_END = "<!-- PEER-MATRIX:END -->";

const CHECK_MODE = process.argv.includes("--check");

function resolveMaybeRelative(p) {
  return p.startsWith("/") ? p : join(process.cwd(), p);
}

function fail(message) {
  console.error(`[generate-peer-matrix-reference] ${message}`);
  process.exit(1);
  // Unreachable, but keeps callers from needing to `return` after `fail(...)`.
  throw new Error(message);
}

function relRepo(p) {
  return relative(repoRoot, p);
}

// ---------------------------------------------------------------------------
// 1. Load + validate matrix-results.json
// ---------------------------------------------------------------------------

function loadResults() {
  if (!existsSync(resultsPath)) {
    fail(
      `no results file found at ${relRepo(resultsPath)}: run the peer-matrix workflow before ` +
        `publishing; refusing to publish an empty or fabricated table.`,
    );
  }

  const raw = readFileSync(resultsPath, "utf-8");

  let data;
  try {
    data = JSON.parse(raw);
  } catch (err) {
    fail(`${relRepo(resultsPath)} is not valid JSON: ${err.message}. Refusing to publish.`);
  }

  // Fail-closed check 3: schema mismatch.
  const missingTopLevel = REQUIRED_TOP_LEVEL_FIELDS.filter((f) => !(f in data));
  if (missingTopLevel.length > 0) {
    fail(
      `${relRepo(resultsPath)} is missing required top-level field(s): ${missingTopLevel.join(", ")}. ` +
        `This does not match the documented schema (the results-file schema): refusing to publish.`,
    );
  }
  if (!Array.isArray(data.combinations)) {
    fail(
      `${relRepo(resultsPath)}'s "combinations" field is not an array (got ${typeof data.combinations}): ` +
        `schema mismatch, refusing to publish.`,
    );
  }

  // Fail-closed check 4: zero combinations.
  if (data.combinations.length === 0) {
    fail(`${relRepo(resultsPath)} has zero combinations: refusing to publish an empty table.`);
  }

  // Fail-closed check 5: plausibility floor.
  if (data.combinations.length < MIN_PLAUSIBLE_COMBINATIONS) {
    fail(
      `${relRepo(resultsPath)} has ${data.combinations.length} combination(s), below the ` +
        `plausibility floor of ${MIN_PLAUSIBLE_COMBINATIONS}: generation "succeeded" but found ` +
        `(almost) nothing, which is itself the bug. Refusing to publish.`,
    );
  }

  return data;
}

// ---------------------------------------------------------------------------
// 2. Load matrix.config.mjs: only to know which combination IDs should exist
// ---------------------------------------------------------------------------

async function loadConfigCombinationIds() {
  if (!existsSync(configPath)) {
    fail(
      `could not find ${relRepo(configPath)}: needed to verify the results file covers every ` +
        `configured combination (and none stale/extra). Refusing to publish without it.`,
    );
  }
  let mod;
  try {
    mod = await import(pathToFileURL(configPath).href);
  } catch (err) {
    fail(`failed to load ${relRepo(configPath)}: ${err.message}. Refusing to publish.`);
  }
  if (!Array.isArray(mod.combinations) || mod.combinations.length === 0) {
    fail(
      `${relRepo(configPath)} exported no combinations (or a non-array "combinations"): cannot ` +
        `verify the results file's completeness. Refusing to publish.`,
    );
  }
  return new Set(mod.combinations.map((c) => c.id));
}

// ---------------------------------------------------------------------------
// 3. Cross-check IDs, staleness, subset, per-combination required fields
// ---------------------------------------------------------------------------

function crossCheckIds(data, configIds) {
  const resultIds = new Set(data.combinations.map((c) => c.id));
  const missing = [...configIds].filter((id) => !resultIds.has(id));
  const extra = [...resultIds].filter((id) => !configIds.has(id));
  if (missing.length > 0 || extra.length > 0) {
    fail(
      `${relRepo(resultsPath)}'s combination IDs don't match ${relRepo(configPath)}'s: ` +
        `missing: [${missing.join(", ") || "none"}], extra: [${extra.join(", ") || "none"}]. ` +
        `Refusing to publish an incomplete or stale table.`,
    );
  }
}

function checkStaleness(data) {
  const generatedAt = new Date(data.generatedAt);
  if (Number.isNaN(generatedAt.getTime())) {
    fail(`${relRepo(resultsPath)}'s "generatedAt" (${data.generatedAt}) is not a valid date.`);
  }
  const ageDays = (Date.now() - generatedAt.getTime()) / (24 * 60 * 60 * 1000);
  if (ageDays > STALE_DAYS) {
    fail(
      `${relRepo(resultsPath)} is ${ageDays.toFixed(1)} days old (threshold: ${STALE_DAYS} days); ` +
        `the peer-matrix workflow appears to have stopped running; refusing to publish a stale table.`,
    );
  }
}

function checkSubset(data) {
  if (data.subset !== "full") {
    fail(
      `${relRepo(resultsPath)}'s "subset" is "${data.subset}", expected "full": the committed ` +
        `results file must only ever be a full-run output; refusing to publish a partial table as ` +
        `if it were complete.`,
    );
  }
}

function checkCombinationFields(data) {
  for (const combo of data.combinations) {
    const id = combo?.id ?? "<missing id>";
    const missingFields = REQUIRED_COMBINATION_FIELDS.filter((f) => !(f in (combo ?? {})));
    if (missingFields.length > 0) {
      fail(`combination "${id}" is missing required field(s): ${missingFields.join(", ")}.`);
    }
    for (const versionField of ["requested", "resolved"]) {
      const missingVersions = REQUIRED_VERSION_FIELDS[appOf(combo)].filter(
        (f) => !(f in (combo[versionField] ?? {})),
      );
      if (missingVersions.length > 0) {
        fail(
          `combination "${id}"'s "${versionField}" is missing field(s): ${missingVersions.join(", ")}.`,
        );
      }
    }
    const missingSteps = REQUIRED_STEP_FIELDS.filter(
      (f) => !("outcome" in (combo.steps?.[f] ?? {})),
    );
    if (missingSteps.length > 0) {
      fail(`combination "${id}"'s "steps" is missing outcome(s) for: ${missingSteps.join(", ")}.`);
    }
  }
}

// ---------------------------------------------------------------------------
// 4. Render
// ---------------------------------------------------------------------------

function buildTypecheckOutcome(combo) {
  const gate = ["install", "typePackageCheck", "typecheck", "build"];
  return gate.every((step) => combo.steps[step].outcome === "pass") ? "pass" : "fail";
}

function buildRows(data) {
  return data.combinations.map((combo) => {
    const floorSuffix = combo.role === "floor" ? " (declared floor)" : "";
    const common = {
      id: combo.id,
      app: appOf(combo),
      // Each row's own run date, not the file's: the file is re-aggregated when any one
      // combination is re-run, and stamping every row with that date would claim a leg was
      // verified on a day it did not run.
      verifiedDate: combo.finishedAt.slice(0, 10),
      buildTypecheck: buildTypecheckOutcome(combo),
      ssr: combo.steps.ssrRender.outcome,
      behaviour: combo.steps.jsdomBehaviour.outcome,
    };
    if (common.app === "vue") {
      return { ...common, vue: `${combo.resolved.vue}${floorSuffix}` };
    }
    if (common.app === "nuxt") {
      return { ...common, nuxt: `${combo.resolved.nuxt}${floorSuffix}`, vue: combo.resolved.vue };
    }
    if (common.app === "svelte") {
      return {
        ...common,
        svelte: `${combo.resolved.svelte}${floorSuffix}`,
        vite: combo.resolved.vite,
        vitePluginSvelte: combo.resolved.vitePluginSvelte,
      };
    }
    if (common.app === "sveltekit") {
      return {
        ...common,
        kit: `${combo.resolved.kit}${floorSuffix}`,
        svelte: combo.resolved.svelte,
        vite: combo.resolved.vite,
        vitePluginSvelte: combo.resolved.vitePluginSvelte,
      };
    }
    if (common.app === "astro") {
      return {
        ...common,
        astro: `${combo.resolved.astro}${floorSuffix}`,
        adapterNode: combo.resolved.adapterNode,
      };
    }
    if (common.app === "tanstackstart") {
      return {
        ...common,
        start: `${combo.resolved.start}${floorSuffix}`,
        router: combo.resolved.router,
        react: combo.resolved.react,
      };
    }
    return {
      ...common,
      next: `${combo.resolved.next}${floorSuffix}`,
      react: `${combo.resolved.react}${floorSuffix}`,
      reactDom: combo.resolved.reactDom,
    };
  });
}

/** Relative link from `fromFile` to the `sdk/test` package README, POSIX-separated for markdown. */
function testPackageLink(fromFile) {
  const rel = relative(dirname(fromFile), join(repoRoot, "sdk", "test"))
    .split("\\")
    .join("/");
  return rel.startsWith(".") ? rel : `./${rel}`;
}

function renderNextSection({ rows, testLink, rationaleLink }) {
  const header =
    "| Next.js | React | React DOM | Verified | Build + typecheck | SSR (HTML + cookie value) | Behaviour (jsdom) |\n" +
    "|---|---|---|---|---|---|---|";
  const body = rows
    .map(
      (r) =>
        `| ${r.next} | ${r.react} | ${r.reactDom} | ${r.verifiedDate} | ${r.buildTypecheck} | ${r.ssr} | ${r.behaviour} |`,
    )
    .join("\n");
  return [
    header,
    body,
    "",
    `Verified by installing the exact versions above, building a real Next.js app, server-rendering ` +
      `it and asserting the banner's HTML (and a returning visitor's cookie value) is correct, then ` +
      `running behaviour assertions in \`jsdom\` via [\`@cookieyes/test\`](${testLink}). Node 20, pnpm. ` +
      `See [rationale](${rationaleLink}) for why this stops short of a real browser.`,
  ];
}

function renderVueSection({ rows, rationaleLink }) {
  const header =
    "| Vue | Verified | Build + typecheck | SSR (HTML + cookie value) | Behaviour (jsdom) |\n" +
    "|---|---|---|---|---|";
  const body = rows
    .map(
      (r) => `| ${r.vue} | ${r.verifiedDate} | ${r.buildTypecheck} | ${r.ssr} | ${r.behaviour} |`,
    )
    .join("\n");
  return [
    header,
    body,
    "",
    `Verified by installing the exact Vue versions above, building a real Vite app, rendering it on ` +
      `the server with \`vue/server-renderer\` and asserting the banner's HTML (and a returning ` +
      `visitor's cookie value) is correct, then running behaviour and hydration assertions in ` +
      `\`jsdom\`. Node 20, pnpm. See [rationale](${rationaleLink}) for why this stops short of a ` +
      `real browser.`,
  ];
}

function renderNuxtSection({ rows, rationaleLink }) {
  const header =
    "| Nuxt | Vue | Verified | Build + typecheck | SSR (HTML + cookie value) | Behaviour (jsdom) |\n" +
    "|---|---|---|---|---|---|";
  const body = rows
    .map(
      (r) =>
        `| ${r.nuxt} | ${r.vue} | ${r.verifiedDate} | ${r.buildTypecheck} | ${r.ssr} | ${r.behaviour} |`,
    )
    .join("\n");
  return [
    header,
    body,
    "",
    `Verified by installing the exact Nuxt versions above (Vue is the version Nuxt resolved), ` +
      `building a real Nuxt app with the module, starting its server and asserting over HTTP the ` +
      `banner's HTML for first-time, returning and California visitors (and the consent value ` +
      `the server read for the returning one), then running behaviour assertions in Nuxt's test ` +
      `environment in \`jsdom\`. Node 22, pnpm. See [rationale](${rationaleLink}) for why this ` +
      `stops short of a real browser.`,
  ];
}

function renderSvelteSection({ rows, rationaleLink }) {
  const header =
    "| Svelte | Vite | Vite plugin | Verified | Build + typecheck | SSR (HTML + cookie value) | Behaviour (jsdom) |\n" +
    "|---|---|---|---|---|---|---|";
  const body = rows
    .map(
      (r) =>
        `| ${r.svelte} | ${r.vite} | ${r.vitePluginSvelte} | ${r.verifiedDate} | ${r.buildTypecheck} | ${r.ssr} | ${r.behaviour} |`,
    )
    .join("\n");
  return [
    header,
    body,
    "",
    `Verified by installing the exact Svelte versions above, building a real Vite app, rendering it ` +
      `on the server with \`svelte/server\` and asserting the banner's HTML (and a returning ` +
      `visitor's cookie value) is correct, then running behaviour and hydration assertions in ` +
      `\`jsdom\`. Node 20, pnpm. See [rationale](${rationaleLink}) for why this stops short of a ` +
      `real browser.`,
  ];
}

function renderSvelteKitSection({ rows, rationaleLink }) {
  const header =
    "| SvelteKit | Svelte | Vite | Vite plugin | Verified | Build + typecheck | SSR (HTTP + static build) | Behaviour (jsdom) |\n" +
    "|---|---|---|---|---|---|---|---|";
  const body = rows
    .map(
      (r) =>
        `| ${r.kit} | ${r.svelte} | ${r.vite} | ${r.vitePluginSvelte} | ${r.verifiedDate} | ${r.buildTypecheck} | ${r.ssr} | ${r.behaviour} |`,
    )
    .join("\n");
  return [
    header,
    body,
    "",
    `Verified by installing the exact SvelteKit and Svelte versions above, building a real ` +
      `SvelteKit app with the package and its adapter-node server, starting it and asserting over ` +
      `HTTP the banner's HTML for first-time, returning and California visitors (the consent value ` +
      `the server read for the returning one, the order of the head tags and the stylesheet ` +
      `route), then building the same app once with adapter-static and checking its prerendered ` +
      `page and stylesheet file, and running behaviour assertions in \`jsdom\`. Node 20 for ` +
      `SvelteKit 2 and Node 22 for SvelteKit 3, pnpm. See [rationale](${rationaleLink}) for why ` +
      `this stops short of a real browser.`,
  ];
}

function renderAstroSection({ rows, rationaleLink }) {
  const header =
    "| Astro | Node adapter | Verified | Build + typecheck | SSR (HTTP + prerendered page) | Behaviour (jsdom) |\n" +
    "|---|---|---|---|---|---|";
  const body = rows
    .map(
      (r) =>
        `| ${r.astro} | ${r.adapterNode} | ${r.verifiedDate} | ${r.buildTypecheck} | ${r.ssr} | ${r.behaviour} |`,
    )
    .join("\n");
  return [
    header,
    body,
    "",
    `Verified by installing the exact Astro versions above, building a real Astro app with the ` +
      `integration and the Node adapter, starting its server and asserting over HTTP the banner's ` +
      `HTML for first-time, returning and California visitors (the consent value the server read ` +
      `for the returning one, the order of the head tags and the stylesheet route), checking the ` +
      `app's prerendered page on disk, and running behaviour assertions in \`jsdom\`. Node 22, ` +
      `pnpm. See [rationale](${rationaleLink}) for why this stops short of a real browser.`,
  ];
}

function renderTanStackStartSection({ rows, rationaleLink }) {
  const header =
    "| TanStack Start | Router | React | Verified | Build + typecheck | SSR (HTTP + prerendered page) | Behaviour (jsdom) |\n" +
    "|---|---|---|---|---|---|---|";
  const body = rows
    .map(
      (r) =>
        `| ${r.start} | ${r.router} | ${r.react} | ${r.verifiedDate} | ${r.buildTypecheck} | ${r.ssr} | ${r.behaviour} |`,
    )
    .join("\n");
  return [
    header,
    body,
    "",
    `Verified by installing the exact TanStack Start, router and React versions above, building a ` +
      `real Start app with the package and DevTools, serving the production build and asserting ` +
      `over HTTP the banner's HTML for first-time, returning and California visitors (the consent ` +
      `value the server read for the returning one, the head tags and the stylesheet route), ` +
      `checking the app's prerendered page on disk, and running behaviour assertions in ` +
      `\`jsdom\`. Node 22, pnpm. See [rationale](${rationaleLink}) for why this stops short of a ` +
      `real browser.`,
  ];
}

function renderMarkerBlock({ rows, coverageLimits, fromFile, apps }) {
  const testLink = testPackageLink(fromFile);
  const rationaleLink = "https://github.com/cookieyes/cookieyes#compatibility";
  const nextRows = rows.filter((r) => r.app === "next");
  const vueRows = rows.filter((r) => r.app === "vue");
  const nuxtRows = rows.filter((r) => r.app === "nuxt");
  const svelteRows = rows.filter((r) => r.app === "svelte");
  const svelteKitRows = rows.filter((r) => r.app === "sveltekit");
  const astroRows = rows.filter((r) => r.app === "astro");
  const tanStackStartRows = rows.filter((r) => r.app === "tanstackstart");

  // Static claims this generator itself makes (things the verification depth structurally never
  // covers, independent of any one matrix run) plus, dynamically, every limit the *producer*
  // reported for this specific run (`coverageLimits`), so "no real browser paint/hydration"
  // and "node dimension not varied" are sourced from the results file itself, not duplicated by
  // hand here and left to drift out of sync with it.
  const notVerifiedItems = [];
  if (apps.includes("next")) {
    notVerifiedItems.push("Any Next.js/React version outside the rows above.");
  }
  if (apps.includes("vue")) {
    notVerifiedItems.push("Any Vue version outside the rows above.");
  }
  if (apps.includes("nuxt")) {
    notVerifiedItems.push("Any Nuxt version outside the rows above.");
  }
  if (apps.includes("svelte")) {
    notVerifiedItems.push("Any Svelte version outside the rows above.");
  }
  if (apps.includes("sveltekit")) {
    notVerifiedItems.push(
      "Any SvelteKit or Svelte version outside the rows above.",
      "Any SvelteKit adapter other than adapter-node and adapter-static, and any host.",
    );
  }
  if (apps.includes("astro")) {
    notVerifiedItems.push(
      "Any Astro version outside the rows above.",
      "Any Astro adapter other than the Node adapter, and any host.",
    );
  }
  if (apps.includes("tanstackstart")) {
    notVerifiedItems.push(
      "Any TanStack Start, router or React version outside the rows above.",
      "Any Start deployment target other than the production build served by `vite preview`, and any host.",
    );
  }
  notVerifiedItems.push("npm/yarn as the install client.", ...coverageLimits);
  if (apps.includes("vue")) {
    notVerifiedItems.push(
      "Server rendering of the Vue rows is asserted on the Vite SSR build's render function, " +
        "not a live server, so it does not prove a particular server framework forwards the " +
        "Cookie header.",
    );
  }
  if (apps.includes("svelte")) {
    notVerifiedItems.push(
      "Server rendering of the Svelte rows is asserted on the Vite SSR build's render function, " +
        "not a live server, so it does not prove a particular server framework forwards the " +
        "Cookie header.",
    );
  }

  const sections = [];
  if (apps.includes("next"))
    sections.push(renderNextSection({ rows: nextRows, testLink, rationaleLink }));
  if (apps.includes("vue")) sections.push(renderVueSection({ rows: vueRows, rationaleLink }));
  if (apps.includes("nuxt")) sections.push(renderNuxtSection({ rows: nuxtRows, rationaleLink }));
  if (apps.includes("svelte"))
    sections.push(renderSvelteSection({ rows: svelteRows, rationaleLink }));
  if (apps.includes("sveltekit"))
    sections.push(renderSvelteKitSection({ rows: svelteKitRows, rationaleLink }));
  if (apps.includes("astro")) sections.push(renderAstroSection({ rows: astroRows, rationaleLink }));
  if (apps.includes("tanstackstart"))
    sections.push(renderTanStackStartSection({ rows: tanStackStartRows, rationaleLink }));

  return [
    MARKER_START,
    ...sections.flatMap((section, i) => (i === 0 ? section : ["", ...section])),
    "",
    "**Not verified by this table:**",
    ...notVerifiedItems.map((item) => `- ${item}`),
    MARKER_END,
  ].join("\n");
}

function injectIntoContent(content, block, kind) {
  const startIdx = content.indexOf("<!-- PEER-MATRIX:START");
  const endMarkerLiteral = "<!-- PEER-MATRIX:END -->";
  if (startIdx !== -1) {
    const endIdx = content.indexOf(endMarkerLiteral, startIdx);
    if (endIdx === -1) {
      fail(`found "PEER-MATRIX:START" without a matching "PEER-MATRIX:END": file is malformed.`);
    }
    return content.slice(0, startIdx) + block + content.slice(endIdx + endMarkerLiteral.length);
  }

  // No existing marker block: insert fresh, right before "## Quick start".
  const anchor = "\n## Quick start";
  const anchorIdx = content.indexOf(anchor);
  if (anchorIdx === -1) {
    fail(`could not find the "## Quick start" anchor heading to insert the compatibility table.`);
  }
  const inserted = kind === "root" ? `\n## Compatibility\n\n${block}\n` : `\n${block}\n`;
  return content.slice(0, anchorIdx) + inserted + content.slice(anchorIdx);
}

// ---------------------------------------------------------------------------
// main
// ---------------------------------------------------------------------------

async function main() {
  const data = loadResults();
  const configIds = await loadConfigCombinationIds();

  crossCheckIds(data, configIds);
  checkStaleness(data);
  checkSubset(data);
  checkCombinationFields(data);

  const rows = buildRows(data);
  const coverageLimits = Array.isArray(data.coverageLimits) ? data.coverageLimits : [];

  const referenceData = {
    generatedAt: data.generatedAt,
    commit: data.commit ?? null,
    subset: data.subset,
    rows,
    coverageLimits,
  };

  let outOfDate = false;

  for (const target of README_TARGETS) {
    const existing = readFileSync(target.path, "utf-8");
    const block = renderMarkerBlock({
      rows,
      coverageLimits,
      fromFile: target.path,
      apps: target.apps,
    });
    const updated = injectIntoContent(existing, block, target.kind);

    if (updated === existing) continue;

    if (CHECK_MODE) {
      outOfDate = true;
      console.error(
        `[generate-peer-matrix-reference] ${relRepo(target.path)} is out of date: run ` +
          `\`pnpm generate:peer-matrix-readme\` to update it.`,
      );
      continue;
    }

    writeFileSync(target.path, updated);
    console.log(`[generate-peer-matrix-reference] updated ${relRepo(target.path)}`);
  }

  if (CHECK_MODE) {
    if (outOfDate) {
      fail(
        `one or more README files are out of date relative to ${relRepo(resultsPath)}. Run ` +
          `\`pnpm generate:peer-matrix-readme\` and commit the result.`,
      );
    }
    console.log(
      `[generate-peer-matrix-reference] all ${README_TARGETS.length} README target(s) are up to date.`,
    );
    return;
  }

  mkdirSync(outDir, { recursive: true });
  writeFileSync(outFile, `${JSON.stringify(referenceData, null, 2)}\n`);

  console.log(
    `[generate-peer-matrix-reference] wrote ${rows.length} combination(s) to ` +
      `${relRepo(outFile)} and injected the compatibility table into ${README_TARGETS.length} README(s).`,
  );
}

await main();
