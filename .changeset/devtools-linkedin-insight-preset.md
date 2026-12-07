---
"@cookieyes/devtools": minor
---

The Scanner now suggests the ready-made integration for the LinkedIn Insight Tag.

**What changed.** When the Scanner finds the LinkedIn Insight Tag loading outside the SDK, the suggested fix is now `linkedinInsight({ partnerId })` from `@cookieyes/scripts`, instead of a generic `customScript()`. The `li_giant` cookie and the `li_adsId` and `li_hem` storage keys are recognised as LinkedIn's too, so the panel shows them if they remain after a withdrawal.
