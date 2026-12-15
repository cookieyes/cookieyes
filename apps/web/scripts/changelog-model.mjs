/**
 * Pure release grouping and naming for the changelog, kept free of file reads so it can
 * be tested on its own. `generate-changelog.mjs` feeds it parsed release data.
 *
 * A release is `{ date: "2026-09-18", packages: [{ name: "react", version: "0.9.0" }] }`,
 * with package names already shortened (no `@cookieyes/` prefix).
 */

const MONTHS =
  "January February March April May June July August September October November December".split(
    " ",
  );

/** The most-installed packages first, so a release reads the way a reader thinks. */
export const PACKAGE_ORDER = ["react", "nextjs", "core", "cli", "scripts", "translations", "test"];

/** A package missing from PACKAGE_ORDER sorts after the listed ones, then by name. */
function packageRank(name) {
  const index = PACKAGE_ORDER.indexOf(name);
  return index === -1 ? PACKAGE_ORDER.length : index;
}

/** The release's packages in display order. */
export function orderPackages(release) {
  return [...release.packages].sort(
    (a, b) => packageRank(a.name) - packageRank(b.name) || a.name.localeCompare(b.name),
  );
}

/** "2026-09-18" -> "18 September 2026". */
export function longDate(iso) {
  const [year, month, day] = iso.split("-");
  return `${Number(day)} ${MONTHS[Number(month) - 1]} ${year}`;
}

/** "2026-09-18" -> "September 2026". */
export function monthLabel(iso) {
  const [year, month] = iso.split("-");
  return `${MONTHS[Number(month) - 1]} ${year}`;
}

/** The release's name: its lead package and version, e.g. "react 0.9.0", or its date when it lists no packages. */
export function releaseName(release) {
  const lead = orderPackages(release)[0];
  return lead ? `${lead.name} ${lead.version}` : release.date;
}

/**
 * The release's full label: its name, then the authored headline when there is one
 * ("react 0.9.0: Accessibility fixes"). `titles` maps a date to its headline.
 */
export function releaseTitle(release, titles = {}) {
  const headline = titles[release.date];
  return headline ? `${releaseName(release)}: ${headline}` : releaseName(release);
}

/**
 * Groups releases by calendar month, newest first. Releases inside a month are newest
 * first too. Returns `[{ key: "2026-09", label: "September 2026", releases }]`.
 */
export function groupReleases(releases) {
  const sorted = [...releases].sort((a, b) => b.date.localeCompare(a.date));
  const groups = [];
  for (const release of sorted) {
    const key = release.date.slice(0, 7);
    const last = groups[groups.length - 1];
    if (last?.key === key) last.releases.push(release);
    else groups.push({ key, label: monthLabel(release.date), releases: [release] });
  }
  return groups;
}

/** Splits month groups into the ones shown and the ones behind "Show earlier releases". */
export function splitMonths(groups, visibleMonths = 3) {
  return { recent: groups.slice(0, visibleMonths), older: groups.slice(visibleMonths) };
}
