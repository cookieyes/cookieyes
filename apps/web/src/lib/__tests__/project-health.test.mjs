import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  activityOpacity,
  formatMonthYear,
  growthPath,
  releaseActivity,
  summarizeReleases,
} from "../project-health.ts";

const DATES = {
  "@cookieyes/core@0.1.0": "2026-06-02",
  "@cookieyes/react@0.1.0": "2026-06-02",
  "@cookieyes/react@0.1.1": "2026-06-05",
  "@cookieyes/vue@0.1.0": "2026-06-12",
};

describe("project health", () => {
  it("counts releases, distinct packages and the first and latest day", () => {
    assert.deepEqual(summarizeReleases(DATES), {
      releases: 4,
      packages: 3,
      first: "2026-06-02",
      latest: "2026-06-12",
    });
  });

  it("refuses an empty record rather than printing zeros", () => {
    assert.throws(() => summarizeReleases({}));
  });

  it("names the month in UTC", () => {
    assert.equal(formatMonthYear("2026-06-02"), "June 2026");
  });

  it("lays out one cell per day ending on the given day", () => {
    const cells = releaseActivity(DATES, "2026-06-12", 11);
    assert.equal(cells.length, 11);
    assert.equal(cells[0].date, "2026-06-02");
    assert.equal(cells[0].count, 2);
    assert.equal(cells[3].count, 1);
    assert.equal(cells[10].count, 1);
    assert.equal(cells[1].count, 0);
  });

  it("keeps quiet days faint and busy days stronger", () => {
    assert.ok(activityOpacity(0, 2) < activityOpacity(1, 2));
    assert.ok(activityOpacity(1, 2) < activityOpacity(2, 2));
  });

  it("draws a growth line from the first release to the latest", () => {
    const { line, end } = growthPath(DATES, 260, 64);
    assert.ok(line.startsWith("M0,"));
    assert.equal(end.x, 260);
    assert.ok(end.y < 64 - 5 + 0.1);
  });

  it("draws the line as smooth curve segments", () => {
    const { line } = growthPath(DATES, 260, 64);
    assert.ok(line.includes("C"));
    assert.ok(!line.includes("L"));
    assert.ok(!line.includes("NaN"));
  });
});
