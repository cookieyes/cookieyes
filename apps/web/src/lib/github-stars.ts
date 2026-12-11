// The repository's star count for the header pill. Fetched from the public GitHub API when the
// page is built and refreshed once a day. Any failure gives null, so the pill shows no number
// and the build never depends on GitHub being reachable.

/** The GitHub repository whose star count the header pill shows, as "owner/name". */
export const GITHUB_REPO = "cookieyes/cookieyes";
/** How long, in seconds, a fetched star count is reused before the page asks GitHub again. */
export const STARS_REVALIDATE_SECONDS = 24 * 60 * 60;

type FetchLike = (
  input: string,
  init?: {
    headers?: Record<string, string>;
    next?: { revalidate: number };
    signal?: AbortSignal;
  },
) => Promise<{ ok: boolean; status: number; json(): Promise<unknown> }>;

/**
 * The repository's current star count, or null when GitHub does not answer in time, answers
 * with an error, or returns something that is not a count. Never throws.
 */
export async function getStarCount(
  fetchImpl: FetchLike = fetch as unknown as FetchLike,
): Promise<number | null> {
  try {
    const res = await fetchImpl(`https://api.github.com/repos/${GITHUB_REPO}`, {
      headers: { Accept: "application/vnd.github+json" },
      next: { revalidate: STARS_REVALIDATE_SECONDS },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    const body = (await res.json()) as { stargazers_count?: unknown } | null;
    const count = body?.stargazers_count;
    return typeof count === "number" && Number.isInteger(count) && count >= 0 ? count : null;
  } catch {
    return null;
  }
}

/** 19 -> "19", 1234 -> "1.2k", 12500 -> "12.5k", 1000 -> "1k". */
export function formatStarCount(count: number): string {
  if (count < 1000) return String(count);
  const k = Math.floor(count / 100) / 10;
  return `${Number.isInteger(k) ? k : k.toFixed(1)}k`;
}
