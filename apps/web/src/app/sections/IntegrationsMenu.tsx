import type { CSSProperties, ReactNode } from "react";
import {
  CUSTOM_INTEGRATION,
  CUSTOM_INTEGRATION_HREF,
  INTEGRATION_GROUPS,
  INTEGRATIONS_HUB_HREF,
  integrationCount,
  integrationHref,
  integrationsInGroup,
} from "@/lib/integrations-catalog";
import { NavDropdown } from "./NavDropdown";

/**
 * The vendor marks in public/figma-logos, used as masks so each one draws as a single-colour
 * glyph: muted at rest and the vendor's brand colour on hover, as the menu's design has it.
 */
const GLYPH_MASK: Record<string, string> = {
  ga4: "ga4.svg",
  "google-tag-manager": "google-tag-manager.svg",
  "google-ads": "google-ads.svg",
  "ahrefs-analytics": "ahrefs.svg",
  matomo: "matomo.svg",
  "plausible-analytics": "plausible-analytics.svg",
  "vercel-analytics": "vercel-analytics-light.svg",
  posthog: "posthog-light.svg",
  mixpanel: "mixpanel-light.png",
  segment: "segment.svg",
  hotjar: "hotjar.svg",
  "microsoft-clarity": "clarity-color.png",
  sentry: "sentry-light.svg",
  "vercel-speed-insights": "vercel-analytics-light.svg",
  "meta-pixel": "meta.svg",
  "tiktok-pixel": "tiktok-pixel-light.svg",
  "microsoft-uet": "microsoft-uet.svg",
  "google-maps": "google-maps.svg",
};

/**
 * Drawn here because the logo folder has no single-colour mark for them: LinkedIn's file sits
 * on a white square, Reddit's on a white circle and YouTube's play button is white, which a
 * mask turns into a plain block.
 * Crisp's file is a white bubble on a blue square, which a mask also turns into a block, so the
 * menu draws the bubble. Amplitude, the X Pixel and Cloudflare Zaraz have no file, so their
 * marks are drawn here in one colour, from the same shapes as their cards (see IntegrationLogo).
 */
