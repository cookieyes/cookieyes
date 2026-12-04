// Week-by-week estimate of real npm downloads for the published @cookieyes packages.
//
//   pnpm npm-stats [weeks] [--snapshots <dir>]     (default 12 weeks, ./snapshots)
//
// npm's public API offers daily totals per package for up to 18 months, but a per-version
// split only for the last 7 days, so the report has two parts:
//   A) Mon-Sun history: raw minus the release burst minus a bot and mirror floor. Pinned
//      automation cannot be removed here, so these figures are upper bounds.
//   B) Measured windows: one per snapshot in snapshots/, which also removes pinned automation
//      and placeholder versions. Each run saves the current window, so the weekly workflow
//      builds this history over time.
//
// What is removed, and why:
//   - Release burst: mirrors and scanners fetch every new version as soon as it appears. On a
//     version's publish day and the day after, anything above the package's usual daily level
//     (the median of its other days that week) is dropped.
//   - Placeholder versions: 0.0.0 and pre-releases (0.0.0-stage) are never installed on purpose.
//     Their fetches mostly fall inside the release burst, so the larger of the two is removed,
//     not their sum.
//   - Pinned automation: a version outside the latest releases that carries a large share of the
//     window is one pinned CI pipeline, not users.
//   - Floor: the median of control packages that almost nobody installs on purpose, after the
//     same release-burst cleanup, so a release week does not inflate it.

import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, "..", "..");
const ARGS = process.argv.slice(2);
// The weekly workflow keeps the history on the npm-stats-data branch and points this there.
const SNAPSHOTS = ARGS.includes("--snapshots")
  ? resolve(ARGS[ARGS.indexOf("--snapshots") + 1] ?? "")
  : join(HERE, "snapshots");

const CONTROLS = ["devtools", "test", "backend"];
const PINNED_SHARE = 0.25;
const CURRENT_RELEASES = 3;
const WEEKS = Number(ARGS.find((a) => /^\d+$/.test(a)) ?? 12);

async function publishedPackages() {
  const names = [];
  for (const dir of await readdir(join(REPO, "sdk"))) {
    try {
      const pkg = JSON.parse(await readFile(join(REPO, "sdk", dir, "package.json"), "utf8"));
      if (!pkg.private && pkg.name?.startsWith("@cookieyes/")) names.push(pkg.name.slice(11));
    } catch {
      // Not a package directory.
    }
  }
  return names.filter((n) => !CONTROLS.includes(n)).sort();
}

// npm answers bursts with 429s. Reading those as "no data" once zeroed the floor silently.
async function api(path) {
  for (let attempt = 0; attempt < 6; attempt++) {
    const res = await fetch(`https://api.npmjs.org${path}`);
    if (res.ok) return res.json();
    if (res.status === 404) return null;
    await new Promise((r) => setTimeout(r, 2000 * 2 ** attempt));
  }
  throw new Error(`npm API kept failing for ${path}`);
}

const day = (d) => d.toISOString().slice(0, 10);
const addDays = (iso, n) => day(new Date(Date.parse(`${iso}T00:00:00Z`) + n * 864e5));
const weekStart = (iso) => addDays(iso, -((new Date(`${iso}T00:00:00Z`).getUTCDay() + 6) % 7));
const median = (xs) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] ?? 0;
const isPlaceholder = (v) => v === "0.0.0" || v.includes("-");

async function registryInfo(pkg) {
  const meta = await (await fetch(`https://registry.npmjs.org/@cookieyes/${pkg}`)).json();
  const published = Object.entries(meta.time ?? {}).filter(
    ([v]) => v !== "created" && v !== "modified",
  );
  const releaseDays = new Set();
  for (const [, time] of published) {
    releaseDays.add(time.slice(0, 10));
    releaseDays.add(addDays(time.slice(0, 10), 1));
  }
  const current = new Set(
    published
      .filter(([v]) => !isPlaceholder(v))
      .sort((a, b) => a[1].localeCompare(b[1]))
      .map(([v]) => v)
      .slice(-CURRENT_RELEASES),
  );
  const latest = meta.versions?.[meta["dist-tags"]?.latest];
  const deps = Object.keys(latest?.dependencies ?? {})
    .filter((d) => d.startsWith("@cookieyes/"))
    .map((d) => d.slice(11));
  return { releaseDays, current, deps };
}

async function daily(pkg, from, to) {
  const data = await api(`/downloads/range/${from}:${to}/@cookieyes/${pkg}`);
  return data?.downloads ?? [];
}

// Downloads above the usual daily level on release days, within one group of days.
function releaseBurst(days, releaseDays) {
  const quiet = days.filter((d) => !releaseDays.has(d.day)).map((d) => d.downloads);
  const usual = median(quiet);
  return days
    .filter((d) => releaseDays.has(d.day))
    .reduce((sum, d) => sum + Math.max(0, d.downloads - usual), 0);
}

async function windowSplit(pkg, window, info) {
  const versions = await api(`/versions/${encodeURIComponent(`@cookieyes/${pkg}`)}/last-week`);
  if (!versions?.downloads) return null;
  const entries = Object.entries(versions.downloads);
  const total = entries.reduce((a, [, n]) => a + n, 0);
  const placeholders = entries.filter(([v]) => isPlaceholder(v)).reduce((a, [, n]) => a + n, 0);
  const pinned = entries
    .filter(([v, n]) => !isPlaceholder(v) && !info.current.has(v) && n / total >= PINNED_SHARE)
    .map(([version, downloads]) => ({ version, downloads }));
  const burst = releaseBurst(await daily(pkg, window.start, window.end), info.releaseDays);
  return { total, burst, placeholders, pinned, deps: info.deps };
}

