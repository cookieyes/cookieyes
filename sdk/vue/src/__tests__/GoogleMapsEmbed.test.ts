import { flushPromises } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { defineComponent, h } from "vue";
import { GoogleMapsEmbed, type GoogleMapsEmbedProps } from "../controls/GoogleMapsEmbed.js";
import { getCookieYes } from "../runtime.js";
import {
  clearCookie,
  click,
  cookieOnly,
  getByText,
  hydrate,
  mountWith,
  spyWarn,
  ssr,
  unmountAll,
} from "./test-utils.js";

const TITLE = "Map of our office";
const PASTED = "https://www.google.com/maps/embed?pb=!1m13!1m8!1m3!1d2689.2!2d-122.35!3d47.62";
const GOOGLE_HOSTS = /google\.com\/maps|googleapis\.com|gstatic\.com/;

beforeEach(clearCookie);
afterEach(unmountAll);

async function mountEmbed(props: Record<string, unknown> = { src: PASTED }) {
  const wrapper = mountWith(
    cookieOnly("GDPR"),
    defineComponent({ render: () => h(GoogleMapsEmbed, { title: TITLE, ...props } as never) }),
  );
  await flushPromises();
  return wrapper;
}

describe("GoogleMapsEmbed", () => {
  it("renders no iframe and no map address before consent", async () => {
    await mountEmbed();
    expect(document.querySelector("iframe")).toBeNull();
    // Nothing in the markup may point at a Google map host; the privacy link is a plain link.
    expect(document.body.innerHTML).not.toMatch(GOOGLE_HOSTS);
  });

  it("names the map, Google Maps and the category in the placeholder", async () => {
    await mountEmbed();
    expect(document.querySelector('[role="group"]')?.getAttribute("aria-label")).toBe(TITLE);
    expect(
      getByText(
        "This content is hosted by Google Maps. Viewing it needs your consent to Functional cookies.",
      ),
    ).toBeTruthy();
  });

  it("links to Google's privacy policy in a new tab", async () => {
    await mountEmbed();
    const link = getByText("Google Maps privacy policy");
    expect(link.getAttribute("href")).toBe("https://policies.google.com/privacy");
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("aria-label")).toBe("Google Maps privacy policy (opens in new tab)");
  });

  it("allows its category for the whole site and keeps the other saved choices", async () => {
    await mountEmbed();
    const { manager } = getCookieYes();
    manager.acceptSelected(["analytics"]);
    await flushPromises();
    await click(getByText("Allow Functional cookies"));
    expect(manager.committedCategories).toMatchObject({
      analytics: true,
      functional: true,
      advertisement: false,
    });
    expect(document.querySelector("iframe")?.getAttribute("src")).toBe(PASTED);
  });

  it("loads the map with the attributes of Google's own embed code", async () => {
    await mountEmbed();
    getCookieYes().manager.acceptAll();
    await flushPromises();
    const iframe = document.querySelector("iframe");
    expect(iframe?.getAttribute("src")).toBe(PASTED);
    expect(iframe?.getAttribute("title")).toBe(TITLE);
    expect(iframe?.getAttribute("referrerpolicy")).toBe("strict-origin-when-cross-origin");
    expect(iframe?.hasAttribute("allowfullscreen")).toBe(true);
    expect(iframe?.getAttribute("loading")).toBe("lazy");
    expect(iframe?.hasAttribute("allow")).toBe(false);
  });

  it("returns to the placeholder when the category is withdrawn", async () => {
    await mountEmbed();
    const { manager } = getCookieYes();
    manager.acceptAll();
    await flushPromises();
    expect(document.querySelector("iframe")).not.toBeNull();
    manager.rejectAll();
    await flushPromises();
    expect(document.querySelector("iframe")).toBeNull();
    expect(document.querySelector('[role="group"]')).not.toBeNull();
  });

  it("waits for functional by default, and for `category` when given", async () => {
    await mountEmbed();
    getCookieYes().manager.acceptSelected(["advertisement"]);
    await flushPromises();
    expect(document.querySelector("iframe")).toBeNull();
    unmountAll();
    await mountEmbed({ src: PASTED, category: "advertisement" });
    getCookieYes().manager.acceptSelected(["advertisement"]);
    await flushPromises();
    expect(document.querySelector("iframe")).not.toBeNull();
  });

  it("builds the address from `map` when there is no pasted `src`", async () => {
    await mountEmbed({
      map: { mode: "place", q: "Space Needle", key: "KEY", params: { zoom: 15 } },
    });
    getCookieYes().manager.acceptAll();
    await flushPromises();
    expect(document.querySelector("iframe")?.getAttribute("src")).toBe(
      "https://www.google.com/maps/embed/v1/place?key=KEY&q=Space+Needle&zoom=15",
    );
  });

  it("shows a poster only when given, from the address the developer chose", async () => {
    await mountEmbed();
    expect(document.querySelector("img")).toBeNull();
    unmountAll();
    await mountEmbed({ src: PASTED, poster: "/posters/office.jpg" });
    expect(document.querySelector("img")?.getAttribute("src")).toBe("/posters/office.jpg");
  });

  it("puts class on the box and the other attributes on the iframe", async () => {
    await mountEmbed({ src: PASTED, class: "office-map", id: "map" });
    getCookieYes().manager.acceptAll();
    await flushPromises();
    expect(document.querySelector(".cy-google-maps")?.classList.contains("office-map")).toBe(true);
    expect(document.querySelector("iframe")?.id).toBe("map");
  });

  it("uses the placeholder text from the translations when they have it", async () => {
    mountWith(
      {
        ...cookieOnly("GDPR"),
        i18n: {
          messages: {
            en: {
              embedPlaceholder: {
                message: "{provider} needs {category} cookies.",
                allow: "Turn on {category}",
                privacyPolicy: "Privacy at {provider}",
              },
            },
          },
        },
      },
      defineComponent({ render: () => h(GoogleMapsEmbed, { src: PASTED, title: TITLE } as never) }),
    );
    await flushPromises();
    expect(getByText("Google Maps needs Functional cookies.")).toBeTruthy();
    expect(getByText("Turn on Functional").tagName).toBe("BUTTON");
    expect(getByText("Privacy at Google Maps").tagName).toBe("A");
  });

  it("server-renders the placeholder even for a visitor who consented, and hydrates into the map", async () => {
    // A visitor who accepted everything on an earlier visit.
    document.cookie = `cookieyes-consent=${encodeURIComponent(
      "consentid:abc,consent:yes,action:yes,necessary:yes,functional:yes,analytics:yes,performance:yes,advertisement:yes,lastRenewedDate:1700000000000",
    )}`;
    const factory = () =>
      defineComponent({ render: () => h(GoogleMapsEmbed, { src: PASTED, title: TITLE } as never) });
    const html = await ssr(factory, cookieOnly("GDPR"));
    // The server is shared between visitors, so it must never decide to contact Google.
    expect(html).not.toContain("<iframe");
    expect(html).not.toMatch(GOOGLE_HOSTS);
    expect(html).toContain("cy-embed-content");

    const warnings = spyWarn();
    const { container } = await hydrate(html, factory, cookieOnly("GDPR"));
    expect(warnings.vueWarnings()).toEqual([]);
    expect(container.querySelector("iframe")?.getAttribute("src")).toBe(PASTED);
  });

  it("requires a title and exactly one of a pasted address or map options (type check)", () => {
    // Nothing is rendered: each entry below must fail the type check.
    const map = { mode: "place", q: "Space Needle", key: "KEY" } as const;
    const invalid: GoogleMapsEmbedProps[] = [
      // @ts-expect-error title is required
      { src: PASTED },
      // @ts-expect-error a pasted address or map options are required
      { title: TITLE },
      // @ts-expect-error a pasted address and map options together are not accepted
      { src: PASTED, map, title: TITLE },
    ];
    expect(invalid).toHaveLength(3);
  });
});
