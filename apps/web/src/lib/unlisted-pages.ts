import type { Folder, Item, Node, Root } from "fumadocs-core/page-tree";
import { findNeighbour } from "fumadocs-core/page-tree";

/**
 * Keeps a framework's sidebar on screen while the reader is on one of its unlisted pages.
 *
 * Some pages (Testing, Glossary, TypeScript types, Architecture overview) are published
 * under each framework but left out of its meta.json, so the sidebar does not list them.
 * Fumadocs puts such pages in `tree.fallback`, under plain folders that are not marked as
 * roots. The sidebar shows the nearest root folder above the current page, and with none
 * above an unlisted page it fell back to the whole tree: the list of frameworks, with the
 * framework's own tree gone.
 *
 * This wraps each unlisted page in a root folder that carries its framework's sidebar
 * (the listed root's children) and has the page as its index. The page is then found under
 * a root whose children are the framework's tree, so the sidebar and the mobile drawer
 * show that tree, while the page itself is still not listed in it. Root folders already in
 * the fallback (the Integrations tab) are left as they are.
 */
export function withUnlistedPagesInTheirRoot(tree: Root): Root {
  if (!tree.fallback) return tree;

  const roots = new Map<string, Folder>();
  for (const node of tree.children) {
    if (node.type !== "folder" || !node.root) continue;
    const framework = sectionOf(firstUrl(node));
    if (framework) roots.set(framework, node);
  }
  if (roots.size === 0) return tree;

  function wrap(node: Node): Node {
    if (node.type === "folder") {
      // A root already in the fallback keeps its own sidebar. A folder's index stays a page:
      // only a folder's children can be swapped for a folder.
      if (node.root) return node;
      return { ...node, children: node.children.map(wrap) };
    }
    if (node.type !== "page") return node;
    const root = roots.get(sectionOf(node.url) ?? "");
    if (!root) return node;
    return {
      $id: `unlisted:${node.$id ?? node.url}`,
      type: "folder",
      name: root.name,
      root: true,
      index: node,
      children: root.children,
    };
  }

  return { ...tree, fallback: { ...tree.fallback, children: tree.fallback.children.map(wrap) } };
}

/**
 * The previous and next pages of a page, without leaving the part of the docs it is in.
 *
 * For a listed page this is Fumadocs' own findNeighbour, which walks the page's root
 * folder. Fumadocs does not split the fallback the same way: it walks every unlisted page
 * of every framework and every Integrations tab as one list, so an unlisted page's
 * previous/next could be another framework's page or the Integrations tab. Here a page
 * from the fallback only has neighbours in its own scope: the root folder it sits in (an
 * Integrations tab, its index first), or else the other unlisted pages of its framework.
 */
export function findNeighbourInSection(tree: Root, url: string): { previous?: Item; next?: Item } {
  const listed = findNeighbour({ ...tree, fallback: undefined }, url);
  if (listed.previous || listed.next || !tree.fallback) return listed;

  const lists = new Map<unknown, Item[]>();
  const add = (key: unknown, item: Item) => {
    const list = lists.get(key);
    if (list) list.push(item);
    else lists.set(key, [item]);
  };
  function walk(nodes: Node[], scope: Folder | undefined) {
    for (const node of nodes) {
      if (node.type === "folder") {
        const inner = node.root ? node : scope;
        if (node.index) add(inner ?? sectionOf(node.index.url), node.index);
        walk(node.children, inner);
      } else if (node.type === "page") {
        add(scope ?? sectionOf(node.url), node);
      }
    }
  }
  walk(tree.fallback.children, undefined);

  for (const list of lists.values()) {
    const index = list.findIndex((item) => item.url === url);
    if (index !== -1) return { previous: list[index - 1], next: list[index + 1] };
  }
  return {};
}

/** `/docs/nextjs/testing` -> `nextjs`. */
function sectionOf(url: string | undefined): string | undefined {
  if (!url) return undefined;
  const [first, second] = url.split("/").filter(Boolean);
  return first === "docs" ? second : undefined;
}

/** The URL of the first page in a folder, its index included. */
function firstUrl(folder: Folder): string | undefined {
  if (folder.index) return folder.index.url;
  for (const child of folder.children) {
    if (child.type === "page") return child.url;
    if (child.type === "folder") {
      const url = firstUrl(child);
      if (url) return url;
    }
  }
  return undefined;
}
