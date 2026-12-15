import type { CookieYesConfig } from "@cookieyes/tanstackstart";

// California visitors get the CCPA opt-out notice; everyone else, and anyone without a region
// header, gets the strictest regulation, GDPR. The theme checks that config reaches the banner.
export const config: CookieYesConfig = {
  mode: "cookie-only",
  region: { map: { "US-CA": "CCPA" }, strictest: "GDPR" },
  theme: { primaryColor: "#7c3aed", borderRadius: "12px" },
};
