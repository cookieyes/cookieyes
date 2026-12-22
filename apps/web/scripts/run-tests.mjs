/**
 * Runs the site's unit tests with `node --test`.
 *
 * Some test files import `.ts` modules directly, which needs Node's type
 * stripping (`--experimental-strip-types`, added in Node 22.6). The repo still
 * supports Node 20, where that flag does not exist and passing it makes Node
 * exit before any test runs. On Node 20 those files are skipped with a notice;
 * the CI matrix runs them on Node 22 and 24.
 */

import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const webDir = join(dirname(fileURLToPath(import.meta.url)), "..");

const TEST_FILES = [
  "src/lib/__tests__/announcement-gate.test.mjs",
  "src/lib/__tests__/announcement-wrap.test.mjs",
  "src/lib/__tests__/framework-sync.test.mjs",
  "src/lib/__tests__/framework-marks.test.mjs",
  "src/lib/__tests__/integrations-catalog.test.mjs",
  "src/lib/__tests__/github-stars.test.mjs",
  "src/lib/__tests__/agent-install-prompt.test.mjs",
  "src/lib/__tests__/project-health.test.mjs",
  "src/lib/__tests__/changelog-model.test.mjs",
  "src/lib/__tests__/unlisted-pages.test.mjs",
  "src/lib/__tests__/clipboard.test.mjs",
  "src/lib/__tests__/markdown-compose.test.mjs",
  "src/lib/__tests__/ai-assistants.test.mjs",
  "src/lib/__tests__/stack-rotation.test.mjs",
  "src/lib/__tests__/agent-discovery-text.test.mjs",
  "src/lib/__tests__/docs-analytics.test.mjs",
];

const IMPORTS_TS = /\bfrom\s+["'][^"']+\.tsx?["']/;

/** True when this Node accepts `--experimental-strip-types` (22.6 and later). */
function canStripTypes() {
  const [major, minor] = process.versions.node.split(".").map(Number);
  return major > 22 || (major === 22 && minor >= 6);
}

const stripTypes = canStripTypes();
const files = stripTypes
  ? TEST_FILES
  : TEST_FILES.filter((file) => !IMPORTS_TS.test(readFileSync(join(webDir, file), "utf8")));

if (!stripTypes) {
  const skipped = TEST_FILES.filter((file) => !files.includes(file));
  console.log(
    `Node ${process.versions.node} cannot strip TypeScript types, so ${skipped.length} test file(s) that import .ts modules are skipped:\n` +
      skipped.map((file) => `  - ${file}`).join("\n"),
  );
}

const args = [...(stripTypes ? ["--experimental-strip-types"] : []), "--test", ...files];
const result = spawnSync(process.execPath, args, { cwd: webDir, stdio: "inherit" });
process.exit(result.status ?? 1);
