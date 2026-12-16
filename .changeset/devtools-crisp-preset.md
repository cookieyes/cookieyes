---
"@cookieyes/devtools": minor
---

The Scanner now suggests the ready-made integration for Crisp.

**What changed.** When the Scanner finds the Crisp chat widget loading outside the SDK, the suggested fix is now `crisp({ websiteId, reloadOnRevoke: true })` from `@cookieyes/scripts`, instead of a generic `customScript()`.
