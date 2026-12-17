import { describe, expect, it } from "vitest";
import type { CookieYesConfig } from "../index.js";
import { _canBeCcpa, _emptyRequestState, _withRequestRegion } from "../request-state.js";

describe("_emptyRequestState", () => {
  it("marks the state as not read", () => {
    expect(_emptyRequestState().read).toBe(false);
  });
});

describe("_canBeCcpa", () => {
  it("is true when any configured path can reach CCPA", () => {
    expect(_canBeCcpa({ mode: "cookie-only", regulation: "CCPA" })).toBe(true);
    expect(_canBeCcpa({ mode: "cookie-only", region: { strictest: "CCPA" } })).toBe(true);
    expect(_canBeCcpa({ mode: "cookie-only", region: { map: { "US-CA": "CCPA" } } })).toBe(true);
  });

  it("is false for a GDPR-only config", () => {
    expect(_canBeCcpa({ mode: "cookie-only", regulation: "GDPR" })).toBe(false);
  });
});

describe("_withRequestRegion", () => {
  it("replaces the detector with the region the server read", () => {
    const config: CookieYesConfig = { mode: "cookie-only", region: { detect: () => "DE" } };
    const read = { ..._emptyRequestState(), read: true, region: "US-CA" };
    expect(_withRequestRegion(config, read).region?.detect?.()).toBe("US-CA");
  });

  it("keeps the configured detector when nothing was read", () => {
    const config: CookieYesConfig = { mode: "cookie-only", region: { detect: () => "DE" } };
    expect(_withRequestRegion(config, _emptyRequestState())).toBe(config);
  });
});