const GLYPH_PATH: Record<string, ReactNode> = {
  "google-consent-mode": (
    <path
      d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5l-8-3Zm-1.2 13.6-3.6-3.6 1.4-1.4 2.2 2.2 4.8-4.8 1.4 1.4-6.2 6.2Z"
      fill="currentColor"
    />
  ),
  "linkedin-insight": (
    <path
      fillRule="evenodd"
      d="M4 2h16a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Zm3 5.5a1.6 1.6 0 1 0 0-3.2 1.6 1.6 0 0 0 0 3.2ZM5.6 9.5v9h2.9v-9H5.6Zm4.7 0v9h2.9v-4.6c0-1.2.4-2.3 1.9-2.3s1.6 1.3 1.6 2.4v4.5h2.9v-5.1c0-2.6-.6-4.2-3.5-4.2-1.4 0-2.4.7-2.9 1.5V9.5h-2.8Z"
      fill="currentColor"
    />
  ),
  "reddit-pixel": <path d="M12 0C5.373 0 0 5.373 0 12c0 3.314 1.343 6.314 3.515 8.485l-2.286 2.286C.775 23.225 1.097 24 1.738 24H12c6.627 0 12-5.373 12-12S18.627 0 12 0Zm4.388 3.199c1.104 0 1.999.895 1.999 1.999 0 1.105-.895 2-1.999 2-.946 0-1.739-.657-1.947-1.539v.002c-1.147.162-2.032 1.15-2.032 2.341v.007c1.776.067 3.4.567 4.686 1.363.473-.363 1.064-.58 1.707-.58 1.547 0 2.802 1.254 2.802 2.802 0 1.117-.655 2.081-1.601 2.531-.088 3.256-3.637 5.876-7.997 5.876-4.361 0-7.905-2.617-7.998-5.87-.954-.447-1.614-1.415-1.614-2.538 0-1.548 1.255-2.802 2.803-2.802.645 0 1.239.218 1.712.585 1.275-.79 2.881-1.291 4.64-1.365v-.01c0-1.663 1.263-3.034 2.88-3.207.188-.911.993-1.595 1.959-1.595Zm-8.085 8.376c-.784 0-1.459.78-1.506 1.797-.047 1.016.64 1.429 1.426 1.429.786 0 1.371-.369 1.418-1.385.047-1.017-.553-1.841-1.338-1.841Zm7.406 0c-.786 0-1.385.824-1.338 1.841.047 1.017.634 1.385 1.418 1.385.785 0 1.473-.413 1.426-1.429-.046-1.017-.721-1.797-1.506-1.797Zm-3.703 4.013c-.974 0-1.907.048-2.77.135-.147.015-.241.168-.183.305.483 1.154 1.622 1.964 2.953 1.964 1.33 0 2.47-.81 2.953-1.964.057-.137-.037-.29-.184-.305-.863-.087-1.795-.135-2.769-.135Z" fill="currentColor" />,
  amplitude:   (
    <g transform="scale(0.09375)">
      <path d="M128,0 C198.682731,0 256,57.3172691 256,128 C256,198.682731 198.682731,256 128,256 C57.3172691,256 0,198.734137 0,128 C0,57.2658635 57.3172691,0 128,0 Z M111.08755,39.1196787 C95.3060241,39.1710843 81.015261,64.5654618 68.7293173,114.531727 C60.0417671,114.428916 52.0738956,114.274699 44.6200803,114.171888 L44.6200803,114.171888 L43.4891566,114.171888 C42.5638554,114.120482 41.6385542,114.171888 40.713253,114.274699 C36.497992,115.045783 33.4650602,118.746988 33.4650602,123.013655 C33.4650602,127.383133 36.7036145,131.135743 41.0216867,131.804016 L41.0216867,131.804016 L41.124498,131.906827 L64.7196787,131.906827 C62.5092369,141.879518 60.6072289,151.800803 59.0136546,161.310843 L59.0136546,161.310843 L58.2939759,165.474699 L58.2939759,165.680321 C58.2939759,167.685141 59.3220884,169.535743 61.0184739,170.615261 C63.7429719,172.363052 67.3927711,171.540562 69.1405622,168.816064 L69.1405622,168.816064 L69.2947791,168.970281 L80.8610442,131.906827 L136.584739,131.906827 C140.851406,148.048193 145.272289,164.652209 151.13253,180.279518 C154.268273,188.658635 161.567871,208.192771 173.80241,208.295582 L173.80241,208.295582 L173.956627,208.295582 C192.873896,208.295582 200.276305,177.709237 205.159839,157.455422 C206.239357,153.085944 207.113253,149.333333 207.987149,146.55743 L207.987149,146.55743 L208.346988,145.426506 L208.398639,145.260296 C208.799202,143.815444 207.983341,142.271724 206.547791,141.776707 C205.057028,141.262651 203.360643,142.033735 202.846586,143.575904 L202.846586,143.575904 L202.435341,144.706827 C200.841767,149.179116 199.351004,153.342972 198.014458,157.095582 L198.014458,157.095582 L197.911647,157.404016 C189.686747,180.587952 185.985542,191.17751 178.634538,191.17751 L178.634538,191.17751 L178.171888,191.17751 C168.764659,191.17751 159.974297,153.034538 156.632932,138.692369 C156.06747,136.2249 155.553414,133.911647 155.039357,131.906827 L155.039357,131.906827 L215.697992,131.906827 C216.77751,131.906827 217.857028,131.649799 218.833735,131.135743 L218.833735,131.135743 L218.881124,131.097189 C218.936546,131.058635 219.013655,131.02008 219.090763,130.981526 L219.090763,130.981526 L219.399197,130.775904 L219.553414,130.673092 C219.707631,130.570281 219.861847,130.46747 220.016064,130.313253 L220.016064,130.313253 L220.243135,130.124799 C221.357028,129.156426 222.146185,127.804016 222.483534,126.406426 C223.254618,122.756627 220.838554,119.158233 217.188755,118.438554 L217.188755,118.438554 L216.880321,118.438554 C216.520482,118.387149 216.212048,118.335743 215.852209,118.335743 L215.852209,118.335743 L214.926908,118.232932 C193.490763,116.690763 171.437751,116.073896 150.721285,115.662651 L150.721285,115.662651 L150.66988,115.508434 C140.645783,77.7253012 128.051406,39.1196787 111.08755,39.1196787 Z M110.419277,56.1349398 C111.293173,56.1349398 112.115663,56.648996 112.835341,57.5742972 C114.583133,60.3502008 117.66747,66.5702811 122.24257,80.346988 C125.378313,89.8056225 128.771084,101.57751 132.369478,115.251406 C118.695582,115.045783 104.918876,114.891566 91.5534137,114.737349 L91.5534137,114.737349 L84.7678715,114.685944 C92.4273092,84.7678715 101.731727,62.097992 108.568675,56.7518072 C109.134137,56.3919679 109.751004,56.1349398 110.419277,56.1349398 Z" fill="currentColor" />
    </g>
  ),
  "x-pixel": (
    <path d="M14.234 10.162 22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299-.929-1.329L3.076 1.56h3.182l5.965 8.532.929 1.329 7.754 11.09h-3.182z" fill="currentColor" />
  ),
  crisp: (
    <path
      d="M4 5h16v11H9l-5 4V5Z"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
    />
  ),
  "cloudflare-zaraz": (
    <path d="M16.5088 16.8447c.1475-.5068.0908-.9707-.1553-1.3154-.2246-.3164-.6045-.499-1.0615-.5205l-8.6592-.1123a.1559.1559 0 0 1-.1333-.0713c-.0283-.042-.0351-.0986-.021-.1553.0278-.084.1123-.1484.2036-.1562l8.7359-.1123c1.0351-.0489 2.1601-.8868 2.5537-1.9136l.499-1.3013c.0215-.0561.0293-.1128.0147-.168-.5625-2.5463-2.835-4.4453-5.5499-4.4453-2.5039 0-4.6284 1.6177-5.3876 3.8614-.4927-.3658-1.1187-.5625-1.794-.499-1.2026.119-2.1665 1.083-2.2861 2.2856-.0283.31-.0069.6128.0635.894C1.5683 13.171 0 14.7754 0 16.752c0 .1748.0142.3515.0352.5273.0141.083.0844.1475.1689.1475h15.9814c.0909 0 .1758-.0645.2032-.1553l.12-.4268zm2.7568-5.5634c-.0771 0-.1611 0-.2383.0112-.0566 0-.1054.0415-.127.0976l-.3378 1.1744c-.1475.5068-.0918.9707.1543 1.3164.2256.3164.6055.498 1.0625.5195l1.8437.1133c.0557 0 .1055.0263.1329.0703.0283.043.0351.1074.0214.1562-.0283.084-.1132.1485-.204.1553l-1.921.1123c-1.041.0488-2.1582.8867-2.5527 1.914l-.1406.3585c-.0283.0713.0215.1416.0986.1416h6.5977c.0771 0 .1474-.0489.169-.126.1122-.4082.1757-.837.1757-1.2803 0-2.6025-2.125-4.727-4.7344-4.727" fill="currentColor" />
  ),
  youtube: (
    <path
      fillRule="evenodd"
      d="M5 4.5h14A3.5 3.5 0 0 1 22.5 8v8a3.5 3.5 0 0 1-3.5 3.5H5A3.5 3.5 0 0 1 1.5 16V8A3.5 3.5 0 0 1 5 4.5Zm5 4.2v6.6l5.6-3.3L10 8.7Z"
      fill="currentColor"
    />
  ),
};

