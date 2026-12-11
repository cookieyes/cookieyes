/** The status chips the sidebar and a page title can carry. */
export type DocStatus = "new" | "beta";

/** Narrows a frontmatter `status` value to a known chip, so a typo shows no badge. */
export function docStatus(value: unknown): DocStatus | undefined {
  return value === "new" || value === "beta" ? value : undefined;
}

const LABEL: Record<DocStatus, string> = { new: "NEW", beta: "BETA" };

/** The NEW / BETA chip beside a sidebar label or a page title. */
export function SidebarBadge({ status }: { status: unknown }) {
  const known = docStatus(status);
  if (!known) return null;
  return (
    <span className="cy-doc-sb-badge" data-status={known}>
      {LABEL[known]}
    </span>
  );
}
