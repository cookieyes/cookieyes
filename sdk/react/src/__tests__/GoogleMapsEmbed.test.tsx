import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GoogleMapsEmbed } from "../controls/GoogleMapsEmbed.js";
import { initCookieYes } from "../runtime.js";
import { clearCookie, mountOffline, teardown } from "./test-utils.js";

const TITLE = "Map of our office";
const PASTED = "https://www.google.com/maps/embed?pb=!1m13!1m8!1m3!1d2689.2!2d-122.35!3d47.62";
const GOOGLE_HOSTS = /google\.com\/maps|googleapis\.com|gstatic\.com/;

beforeEach(clearCookie);
afterEach(() => {
  cleanup();
  teardown();
});

describe("GoogleMapsEmbed", () => {
  it("renders no iframe and no map address before consent", () => {
    mountOffline("GDPR");
    const { container } = render(<GoogleMapsEmbed src={PASTED} title={TITLE} />);
    expect(container.querySelector("iframe")).toBeNull();
    // Nothing in the markup may point at a Google map host; the privacy link is a plain link.
    expect(container.innerHTML).not.toMatch(GOOGLE_HOSTS);
  });

  it("names the map, Google Maps and the category in the placeholder", () => {
    mountOffline("GDPR");
    render(<GoogleMapsEmbed src={PASTED} title={TITLE} />);
    expect(screen.getByRole("group", { name: TITLE })).toBeTruthy();
    expect(
      screen.getByText(
        "This content is hosted by Google Maps. Viewing it needs your consent to Functional cookies.",
      ),
    ).toBeTruthy();
  });

  it("links to Google's privacy policy in a new tab", () => {
    mountOffline("GDPR");
    render(<GoogleMapsEmbed src={PASTED} title={TITLE} />);
    const link = screen.getByRole("link", {
      name: "Google Maps privacy policy (opens in new tab)",
    });
    expect(link.getAttribute("href")).toBe("https://policies.google.com/privacy");
    expect(link.getAttribute("target")).toBe("_blank");
  });

  it("allows its category for the whole site and keeps the other saved choices", () => {
    const rt = mountOffline("GDPR");
    rt.manager.acceptSelected(["analytics"]);
    const { container } = render(<GoogleMapsEmbed src={PASTED} title={TITLE} />);
    fireEvent.click(screen.getByRole("button", { name: "Allow Functional cookies" }));
    expect(rt.manager.committedCategories).toMatchObject({
      analytics: true,
      functional: true,
      advertisement: false,
    });
    expect(container.querySelector("iframe")?.getAttribute("src")).toBe(PASTED);
  });

  it("loads the map with the attributes of Google's own embed code", () => {
    const rt = mountOffline("GDPR");
    rt.manager.acceptAll();
    const { container } = render(<GoogleMapsEmbed src={PASTED} title={TITLE} />);
    const iframe = container.querySelector("iframe");
    expect(iframe?.getAttribute("src")).toBe(PASTED);
    expect(iframe?.getAttribute("title")).toBe(TITLE);
    expect(iframe?.getAttribute("referrerpolicy")).toBe("strict-origin-when-cross-origin");
    expect(iframe?.hasAttribute("allowfullscreen")).toBe(true);
    expect(iframe?.getAttribute("loading")).toBe("lazy");
    expect(iframe?.hasAttribute("allow")).toBe(false);
  });

  it("returns to the placeholder when the category is withdrawn", () => {
    const rt = mountOffline("GDPR");
    rt.manager.acceptAll();
    const { container } = render(<GoogleMapsEmbed src={PASTED} title={TITLE} />);
    expect(container.querySelector("iframe")).not.toBeNull();
    act(() => rt.manager.rejectAll());
    expect(container.querySelector("iframe")).toBeNull();
    expect(screen.getByRole("group", { name: TITLE })).toBeTruthy();
  });

  it("waits for functional by default, and for `category` when given", () => {
    const rt = mountOffline("GDPR");
    rt.manager.acceptSelected(["advertisement"]);
    const { container, rerender } = render(<GoogleMapsEmbed src={PASTED} title={TITLE} />);
    expect(container.querySelector("iframe")).toBeNull();
    rerender(<GoogleMapsEmbed src={PASTED} title={TITLE} category="advertisement" />);
    expect(container.querySelector("iframe")).not.toBeNull();
  });

  it("builds the address from `map` when there is no pasted `src`", () => {
    const rt = mountOffline("GDPR");
    rt.manager.acceptAll();
    const { container } = render(
      <GoogleMapsEmbed
        map={{ mode: "place", q: "Space Needle", key: "KEY", params: { zoom: 15 } }}
        title={TITLE}
      />,
    );
    expect(container.querySelector("iframe")?.getAttribute("src")).toBe(
      "https://www.google.com/maps/embed/v1/place?key=KEY&q=Space+Needle&zoom=15",
    );
  });

  it("shows a poster only when given, from the address the developer chose", () => {
    mountOffline("GDPR");
    const { container, rerender } = render(<GoogleMapsEmbed src={PASTED} title={TITLE} />);
    expect(container.querySelector("img")).toBeNull();
    rerender(<GoogleMapsEmbed src={PASTED} title={TITLE} poster="/posters/office.jpg" />);
    expect(container.querySelector("img")?.getAttribute("src")).toBe("/posters/office.jpg");
  });

  it("puts className on the box and the other attributes on the iframe", () => {
    const rt = mountOffline("GDPR");
    rt.manager.acceptAll();
    const { container } = render(
      <GoogleMapsEmbed src={PASTED} title={TITLE} className="office-map" id="map" />,
    );
    expect(container.querySelector(".cy-google-maps")?.classList.contains("office-map")).toBe(true);
    expect(container.querySelector("iframe")?.id).toBe("map");
  });

  it("uses the placeholder text from the translations when they have it", () => {
    teardown();
    initCookieYes({
      mode: "cookie-only",
      regulation: "GDPR",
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
    });
    render(<GoogleMapsEmbed src={PASTED} title={TITLE} />);
    expect(screen.getByText("Google Maps needs Functional cookies.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Turn on Functional" })).toBeTruthy();
    expect(screen.getByRole("link", { name: /^Privacy at Google Maps/ })).toBeTruthy();
  });

  it("server-renders the placeholder even for a visitor who consented, and hydrates into the map", async () => {
    const rt = mountOffline("GDPR");
    rt.manager.acceptAll();
    const tree = <GoogleMapsEmbed src={PASTED} title={TITLE} />;
    const html = renderToString(tree);
    // The server is shared between visitors, so it must never decide to contact Google.
    expect(html).not.toContain("<iframe");
    expect(html).not.toMatch(GOOGLE_HOSTS);
    expect(html).toContain("cy-embed-content");

    const container = document.createElement("div");
    container.innerHTML = html;
    document.body.append(container);
    const errors: string[] = [];
    const spy = vi.spyOn(console, "error").mockImplementation((...args: unknown[]) => {
      errors.push(args.map(String).join(" "));
    });
    let root: ReturnType<typeof hydrateRoot> | undefined;
    await act(async () => {
      root = hydrateRoot(container, tree, {
        onRecoverableError: (error) => errors.push(String(error)),
      });
    });
    expect(errors.filter((message) => /hydrat/i.test(message))).toEqual([]);
    expect(container.querySelector("iframe")?.getAttribute("src")).toBe(PASTED);
    act(() => root?.unmount());
    container.remove();
    spy.mockRestore();
  });

  it("requires a title and exactly one of a pasted address or map options (type check)", () => {
    // Nothing is rendered: each element below must fail the type check.
    const map = { mode: "place", q: "Space Needle", key: "KEY" } as const;
    const invalid = [
      // @ts-expect-error title is required
      <GoogleMapsEmbed key="no-title" src={PASTED} />,
      // @ts-expect-error a pasted address or map options are required
      <GoogleMapsEmbed key="no-source" title={TITLE} />,
      // @ts-expect-error a pasted address and map options together are not accepted
      <GoogleMapsEmbed key="both" src={PASTED} map={map} title={TITLE} />,
    ];
    expect(invalid).toHaveLength(3);
  });
});