function Glyph({ slug }: { slug: string }) {
  const mask = GLYPH_MASK[slug];
  if (mask) {
    return (
      <span
        className="cy-nav-icon cy-nav-icon-mask"
        aria-hidden="true"
        style={{ "--glyph": `url("/figma-logos/${mask}")` } as CSSProperties}
      />
    );
  }
  return (
    <span className="cy-nav-icon" aria-hidden="true">
      <svg width="16" height="16" viewBox="0 0 24 24">
        {GLYPH_PATH[slug]}
      </svg>
    </span>
  );
}

function Arrow() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </svg>
  );
}

/** The groups two to a column, so three columns sit beside the aside. */
const COLUMNS = [0, 2, 4].map((start) => INTEGRATION_GROUPS.slice(start, start + 2));

/** The header's Integrations menu, filled from the catalog so it lists exactly what ships. */
export function IntegrationsMenu() {
  return (
    <NavDropdown
      label="Integrations"
      className="cy-nav-dd-wide"
      panelClassName="cy-nav-panel cy-nav-panel-int"
    >
      <div className="cy-nav-aside">
        <span className="cy-nav-eyebrow">Integrations</span>
        <span className="cy-nav-title">{integrationCount()} integrations, gated in code.</span>
        <span className="cy-nav-blurb">
          Each one is mapped to a consent category.
        </span>
        <code className="cy-nav-snippet" data-terminal="1">
          <span className="cy-nav-snippet-tag">{"<GatedScript"}</span>
          {"\n  "}
          <span className="cy-nav-snippet-attr">id</span>={'"'}
          <span className="cy-nav-snippet-str">tool</span>
          {'"\n  '}
          <span className="cy-nav-snippet-attr">src</span>={'"'}
          <span className="cy-nav-snippet-str">/tool.js</span>
          {'"\n  '}
          <span className="cy-nav-snippet-attr">category</span>={'"'}
          <span className="cy-nav-snippet-str">analytics</span>
          {'"\n'}
          <span className="cy-nav-snippet-tag">{"/>"}</span>
        </code>
        <div className="cy-nav-aside-links">
          <a href={INTEGRATIONS_HUB_HREF} className="cy-nav-foot">
            All integrations
            <Arrow />
          </a>
          <a href={CUSTOM_INTEGRATION_HREF} className="cy-nav-foot">
            {CUSTOM_INTEGRATION.name}
            <Arrow />
          </a>
        </div>
      </div>
      {COLUMNS.map((groups) => (
        <div key={groups.join()} className="cy-nav-int-col">
          {groups.map((group) => (
            <div key={group} className="cy-nav-int-group">
              <span className="cy-nav-eyebrow">{group}</span>
              {integrationsInGroup(group).map((entry) => (
                <a
                  key={entry.slug}
                  href={integrationHref(entry)}
                  className="cy-nav-item cy-nav-item-compact"
                  style={{ "--brand": entry.brand } as CSSProperties}
                >
                  <Glyph slug={entry.slug} />
                  <span className="cy-nav-item-name">{entry.name}</span>
                </a>
              ))}
            </div>
          ))}
        </div>
      ))}
    </NavDropdown>
  );
}

/** The same vendor mark, for the mobile menu's items and its category logo stacks. */
export const IntegrationGlyph = Glyph;
