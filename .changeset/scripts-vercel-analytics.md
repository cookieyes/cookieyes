---
"@cookieyes/scripts": minor
---

New integration: Vercel Web Analytics, which sends nothing until the visitor grants analytics consent.

**What changed.** You keep Vercel's own `@vercel/analytics` package and start it only after consent. Add `vercelAnalytics()` to `integrations` and pass `vercelBeforeSend` as Vercel's `beforeSend`. It returns each event while the visitor has granted the analytics category and `null` otherwise, so Vercel drops it. Vercel's script cannot be unloaded, so after a withdrawal every later page view and custom event is dropped, with no reload. A re-grant sends again. `@cookieyes/scripts` gets no new dependency.

**Wait for `integrationsReady` before starting Vercel.** Without it, a returning visitor's first page view can be dropped. The docs show the code for each framework, and how to keep your own `beforeSend`: `(event) => vercelBeforeSend(event) && redact(event)`.
