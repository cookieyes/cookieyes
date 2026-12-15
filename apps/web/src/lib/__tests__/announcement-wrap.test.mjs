import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { PHONE_MAX_LINES, phoneLines } from "../announcement-wrap.ts";

describe("phoneLines", () => {
  it("keeps a short message and link on one line", () => {
    assert.equal(phoneLines("Out now", "Read notes"), 1);
  });

  it("moves the link to its own line when it does not fit after the message", () => {
    assert.equal(phoneLines("A short message here", "Read the release notes"), 2);
  });

  it("stays within the limit for a two-line message with its link", () => {
    const lines = phoneLines("Consent mode support now ships in every package", "Read the notes");
    assert.ok(lines <= PHONE_MAX_LINES, `got ${lines} lines`);
  });

  it("goes over the limit when a long message and link wrap too far", () => {
    const message = "Internationalization improvements arrive alongside configuration changes";
    assert.ok(phoneLines(message, "Read the migration guide") > PHONE_MAX_LINES);
  });

  it("counts one long word as an extra line", () => {
    assert.ok(phoneLines("Supercalifragilistic expialidocious update", "Read more notes") >= 3);
  });

  it("counts a link wider than the column as another line", () => {
    const fits = phoneLines("Short", "x".repeat(22));
    assert.equal(phoneLines("Short", "x".repeat(23)), fits + 1);
  });
});
