/// <reference types="node" />
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * The stylesheets a consumer can import from this package. Under pnpm `@cookieyes/react` is not
 * reachable from the app, so this package ships its own copies; these tests pin the exports map,
 * the side-effects flag and the build step that keep them working.
 */
const pkgDir = process.cwd();
const pkg = JSON.parse(readFileSync(join(pkgDir, "package.json"), "utf8"));
const reactPkg = JSON.parse(readFileSync(join(pkgDir, "..", "react", "package.json"), "utf8"));

/** Every `*.css` subpath `@cookieyes/react` exports. */
const REACT_SHEETS = Object.keys(reactPkg.exports).filter((k) => k.endsWith(".css"));

describe("@cookieyes/tanstackstart stylesheet exports", () => {
  it("exports every stylesheet @cookieyes/react does", () => {
    // Drift guard: a new sheet added to react must be re-exported here, or
    // pnpm consumers silently cannot reach it.
    expect(REACT_SHEETS.length).toBeGreaterThan(0);
    for (const subpath of REACT_SHEETS) {
      expect(Object.keys(pkg.exports)).toContain(subpath);
      expect(pkg.exports[subpath]).toBe(`./dist${subpath.slice(1)}`);
    }
  });

  it("does not claim to be free of side effects, because it ships CSS", () => {
    // A blanket `sideEffects: false` entitles a bundler to drop a
    // side-effect-only CSS import, which unstyles the banner with no error.
    expect(pkg.sideEffects).not.toBe(false);
    expect(pkg.sideEffects).toContain("**/*.css");
  });

  it("generates the proxies as part of the build", () => {
    expect(pkg.scripts.build).toContain("emit-css-proxies.mjs");
  });

  it("emits every sheet as a verbatim copy of @cookieyes/react's", () => {
    const dist = join(pkgDir, "dist");
    if (!existsSync(dist)) {
      // `pnpm test` can run before `pnpm build` locally. The assertions above
      // cover the contract; this one needs artefacts.
      return;
    }
    for (const subpath of REACT_SHEETS) {
      const name = subpath.slice(2);
      const file = join(dist, name);
      expect(existsSync(file), `${name} missing from dist/`).toBe(true);

      // Real bytes, not an `@import`. Consumers inline `critical.css` into a
      // <style> block and copy `styles.css` into their static directory; both
      // are filesystem reads, and an `@import` would resolve against the
      // document URL and 404.
      const mine = readFileSync(file);
      expect(mine.toString("utf8").trimStart().startsWith("@import")).toBe(false);

      // Byte-identical, because consumers pin the inlined sheet with a CSP
      // hash, one stray byte and the browser rejects their style block.
      expect(mine.equals(readFileSync(join(pkgDir, "..", "react", "dist", name)))).toBe(true);
    }
  });
});
