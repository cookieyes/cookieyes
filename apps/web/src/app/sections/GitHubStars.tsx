// The GitHub pill in the header: the mark and the repository's star count. When the count
// cannot be fetched the pill is the mark alone and still links to the repository.
import { formatStarCount, getStarCount, GITHUB_REPO } from "@/lib/github-stars";

export async function GitHubStars() {
  const stars = await getStarCount();
  return (
    <a
      href={`https://github.com/${GITHUB_REPO}`}
      target="_blank"
      rel="noopener noreferrer"
      title="Star cookieyes on GitHub"
      data-nav-gh="1"
      aria-label={stars === null ? "GitHub repository" : `GitHub repository, ${stars} ${stars === 1 ? "star" : "stars"}`}
      className="cy-nav-gh scp1"
      style={{ textDecoration: "none" }}
    >
      <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
        <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z" />
      </svg>
      {stars !== null && (
        <span className="cy-nav-gh-count" data-nav-stars="1">
          <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
            <path d="M8 .9l2.1 4.4 4.8.6-3.5 3.3.9 4.8L8 11.7 3.7 14l.9-4.8L1.1 5.9l4.8-.6z" />
          </svg>
          {formatStarCount(stars)}
        </span>
      )}
    </a>
  );
}
