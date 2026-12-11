/**
 * Writes `text` to the clipboard, falling back to the classic
 * `document.execCommand("copy")` textarea trick when the async Clipboard API is
 * unavailable (e.g. non-secure contexts): matches the design fallback.
 *
 * Shared by PmSplit (the page-level "Copy as Markdown" split button) and
 * CodeTabsCopy (the per-tabbed-code-block "Copy" control): both need the exact same
 * fallback behaviour, so it lives here once rather than twice.
 */
export async function writeToClipboard(text: string): Promise<void> {
  // Rejects when neither route copied, so callers show "Copied" only on success.
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  try {
    if (!document.execCommand("copy")) throw new Error("Copy command was refused");
  } finally {
    textarea.remove();
  }
}
