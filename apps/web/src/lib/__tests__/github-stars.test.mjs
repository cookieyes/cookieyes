import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formatStarCount, getStarCount } from "../github-stars.ts";

const reply = (status, body) => async () => ({
  ok: status >= 200 && status < 300,
  status,
  json: async () => body,
});

describe("getStarCount", () => {
  it("returns the star count on success", async () => {
    assert.equal(await getStarCount(reply(200, { stargazers_count: 19 })), 19);
  });

  it("returns null when the request fails", async () => {
    const failing = async () => {
      throw new Error("offline");
    };
    assert.equal(await getStarCount(failing), null);
  });

  it("returns null on a non-200 response", async () => {
    assert.equal(await getStarCount(reply(403, { message: "rate limited" })), null);
    assert.equal(await getStarCount(reply(404, {})), null);
  });

  it("returns null when the body has no usable count", async () => {
    assert.equal(await getStarCount(reply(200, {})), null);
    assert.equal(await getStarCount(reply(200, { stargazers_count: "19" })), null);
    const badJson = async () => ({
      ok: true,
      status: 200,
      json: async () => {
        throw new Error("bad json");
      },
    });
    assert.equal(await getStarCount(badJson), null);
  });
});

describe("formatStarCount", () => {
  it("abbreviates thousands", () => {
    assert.equal(formatStarCount(19), "19");
    assert.equal(formatStarCount(999), "999");
    assert.equal(formatStarCount(1000), "1k");
    assert.equal(formatStarCount(1234), "1.2k");
    assert.equal(formatStarCount(12500), "12.5k");
  });
});
