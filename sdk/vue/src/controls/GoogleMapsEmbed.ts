import {
  type ConsentCategory,
  type GoogleMapsEmbedUrlOptions,
  googleMapsEmbedUrl,
} from "@cookieyes/core";
import { defineComponent, h, type PropType } from "vue";
import { _useRuntime } from "../composables/useRuntime.js";
import type { PartComponent } from "../primitives/utils.js";
import { EmbedPlaceholder } from "./EmbedPlaceholder.js";
import { GatedFrame, type GatedFrameProps } from "./GatedFrame.js";

/** Props of `<GoogleMapsEmbed>`. */
export type GoogleMapsEmbedProps = Omit<
  GatedFrameProps,
  "src" | "category" | "title" | "width" | "height"
> &
  (
    | {
        /** The address copied from Google Maps with "Share, Embed a map". Needs no key. */
        src: string;
        map?: undefined;
      }
    | {
        /** The map described for the Maps Embed API, as `googleMapsEmbedUrl()` takes it. */
        map: GoogleMapsEmbedUrlOptions;
        src?: undefined;
      }
  ) & {
    /** Names the map for screen readers. */
    title: string;
    /** The category the map waits for. Defaults to `functional`. */
    category?: ConsentCategory | undefined;
    /** An image you host, shown behind the placeholder. Nothing is fetched from Google. */
    poster?: string | undefined;
  };

/**
 * A Google map that loads only while its category is consented to. Until then it shows a
 * placeholder with a button that allows the category. Both fill one 4:3 box, so nothing moves
 * when they swap. `class` and `style` go to that box; size it with your own class, because the
 * SDK writes no inline styles. The other attributes go to the iframe.
 */
export const GoogleMapsEmbed: PartComponent<
  GoogleMapsEmbedProps,
  Record<never, never>,
  object
> = defineComponent({
  name: "GoogleMapsEmbed",
  inheritAttrs: false,
  props: {
    src: String,
    map: Object as PropType<GoogleMapsEmbedUrlOptions>,
    title: { type: String, required: true },
    category: { type: String, default: "functional" },
    poster: String,
  },
  setup(props, { attrs }) {
    // Only for the error message when the plugin is missing; the placeholder reads the runtime.
    _useRuntime("<GoogleMapsEmbed>");

    return () => {
      const { class: className, style, ...iframeAttrs } = attrs;
      return h("div", { class: ["cy-embed", "cy-google-maps", className], style }, [
        h(
          GatedFrame,
          {
            // The attributes of Google's own embed code.
            referrerpolicy: "strict-origin-when-cross-origin",
            allowfullscreen: true,
            loading: "lazy",
            ...iframeAttrs,
            // Runtime prop declarations cannot say "a pasted address or map options"; the public
            // `GoogleMapsEmbedProps` type does, so the cast only restores what it already checked.
            src: props.src ?? googleMapsEmbedUrl(props.map as GoogleMapsEmbedUrlOptions),
            category: props.category,
            title: props.title,
          },
          {
            placeholder: () =>
              h(
                EmbedPlaceholder,
                {
                  provider: "Google Maps",
                  privacyUrl: "https://policies.google.com/privacy",
                  category: props.category,
                  title: props.title,
                  poster: props.poster,
                },
                {
                  default: () =>
                    h(
                      "svg",
                      { class: "cy-embed-icon", viewBox: "0 0 48 48", "aria-hidden": "true" },
                      [
                        h("circle", { cx: 24, cy: 24, r: 24, fill: "currentColor", opacity: 0.25 }),
                        h("path", {
                          d: "M24 11a8 8 0 0 0-8 8c0 6 8 15 8 15s8-9 8-15a8 8 0 0 0-8-8zm0 11a3 3 0 1 1 0-6 3 3 0 0 1 0 6z",
                          fill: "currentColor",
                        }),
                      ],
                    ),
                },
              ),
          },
        ),
      ]);
    };
  },
}) as unknown as PartComponent<GoogleMapsEmbedProps, Record<never, never>, object>;
