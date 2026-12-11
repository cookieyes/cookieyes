"use client";

import { RootProvider } from "fumadocs-ui/provider/next";
import type { ReactNode } from "react";
import { AgentTools } from "@/components/AgentTools";
import { SearchDialog } from "@/components/docs/SearchDialog";
import { SearchIndexProvider } from "@/components/docs/search-index-context";
import type { SearchIndexEntry } from "@/lib/search-index";

/**
 * App-wide providers.
 *
 * This exists as a client boundary so the custom search dialog can be handed to
 * RootProvider: a component type cannot cross from a server layout, but the page
 * index it needs is plain data and does.
 *
 * The site opens light and ignores the OS colour scheme; a visitor's own choice is stored by
 * next-themes and shared by the landing, Playground, 404 and docs.
 */
export function Providers({
  pageIndex,
  children,
}: {
  pageIndex: SearchIndexEntry[];
  children: ReactNode;
}) {
  return (
    <SearchIndexProvider value={pageIndex}>
      <RootProvider
        search={{ SearchDialog }}
        theme={{ defaultTheme: "light", enableSystem: false }}
      >
        <AgentTools />
        {children}
      </RootProvider>
    </SearchIndexProvider>
  );
}
