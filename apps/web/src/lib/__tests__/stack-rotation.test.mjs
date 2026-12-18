import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  FIRING_SLOTS,
  FRAMEWORK_SLOTS,
  grantableCategories,
  HELD_SLOTS,
  pickStack,
} from "../stack-rotation.ts";

/** A repeatable stand-in for Math.random (mulberry32). */
function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const POOLS = {
  frameworks: ["nextjs", "react", "vue", "nuxt", "svelte", "sveltekit", "astro", "core"],
  byCategory: {
    analytics: ["ga4", "posthog", "mixpanel", "hotjar", "matomo", "microsoft-clarity"],
    advertisement: ["google-ads", "meta-pixel", "linkedin-insight", "tiktok-pixel"],
    performance: ["sentry", "vercel-speed-insights"],
  },
};

const FIRST = {
  granted: "analytics",
  frameworks: ["react", "nextjs"],
  fires: ["ga4", "microsoft-clarity", "posthog"],
  held: ["meta-pixel", "google-ads"],
};

const sameSet = (a, b) => a.length === b.length && a.every((item) => b.includes(item));

/** Ten turns in a row from the first one. */
function turns(random) {
  const out = [FIRST];
  for (let i = 0; i < 10; i++) out.push(pickStack(POOLS, out.at(-1), random));
  return out;
}

describe("grantableCategories", () => {
  it("leaves out a category with too few tools to fill the firing slots", () => {
    assert.deepEqual(grantableCategories(POOLS.byCategory), ["analytics", "advertisement"]);
  });
});

describe("pickStack", () => {
  it("fills every slot with distinct picks", () => {
    for (const stack of turns(seeded(1)).slice(1)) {
      assert.equal(new Set(stack.frameworks).size, FRAMEWORK_SLOTS);
      assert.equal(new Set(stack.fires).size, FIRING_SLOTS);
      assert.equal(new Set(stack.held).size, HELD_SLOTS);
    }
  });

  it("fires only tools of the granted category and holds only tools of the others", () => {
    for (const stack of turns(seeded(2)).slice(1)) {
      const granted = POOLS.byCategory[stack.granted];
      assert.ok(
        stack.fires.every((slug) => granted.includes(slug)),
        stack.fires.join(),
      );
      assert.ok(
        stack.held.every((slug) => !granted.includes(slug)),
        stack.held.join(),
      );
    }
  });

  it("never grants a category that cannot fill the firing slots", () => {
    for (const stack of turns(seeded(3))) assert.notEqual(stack.granted, "performance");
  });

  it("alternates the granted category when two can be granted", () => {
    const granted = turns(seeded(4)).map((stack) => stack.granted);
    for (let i = 1; i < granted.length; i++) assert.notEqual(granted[i], granted[i - 1]);
  });

  it("changes every group from one turn to the next", () => {
    const all = turns(seeded(5));
    for (let i = 1; i < all.length; i++) {
      for (const group of ["frameworks", "fires", "held"]) {
        assert.ok(!sameSet(all[i][group], all[i - 1][group]), `${group} repeated on turn ${i}`);
      }
    }
  });

  it("changes the tools even when only one category can be granted", () => {
    const pools = {
      frameworks: POOLS.frameworks,
      byCategory: { analytics: ["a", "b", "c", "d"], advertisement: ["x", "y"] },
    };
    const previous = {
      granted: "analytics",
      frameworks: ["vue", "nuxt"],
      fires: ["a", "b", "c"],
      held: ["x", "y"],
    };
    // The held pool has exactly two tools, so only the firing set can change.
    const next = pickStack(pools, previous, seeded(6));
    assert.equal(next.granted, "analytics");
    assert.ok(!sameSet(next.fires, previous.fires));
  });

  it("keeps the previous turn when the pools cannot fill the slots", () => {
    const pools = { frameworks: POOLS.frameworks, byCategory: { analytics: ["a", "b"] } };
    assert.equal(pickStack(pools, FIRST, seeded(7)), FIRST);
  });

  it("gives the same turn for the same random sequence", () => {
    assert.deepEqual(pickStack(POOLS, FIRST, seeded(8)), pickStack(POOLS, FIRST, seeded(8)));
  });
});
