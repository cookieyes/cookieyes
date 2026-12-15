"use client";

import { useId } from "react";

/**
 * The sidebar's version control. Versioned docs do not exist, so it lists the one
 * version of the package the current docs describe, passed in by the layout.
 *
 * The sidebar banner can be mounted twice at once (the desktop rail and the mobile
 * drawer), so the id pairing the label with the select is generated per instance
 * rather than fixed.
 */
export function VersionSelect({ version }: { version: string }) {
  const selectId = useId();
  return (
    <div className="cy-doc-vsel">
      <label className="cy-doc-vsel-label" htmlFor={selectId}>
        Version
      </label>
      <select id={selectId} className="cy-doc-vsel-select" defaultValue={version}>
        <option value={version}>{`v${version}`}</option>
      </select>
    </div>
  );
}