// Installing a package downloads every SDK package beneath it once, so core's count includes
// every nextjs, react and vue install. Entry points are the installs a developer chose:
// a package's real downloads minus the entry installs of every package that pulls it in.
// Package managers skip cached dependencies, so dependencies can read slightly below their
// dependents; those results are clamped at zero rather than read as negative users.
function entryPoints(real, deps) {
  const below = (pkg, seen = new Set()) => {
    for (const d of deps[pkg] ?? []) {
      if (!seen.has(d)) {
        seen.add(d);
        below(d, seen);
      }
    }
    return seen;
  };
  const pulledBy = Object.fromEntries(Object.keys(real).map((p) => [p, []]));
  for (const p of Object.keys(real)) {
    for (const d of below(p)) pulledBy[d]?.push(p);
  }
  const entry = {};
  // A package is resolved after everything that pulls it in, which always has fewer parents.
  for (const p of Object.keys(real).sort((a, b) => pulledBy[a].length - pulledBy[b].length)) {
    entry[p] = Math.max(0, real[p] - pulledBy[p].reduce((a, q) => a + (entry[q] ?? 0), 0));
  }
  return { entry, pulledBy };
}

const packages = await publishedPackages();
const info = {};
for (const pkg of [...packages, ...CONTROLS]) info[pkg] = await registryInfo(pkg);

// Snapshot npm's current last-7-days window, keyed by its first day.
const point = await api("/downloads/point/last-week/@cookieyes/core");
const window = { start: point.start, end: point.end };
const controlClean = [];
for (const c of CONTROLS) {
  const days = await daily(c, window.start, window.end);
  const total = days.reduce((a, d) => a + d.downloads, 0);
  controlClean.push(total - releaseBurst(days, info[c].releaseDays));
}
const snapshot = { window, floor: median(controlClean), packages: {} };
for (const pkg of packages) snapshot.packages[pkg] = await windowSplit(pkg, window, info[pkg]);
await mkdir(SNAPSHOTS, { recursive: true });
await writeFile(join(SNAPSHOTS, `${window.start}.json`), `${JSON.stringify(snapshot, null, 2)}\n`);

// Mon-Sun history, without the current partial week.
const lastFullWeek = weekStart(addDays(window.end, -6));
const from = addDays(lastFullWeek, -7 * (WEEKS - 1));
const to = addDays(lastFullWeek, 6);
const weekly = {};
for (const pkg of [...packages, ...CONTROLS]) {
  const byWeek = {};
  for (const d of await daily(pkg, from, to)) {
    const w = weekStart(d.day);
    byWeek[w] = [...(byWeek[w] ?? []), d];
  }
  weekly[pkg] = Object.fromEntries(
    Object.entries(byWeek).map(([w, days]) => [
      w,
      {
        raw: days.reduce((a, d) => a + d.downloads, 0),
        burst: releaseBurst(days, info[pkg].releaseDays),
      },
    ]),
  );
}
const weeks = Object.keys(weekly.core ?? {}).sort();
const floor = Object.fromEntries(
  weeks.map((w) => [
    w,
    median(CONTROLS.map((c) => (weekly[c][w] ? weekly[c][w].raw - weekly[c][w].burst : 0))),
  ]),
);

console.log("A) Mon-Sun weeks (UTC): raw -> upper bound of real (minus release burst and floor)\n");
const history = {};
for (const pkg of packages) {
  if (weeks.every((w) => !weekly[pkg][w]?.raw)) continue;
  history[pkg] = Object.fromEntries(
    weeks.map((w) => {
      const { raw = 0, burst = 0 } = weekly[pkg][w] ?? {};
      return [w, `${raw} -> ${Math.max(0, raw - burst - floor[w])}`];
    }),
  );
}
console.table(history);
console.log(`floor: ${weeks.map((w) => `${w}=${floor[w]}`).join("  ")}\n`);

console.log(
  "B) Measured windows: real = raw - floor - pinned - max(release burst, placeholders)\n",
);
for (const file of (await readdir(SNAPSHOTS)).filter((f) => f.endsWith(".json")).sort()) {
  const snap = JSON.parse(await readFile(join(SNAPSHOTS, file), "utf8"));
  const rows = {};
  for (const [pkg, split] of Object.entries(snap.packages)) {
    if (!split?.total) continue;
    const pinned = split.pinned.reduce((a, p) => a + p.downloads, 0);
    const release = Math.max(split.burst ?? 0, split.placeholders ?? 0);
    rows[pkg] = {
      raw: split.total,
      floor: snap.floor,
      pinned: pinned ? `${pinned} (${split.pinned.map((p) => p.version).join(", ")})` : 0,
      release,
      real: Math.max(0, split.total - snap.floor - pinned - release),
    };
  }
  console.log(`${snap.window.start} to ${snap.window.end}`);
  console.table(rows);

  // Snapshots from before the dependency list was recorded cannot be split.
  const deps = Object.fromEntries(Object.entries(snap.packages).map(([p, s]) => [p, s?.deps]));
  if (Object.values(deps).some((d) => d === undefined)) continue;
  const real = Object.fromEntries(Object.entries(rows).map(([p, r]) => [p, r.real]));
  const { entry, pulledBy } = entryPoints(real, deps);
  const entries = {};
  for (const [p, n] of Object.entries(entry).sort((a, b) => b[1] - a[1])) {
    entries[p] = {
      real: real[p],
      "pulled in by": pulledBy[p].join(", ") || "-",
      "chosen directly": n,
    };
  }
  const total = Object.values(entry).reduce((a, b) => a + b, 0);
  console.log(`Entry points: ${total} installs this window, each project counted once`);
  console.table(entries);
}
