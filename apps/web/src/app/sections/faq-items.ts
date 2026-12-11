// Not shown on the page (the design has no FAQ section): kept as data for the FAQPage
// structured data, which was added for search (the "People also ask" questions on the
// react cookie consent results page) and for AI answer engines, which lift Q&A as is.
// Kept to four questions on purpose. The list only feeds the FAQPage structured data on
// the homepage.
import { BANNER_SIZE } from "@/lib/bundle-size";

export const FAQ_ITEMS: { question: string; answer: string }[] = [
  {
    question: "Do I need a cookie banner in my React app?",
    answer:
      "If your app sets non-essential cookies or loads tools such as analytics, ads or session replay for visitors covered by GDPR (the EU and UK) or CCPA (California), you need their consent first, or a way to opt out under CCPA. This SDK shows the right banner for each regulation and holds those tools back until the visitor agrees. Check your own obligations with your legal team.",
  },
  {
    question: "Does it work with the Next.js App Router?",
    answer:
      "Yes. @cookieyes/nextjs supports the App Router and the Pages Router on Next.js 14 and later. The banner is rendered on the server, and a returning visitor's saved choice is read from the request, so they never see the banner flash in and out.",
  },
  {
    question: "Is it free and Apache-2.0 licensed?",
    answer:
      "Yes. The SDK is open source under the Apache-2.0 licence, on GitHub. It runs entirely in your frontend: there is no account to create and no dashboard to set up.",
  },
  {
    question: "How big is the bundle?",
    answer: `The whole banner is ${BANNER_SIZE} gzipped, measured against an empty Next.js app. The headless core, and every script integration and translation, are separate imports, so you only ship what you use.`,
  },
];
