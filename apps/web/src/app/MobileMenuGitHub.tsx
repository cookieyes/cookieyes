// The mobile menu's GitHub row: the repository link with its star count, read when the page
// is built like the header pill. When the count cannot be fetched the row is the label alone.
import { formatStarCount, GITHUB_REPO, getStarCount } from "@/lib/github-stars";

export async function MobileMenuGitHub() {
  const stars = await getStarCount();
  return (
    <a
      href={`https://github.com/${GITHUB_REPO}`}
      target="_blank"
      rel="noopener"
      title="Star cookieyes on GitHub"
      className="cy-mm-link"
      aria-label={stars === null ? "GitHub repository" : `GitHub repository, ${stars} stars`}
    >
      {"GitHub"}
      {stars !== null && (
        <span className="cy-mm-stars">
          <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
            <path d="M8 .9l2.1 4.4 4.8.6-3.5 3.3.9 4.8L8 11.7 3.7 14l.9-4.8L1.1 5.9l4.8-.6z" />
          </svg>
          {formatStarCount(stars)}
        </span>
      )}
    </a>
  );
}
