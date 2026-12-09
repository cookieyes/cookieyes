---
"@cookieyes/scripts": minor
---

New integration: Vercel Speed Insights, which sends nothing until the visitor grants performance consent.

**What changed.** You keep Vercel's own `@vercel/speed-insights` package and start it only after consent. Add `vercelSpeedInsights()` to `integrations` and pass `speedInsightsBeforeSend` as Vercel's `beforeSend`. It returns each report while the visitor has granted the performance category and `null` otherwise, so Vercel drops it. Pass `category` to use another category. `@cookieyes/scripts` gets no new dependency.

**After a withdrawal, nothing more is sent from that page.** Vercel's script cannot be unloaded and keeps what it measured while consent was off, so `speedInsightsBeforeSend` drops every report until the next full page load, even if the visitor accepts again.

**The page where the visitor accepts is reported too.** Vercel measures from the start of the page, so it also reports how fast that page loaded and how quickly it answered the first and slow clicks or key presses made before accepting. It never sends what was typed.

**Wait for `integrationsReady` before starting Vercel.** Without it, a returning visitor's first reports can be dropped. The docs show the code for each framework, and how to keep your own `beforeSend`: `(data) => speedInsightsBeforeSend(data) && redact(data)`.
