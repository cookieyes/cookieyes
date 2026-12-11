import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { describe, it } from "node:test";
import { SKILLS } from "../agent-skills.ts";
import { AGENT_INSTALL_PROMPT, INSTALL_SKILL_PATH, INSTALL_SKILL_URL, SITE_URL } from "../site.ts";

describe("agent install prompt", () => {
  it("names the site's own install skill URL", () => {
    assert.ok(AGENT_INSTALL_PROMPT.includes(INSTALL_SKILL_URL));
    assert.ok(INSTALL_SKILL_URL.startsWith(`${SITE_URL}/`));
  });

  it("points at a skill the agent-skills route serves", () => {
    const match = /^\/\.well-known\/agent-skills\/([^/]+)\/SKILL\.md$/.exec(INSTALL_SKILL_PATH);
    assert.ok(match, "path has the route's shape");
    assert.ok(SKILLS.includes(match[1]), `${match[1]} is a served skill`);
    assert.ok(existsSync(new URL(`../../../../../skills/${match[1]}/SKILL.md`, import.meta.url)));
  });
});
