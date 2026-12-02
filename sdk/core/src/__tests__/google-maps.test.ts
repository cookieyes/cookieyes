import { describe, expect, it } from "vitest";
import { googleMapsEmbedUrl } from "../google-maps.js";

describe("googleMapsEmbedUrl", () => {
  it("builds the address of a place, with the key first as in Google's docs", () => {
    expect(googleMapsEmbedUrl({ mode: "place", q: "Space Needle, Seattle", key: "KEY" })).toBe(
      "https://www.google.com/maps/embed/v1/place?key=KEY&q=Space+Needle%2C+Seattle",
    );
  });

  it("builds a search, a view and directions from what each needs", () => {
    expect(googleMapsEmbedUrl({ mode: "search", q: "coffee near Seattle", key: "KEY" })).toBe(
      "https://www.google.com/maps/embed/v1/search?key=KEY&q=coffee+near+Seattle",
    );
    expect(googleMapsEmbedUrl({ mode: "view", center: "47.6205,-122.3493", key: "KEY" })).toBe(
      "https://www.google.com/maps/embed/v1/view?key=KEY&center=47.6205%2C-122.3493",
    );
    expect(
      googleMapsEmbedUrl({
        mode: "directions",
        origin: "Seattle",
        destination: "Tacoma",
        key: "KEY",
      }),
    ).toBe(
      "https://www.google.com/maps/embed/v1/directions?key=KEY&origin=Seattle&destination=Tacoma",
    );
  });

  it("builds Street View from a location or a panorama id", () => {
    expect(
      googleMapsEmbedUrl({ mode: "streetview", location: "47.6205,-122.3493", key: "KEY" }),
    ).toBe("https://www.google.com/maps/embed/v1/streetview?key=KEY&location=47.6205%2C-122.3493");
    expect(
      googleMapsEmbedUrl({ mode: "streetview", pano: "tu510ie_z4ptBZYo2BGEJg", key: "KEY" }),
    ).toBe("https://www.google.com/maps/embed/v1/streetview?key=KEY&pano=tu510ie_z4ptBZYo2BGEJg");
  });

  it("adds map parameters as given, without dropping unknown ones", () => {
    expect(
      googleMapsEmbedUrl({
        mode: "place",
        q: "Space Needle",
        key: "KEY",
        params: { zoom: 15, maptype: "satellite", anything: "kept" },
      }),
    ).toBe(
      "https://www.google.com/maps/embed/v1/place?key=KEY&q=Space+Needle&zoom=15&maptype=satellite&anything=kept",
    );
  });

  it("encodes the key and the values, so they cannot change the address", () => {
    expect(googleMapsEmbedUrl({ mode: "place", q: "a&zoom=1", key: "k&y" })).toBe(
      "https://www.google.com/maps/embed/v1/place?key=k%26y&q=a%26zoom%3D1",
    );
  });
});
