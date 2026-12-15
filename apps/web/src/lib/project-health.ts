/**
 * Release-history figures for the "Built to last" band, derived from the dated
 * release record (`tools/changelog/release-dates.json`, keyed `<package>@<version>`).
 *
 * Everything here is a pure function of that record, so every number the band shows
 * (release count, package count, first release, activity cells, growth line) is a
 * published release and nothing is typed in by hand.
 */

export type ReleaseDates = Record<string, string>;

export interface ReleaseSummary {
  /** Every package version published. */
  releases: number;
  /** Distinct packages. */
  packages: number;
  /** ISO date of the earliest release. */
  first: string;
  /** ISO date of the latest release. */
  latest: string;
}

const DAY_MS = 86_400_000;

const toDay = (iso: string): number => Date.parse(`${iso}T00:00:00Z`);
const toIso = (day: number): string => new Date(day).toISOString().slice(0, 10);

export function summarizeReleases(dates: ReleaseDates): ReleaseSummary {
  const keys = Object.keys(dates);
  if (keys.length === 0) throw new Error("no releases recorded");
  const days = Object.values(dates).sort();
  return {
    releases: keys.length,
    packages: new Set(keys.map((key) => key.slice(0, key.lastIndexOf("@")))).size,
    first: days[0],
    latest: days[days.length - 1],
  };
}

/** "June 2026" for an ISO date, in UTC so the build machine's zone cannot move it. */
export function formatMonthYear(iso: string): string {
  return new Date(toDay(iso)).toLocaleString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** Package versions published on each of the `days` days ending on `end`, oldest first. */
export function releaseActivity(
  dates: ReleaseDates,
  end: string,
  days: number,
): { date: string; count: number }[] {
  const perDay = new Map<string, number>();
  for (const date of Object.values(dates)) perDay.set(date, (perDay.get(date) ?? 0) + 1);
  const last = toDay(end);
  return Array.from({ length: days }, (_, i) => {
    const date = toIso(last - (days - 1 - i) * DAY_MS);
    return { date, count: perDay.get(date) ?? 0 };
  });
}

/** Cell fill opacity: a faint tile for a quiet day, stronger as more packages ship. */
export function activityOpacity(count: number, max: number): number {
  if (count <= 0 || max <= 0) return 0.08;
  return Math.round((0.3 + 0.6 * (count / max)) * 100) / 100;
}

/**
 * Cubic bezier segments (`C`) through `points`, continuing from `origin`, with monotone
 * (Fritsch-Carlson) tangents so the curve never overshoots between two points.
 */
function smoothSegments(
  origin: { x: number; y: number },
  points: { x: number; y: number }[],
): string {
  const all = [origin, ...points];
  const dx = all.slice(1).map((p, i) => p.x - all[i].x);
  const slope = all.slice(1).map((p, i) => (dx[i] === 0 ? 0 : (p.y - all[i].y) / dx[i]));
  const tangent = all.map((_, i) => {
    if (i === 0) return slope[0] ?? 0;
    if (i === all.length - 1) return slope[i - 1];
    return slope[i - 1] * slope[i] <= 0 ? 0 : (slope[i - 1] + slope[i]) / 2;
  });
  for (let i = 0; i < slope.length; i++) {
    if (slope[i] === 0) {
      tangent[i] = 0;
      tangent[i + 1] = 0;
      continue;
    }
    const a = tangent[i] / slope[i];
    const b = tangent[i + 1] / slope[i];
    const size = Math.hypot(a, b);
    if (size > 3) {
      tangent[i] = (3 * a * slope[i]) / size;
      tangent[i + 1] = (3 * b * slope[i]) / size;
    }
  }
  const round = (n: number) => Math.round(n * 10) / 10;
  return points
    .map((p, i) => {
      const from = all[i];
      const third = dx[i] / 3;
      const c1 = `${round(from.x + third)},${round(from.y + tangent[i] * third)}`;
      const c2 = `${round(p.x - third)},${round(p.y - tangent[i + 1] * third)}`;
      return `C${c1} ${c2} ${p.x},${p.y}`;
    })
    .join(" ");
}

/**
 * Cumulative releases over time as an SVG path in a `width` x `height` box: left is the
 * first release, right is the latest, the line climbs with every publish.
 */
export function growthPath(
  dates: ReleaseDates,
  width: number,
  height: number,
  pad = 5,
): { line: string; area: string; end: { x: number; y: number } } {
  const sorted = Object.values(dates).sort();
  const start = toDay(sorted[0]);
  const span = Math.max(toDay(sorted[sorted.length - 1]) - start, 1);
  const total = sorted.length;
  const round = (n: number) => Math.round(n * 10) / 10;
  const points = sorted.map((date, i) => ({
    x: round(((toDay(date) - start) / span) * width),
    y: round(height - pad - ((i + 1) / total) * (height - pad * 2)),
  }));
  const line = `M0,${height - pad} ${smoothSegments({ x: 0, y: height - pad }, points)}`;
  return {
    line,
    area: `${line} L${width},${height} L0,${height} Z`,
    end: points[points.length - 1],
  };
}
