import { type LoaderPlugin, loader } from "fumadocs-core/source";
import { pageSchema } from "fumadocs-core/source/schema";
import { statusBadgesPlugin } from "fumadocs-core/source/status-badges";
import { defineDocs } from "fumadocs-mdx/macro";
import { createElement } from "react";
import { IntegrationLogo } from "@/components/docs/IntegrationLogo";
import { SidebarBadge } from "@/components/docs/SidebarBadge";
import {
  CUSTOM_INTEGRATION,
  integrationBySlug,
  integrationSlugOf,
} from "@/lib/integrations-catalog";

/**
 * The docs collection. `dir` is resolved from the app root, so the MDX tree lives at
 * apps/web/content/docs and is versioned alongside the app that renders it.
 *
 * The frontmatter schema gains an optional `status` ("new" or "beta"). The schema
 * strips keys it does not know, so it is declared here; it refines the string schema
 * of `description` rather than importing a validation library the app does not depend on,
 * so a typo such as `status: nwe` fails the build instead of silently showing no chip.
 */
const docs = defineDocs({
  dir: "content/docs",
  docs: {
    schema: pageSchema.extend({
      status: pageSchema.shape.description.refine(
        (value) => value === undefined || value === "new" || value === "beta",
        { message: 'status must be "new" or "beta"' },
      ),
    }),
  },
});

/**
 * Puts each integration's logo before its label in the sidebar, on the desktop rail and the
 * mobile drawer alike. Keyed off the page's slug against the catalog, so the page files carry
 * no icon field (the generated framework pages would drop one) and a new vendor gets its logo
 * with its catalog entry.
 */
const integrationLogosPlugin: LoaderPlugin = {
  name: "cookieyes:integration-logos",
  transformPageTree: {
    file(node, filePath) {
      const slug = filePath ? integrationSlugOf(filePath) : null;
      if (slug && (slug === CUSTOM_INTEGRATION.slug || integrationBySlug(slug))) {
        node.icon = createElement(IntegrationLogo, { slug });
      }
      return node;
    },
  },
};

export const source = loader({
  baseUrl: "/docs",
  source: docs.toFumadocsSource(),
  // Adds the NEW / BETA chip after the page's label in the sidebar tree.
  plugins: [
    integrationLogosPlugin,
    statusBadgesPlugin({ renderBadge: (status) => createElement(SidebarBadge, { status }) }),
  ],
});
