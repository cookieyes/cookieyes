import { _categoryLabel, _embedPlaceholderText } from "@cookieyes/core";
import { defineComponent, h, type PropType } from "vue";
import { useCategories } from "../composables/useCategories.js";
import { _useRuntime } from "../composables/useRuntime.js";
import { useTranslations } from "../composables/useTranslations.js";

/**
 * What `YouTubeEmbed` and `GoogleMapsEmbed` show until their category is granted: the provider
 * and the category in the visitor's language, a button that allows the category for the whole
 * site, and the provider's privacy policy, over an optional poster. The default slot is the icon
 * that says what kind of content waits here.
 */
export const EmbedPlaceholder = defineComponent({
  name: "EmbedPlaceholder",
  props: {
    provider: { type: String, required: true },
    privacyUrl: { type: String, required: true },
    category: { type: String, required: true },
    title: { type: String, required: true },
    // Typed with `undefined` so the embeds can pass their own optional `poster` through.
    poster: String as PropType<string | undefined>,
  },
  setup(props, { slots }) {
    const runtime = _useRuntime("<EmbedPlaceholder>");
    const t = useTranslations();
    const categories = useCategories();

    // Allows this one category for the whole site and keeps the visitor's other saved choices,
    // the same as the button `blockIframes()` draws.
    const allowCategory = () => {
      const granted = runtime.manager.committedCategories;
      runtime.manager.acceptSelected([
        ...Object.keys(granted).filter((id) => granted[id]),
        props.category,
      ]);
    };

    return () => {
      const text = t.value.embedPlaceholder ?? _embedPlaceholderText;
      const label = _categoryLabel(
        props.category,
        t.value,
        categories.value,
        runtime.getCategoryText(props.category),
      );
      const fill = (template: string) =>
        template.replace("{provider}", props.provider).replace("{category}", label);
      const privacyPolicy = fill(text.privacyPolicy);

      return [
        // Only an image the developer hosts: the provider's own thumbnail would contact it
        // before consent.
        props.poster
          ? h("img", { class: "cy-embed-poster", src: props.poster, alt: "", loading: "lazy" })
          : null,
        h("div", { class: "cy-embed-content", role: "group", "aria-label": props.title }, [
          slots.default?.(),
          h("p", null, fill(text.message)),
          h(
            "button",
            { class: "cy-btn cy-btn-primary", type: "button", onClick: allowCategory },
            fill(text.allow),
          ),
          h(
            "a",
            {
              href: props.privacyUrl,
              target: "_blank",
              rel: "noopener",
              "aria-label": `${privacyPolicy} (${t.value.opensInNewTab})`,
            },
            privacyPolicy,
          ),
        ]),
      ];
    };
  },
});
