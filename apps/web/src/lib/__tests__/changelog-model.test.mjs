import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  groupReleases,
  longDate,
  monthLabel,
  orderPackages,
  releaseName,
  releaseTitle,
  splitMonths,
} from "../../../scripts/changelog-model.mjs";

const release = (date, packages) => ({ date, packages });

describe("groupReleases", () => {
  const releases = [
    release("2026-06-02", [{ name: "core", version: "0.1.0" }]),
    release("2026-09-18", [{ name: "react", version: "0.9.0" }]),
    release("2026-09-01", [{ name: "react", version: "0.8.0" }]),
    release("2026-12-04", [{ name: "react", version: "0.16.0" }]),
  ];

  it("groups by month, newest month first", () => {
    const groups = groupReleases(releases);
    assert.deepEqual(
      groups.map((g) => g.label),
      ["December 2026", "September 2026", "June 2026"],
    );
  });

  it("orders releases within a month newest first", () => {
    const september = groupReleases(releases).find((g) => g.key === "2026-09");
    assert.deepEqual(
      september.releases.map((r) => r.date),
      ["2026-09-18", "2026-09-01"],
    );
  });

  it("does not mutate its input", () => {
    const copy = releases.map((r) => r.date);
    groupReleases(releases);
    assert.deepEqual(
      releases.map((r) => r.date),
      copy,
    );
  });

  it("keeps the same month in different years apart", () => {
    const groups = groupReleases([
      release("2026-06-02", [{ name: "core", version: "1.0.0" }]),
      release("2027-06-02", [{ name: "core", version: "2.0.0" }]),
    ]);
    assert.deepEqual(
      groups.map((g) => g.label),
      ["June 2027", "June 2026"],
    );
  });
});

describe("naming", () => {
  it("names a release after its most prominent package", () => {
    const r = release("2026-09-18", [
      { name: "scripts", version: "0.6.0" },
      { name: "core", version: "0.15.0" },
      { name: "react", version: "0.16.0" },
    ]);
    assert.equal(releaseName(r), "react 0.16.0");
  });

  it("puts an unlisted package after listed ones", () => {
    const r = release("2026-09-18", [
      { name: "astro", version: "0.2.0" },
      { name: "cli", version: "0.8.0" },
    ]);
    assert.equal(releaseName(r), "cli 0.8.0");
  });

  it("breaks a tie between unlisted packages alphabetically", () => {
    const r = release("2026-09-18", [
      { name: "zeta", version: "1.0.0" },
      { name: "alpha", version: "2.0.0" },
    ]);
    assert.deepEqual(
      orderPackages(r).map((p) => p.name),
      ["alpha", "zeta"],
    );
  });

  it("falls back to the date for a release with no packages", () => {
    assert.equal(releaseName(release("2026-09-18", [])), "2026-09-18");
  });

  it("appends the headline when one is written", () => {
    const r = release("2026-09-18", [{ name: "react", version: "0.9.0" }]);
    assert.equal(
      releaseTitle(r, { "2026-09-18": "Accessibility fixes" }),
      "react 0.9.0: Accessibility fixes",
    );
    assert.equal(releaseTitle(r, {}), "react 0.9.0");
  });

  it("formats dates and months", () => {
    assert.equal(longDate("2026-09-08"), "8 September 2026");
    assert.equal(monthLabel("2026-01-31"), "January 2026");
  });
});

describe("splitMonths", () => {
  it("keeps the newest months visible and collapses the rest", () => {
    const groups = ["a", "b", "c", "d", "e"].map((key) => ({ key, label: key, releases: [] }));
    const { recent, older } = splitMonths(groups, 3);
    assert.deepEqual(
      recent.map((g) => g.key),
      ["a", "b", "c"],
    );
    assert.deepEqual(
      older.map((g) => g.key),
      ["d", "e"],
    );
  });

  it("shows three months by default", () => {
    const groups = ["a", "b", "c", "d"].map((key) => ({ key, label: key, releases: [] }));
    const { recent, older } = splitMonths(groups);
    assert.equal(recent.length, 3);
    assert.equal(older.length, 1);
  });

  it("has nothing to collapse when the history is short", () => {
    const { older } = splitMonths([{ key: "a", label: "a", releases: [] }], 3);
    assert.equal(older.length, 0);
  });
});
