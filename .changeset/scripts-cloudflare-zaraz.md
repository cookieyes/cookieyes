---
"@cookieyes/scripts": minor
---

New integration: a Cloudflare Zaraz consent bridge, so the CookieYes banner is the one place visitors choose and Zaraz follows it.

**What changed.** Add `...cloudflareZaraz({ purposes })` to `integrations`, with the Zaraz purpose IDs each category allows, for example `{ analytics: ["AbCd"] }`. It returns one integration per category, so spread it into the list. It sets no cookie of its own, and adds no script unless `loadMode: "after-consent"` is set. When Zaraz's consent API is ready, a listed purpose is on only while its category is granted and every other purpose is off; every consent change updates them, with no reload. `loadMode: "after-consent"` keeps Zaraz off the page until a listed category is granted. `googleConsentMode: true` sends Google's consent signals through Zaraz. In development, it warns about IDs that are not Zaraz purposes, purposes in no category, a missing Zaraz and Zaraz's own consent pop-up, which it hides. Switch on Consent Management in Zaraz and give every tool a purpose: Zaraz runs a tool without one regardless of consent.
