---
"@cookieyes/cli": minor
---

`npx @cookieyes/cli init` now sets up a TanStack Start project: it installs `@cookieyes/tanstackstart`, writes the config module to `src/lib/cookieyes.ts` and the styles route to `src/routes/cookieyes/styles[.]css.ts`, and adds the loader, `<CookieYesStyles />` and `CookieYesRoot` to `src/routes/__root.tsx`.

**New: `--framework tanstackstart`.** A project with `@tanstack/react-start` in its dependencies is detected as TanStack Start, before React, because a Start app has no entry file for the React setup to patch. `--framework react` in such a project stops with an error and writes nothing.

**Existing files are kept.** A config module or styles route that already exists is skipped, and a root route that already uses `CookieYesRoot` is left alone. A root route with a shape the CLI cannot patch safely is left untouched, and it prints a "Manual step needed" note with the lines to add.
