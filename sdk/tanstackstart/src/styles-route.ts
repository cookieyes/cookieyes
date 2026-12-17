import { STYLES_CSS, STYLES_CSS_VERSION } from "./styles.js";

/**
 * Serves the SDK's full stylesheet, so an app using `<CookieYesStyles />` need not copy the file
 * into `public/` or add a build step. Call it from a Start server route at the path
 * `<CookieYesStyles href>` points at:
 *
 * ```ts
 * // src/routes/cookieyes/styles[.]css.ts
 * import { createFileRoute } from "@tanstack/react-router";
 * import { GET } from "@cookieyes/tanstackstart/styles-route";
 *
 * export const Route = createFileRoute("/cookieyes/styles.css")({
 *   server: { handlers: { GET: ({ request }) => GET(request) } },
 * });
 * ```
 *
 * A request whose `?v=` equals the current content hash, as `<CookieYesStyles />` sends it, is
 * cached as immutable for a year: a new stylesheet is a new URL. Any other request (no `?v=`, or
 * an old one) gets a short `max-age`, so a cache cannot pin an old sheet at that URL. The `ETag`
 * is the same hash. The handler negotiates `Accept-Encoding` itself with `CompressionStream`, since a
 * self-hosted Node server may not compress a handler's `Response`; behind a CDN this is redundant
 * and harmless. The CSS is a build-time constant, byte-identical to
 * `@cookieyes/react/styles.css`, so it works under every runtime and `node_modules` layout.
 */
export async function GET(request?: Request): Promise<Response> {
  const headers: Record<string, string> = {
    "Content-Type": "text/css; charset=utf-8",
    "Cache-Control": isCurrentVersion(request)
      ? "public, max-age=31536000, immutable"
      : "public, max-age=300",
    ETag: `"${STYLES_CSS_VERSION}"`,
    Vary: "Accept-Encoding",
  };

  const encoding = pickEncoding(request?.headers.get("accept-encoding"));
  if (encoding === null || typeof CompressionStream === "undefined") {
    return new Response(STYLES_CSS, { status: 200, headers });
  }

  const body = new Blob([STYLES_CSS]).stream().pipeThrough(new CompressionStream(encoding));
  headers["Content-Encoding"] = encoding;
  return new Response(body, { status: 200, headers });
}

/** Whether the request URL's `?v=` is the current stylesheet's content hash. */
function isCurrentVersion(request: Request | undefined): boolean {
  if (!request) return false;
  try {
    return new URL(request.url).searchParams.get("v") === STYLES_CSS_VERSION;
  } catch {
    return false;
  }
}

/**
 * The strongest encoding the client accepts that `CompressionStream` supports.
 * Brotli is not in the `CompressionStream` spec, so `gzip` is the ceiling;
 * `deflate` for the rare client that offers only that. `null` means identity.
 */
function pickEncoding(acceptEncoding: string | null | undefined): "gzip" | "deflate" | null {
  if (!acceptEncoding) return null;
  const offered = acceptEncoding
    .split(",")
    .map((e) => e.trim().split(";")[0]?.toLowerCase())
    .filter((e): e is string => Boolean(e));
  if (offered.includes("gzip")) return "gzip";
  if (offered.includes("deflate")) return "deflate";
  return null;
}
