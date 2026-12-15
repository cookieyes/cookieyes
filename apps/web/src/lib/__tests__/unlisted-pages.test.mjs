import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { findPath } from "fumadocs-core/page-tree";
import { findNeighbourInSection, withUnlistedPagesInTheirRoot } from "../unlisted-pages.ts";

// The sidebar shows the last root folder on the path to the current page (fumadocs-ui's
// tree context). These tests walk the same path and check which root that is.

const page = (url) => ({ type: "page", name: url, url });
const installation = page("/docs/nextjs/getting-started/installation");
const nextjs = {
  type: "folder",
  name: "Next.js",
  root: true,
  children: [{ type: "folder", name: "Getting Started", children: [installation] }],
};
const testing = page("/docs/nextjs/testing");
const integrationsPage = page("/docs/nextjs/integrations/segment");
const integrations = {
  type: "folder",
  name: "Integrations",
  root: true,
  children: [integrationsPage],
};
const tree = {
  name: "SDKs",
  children: [nextjs],
  fallback: {
    name: "SDKs",
    children: [{ type: "folder", name: "nextjs", children: [testing, integrations] }],
  },
};

function sidebarRoot(root, url) {
  const path =
    findPath(root.children, (n) => n.type === "page" && n.url === url) ??
    findPath(root.fallback.children, (n) => n.type === "page" && n.url === url) ??
    [];
  return path.findLast((n) => n.type === "folder" && n.root) ?? root;
}

describe("withUnlistedPagesInTheirRoot", () => {
  it("shows the framework's sidebar on an unlisted page", () => {
    const root = sidebarRoot(withUnlistedPagesInTheirRoot(tree), testing.url);
    assert.equal(root.children, nextjs.children);
  });

  it("does not list the unlisted page in the framework's sidebar", () => {
    const wrapped = withUnlistedPagesInTheirRoot(tree);
    assert.equal(wrapped.children, tree.children);
    assert.ok(!JSON.stringify(nextjs).includes(testing.url));
  });

  it("leaves a root folder in the fallback with its own sidebar", () => {
    const root = sidebarRoot(withUnlistedPagesInTheirRoot(tree), integrationsPage.url);
    assert.equal(root, integrations);
  });

  it("leaves listed pages where they are", () => {
    const root = sidebarRoot(withUnlistedPagesInTheirRoot(tree), installation.url);
    assert.equal(root, nextjs);
  });

  it("without the wrap, an unlisted page loses the framework's sidebar", () => {
    assert.equal(sidebarRoot(tree, testing.url), tree);
  });
});

describe("findNeighbourInSection", () => {
  const vueTesting = page("/docs/vue/testing");
  const glossary = page("/docs/nextjs/glossary");
  const typescript = page("/docs/nextjs/typescript");
  const overview = page("/docs/nextjs/integrations");
  const custom = page("/docs/nextjs/integrations/custom-integration");
  const quickstart = page("/docs/nextjs/getting-started/quickstart");
  const listedNextjs = {
    ...nextjs,
    children: [{ type: "folder", name: "Getting Started", children: [installation, quickstart] }],
  };
  const tabs = {
    type: "folder",
    name: "Integrations",
    root: true,
    index: overview,
    children: [custom],
  };
  const full = {
    name: "SDKs",
    children: [listedNextjs],
    fallback: {
      name: "SDKs",
      children: [
        { type: "folder", name: "nextjs", children: [glossary, typescript, tabs] },
        { type: "folder", name: "vue", children: [vueTesting] },
      ],
    },
  };

  it("keeps a listed page's neighbours from its framework's tree", () => {
    const { previous, next } = findNeighbourInSection(full, installation.url);
    assert.equal(previous, undefined);
    assert.equal(next, quickstart);
  });

  it("keeps an unlisted page's neighbours among its framework's unlisted pages", () => {
    const first = findNeighbourInSection(full, glossary.url);
    assert.equal(first.previous, undefined);
    assert.equal(first.next, typescript);
    const last = findNeighbourInSection(full, typescript.url);
    assert.equal(last.previous, glossary);
    assert.equal(last.next, undefined);
  });

  it("does not cross from one framework's unlisted pages to another's", () => {
    assert.deepEqual(findNeighbourInSection(full, vueTesting.url), {
      previous: undefined,
      next: undefined,
    });
  });

  it("keeps an Integrations page's neighbours inside its tab", () => {
    const first = findNeighbourInSection(full, overview.url);
    assert.equal(first.previous, undefined);
    assert.equal(first.next, custom);
    const last = findNeighbourInSection(full, custom.url);
    assert.equal(last.previous, overview);
    assert.equal(last.next, undefined);
  });
});
