// Vercel Routing Middleware — runs at the edge before the SPA HTML is served.
// Purpose: inject route-aware <title>, <meta description>, and Open Graph tags
// into index.html so social-share crawlers (which don't run JS) get useful
// previews. Real users get the same modified HTML; the SPA bootstraps as
// normal from the unchanged body.
//
// It also sends a visitor to their language's address (`/ja/...` or not)
// before any HTML goes out: by the language they picked (the `locale` cookie
// the app sets), or on a visit with no cookie, by their browser's language.
// A crawler sends neither, so it always gets the address's own language.
//
// Path resolution:
//   /index.html contains a dot, so it bypasses the catch-all rewrite in
//   vercel.json (`/((?!api/|@)[^.]+) -> /`) and is served as a static file.
//   The middleware matcher only includes the listed page routes, so the
//   inner fetch to /index.html doesn't recurse through this middleware.
//   The same goes for the pages rendered at build time
//   (/prerender/<locale>/<page>.html).

import {
  isLocale,
  LOCALE_COOKIE,
  localeRedirect,
  pathLocale,
  preferredLocale,
  stripLocale,
} from "./src/utils/locale/localePath.js";
import { isPrerendered, prerenderedFile } from "./src/utils/prerender/pages.js";
import { getRouteMeta, renderHeadTags } from "./src/utils/seo/routeMeta.js";

// Every page with tags of its own, at both of its addresses. The list has to
// be written out: Vercel reads it without running the file.
export const config = {
  // Vercel's "edge" runtime, the default for middleware, is deprecated.
  runtime: "nodejs",
  matcher: [
    "/",
    "/ranker",
    "/tier",
    "/predict",
    "/thumbnail",
    "/results",
    "/studio",
    "/me",
    "/recap",
    "/tos",
    "/tournament/:id",
    "/ja",
    "/ja/ranker",
    "/ja/tier",
    "/ja/predict",
    "/ja/thumbnail",
    "/ja/results",
    "/ja/studio",
    "/ja/me",
    "/ja/recap",
    "/ja/tos",
    "/ja/tournament/:id",
  ],
};

const SHELL_TIMEOUT_MS = 5000;

// The middleware never fails a page load; it logs what it gave up on so a
// broken share preview shows up in the function logs.
const warn = (stage: string, data: Record<string, unknown>) => {
  console.warn(JSON.stringify({ fn: "middleware", stage, ...data }));
};
const errorName = (err: unknown) =>
  err instanceof Error ? err.name : "unknown";

// The language the visitor picked in the app, from the cookie it set.
const savedLocale = (cookies: string | null) => {
  const value = cookies
    ?.split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${LOCALE_COOKIE}=`))
    ?.slice(LOCALE_COOKIE.length + 1);
  return isLocale(value) ? value : null;
};

const OG_BLOCK_REGEX = /<!-- og:start -->[\s\S]*?<!-- og:end -->/;
const HTML_LANG_REGEX = /<html lang="[^"]*"/;

export default async function middleware(request: Request): Promise<Response> {
  const url = new URL(request.url);

  const target = localeRedirect(
    url.pathname,
    savedLocale(request.headers.get("cookie")),
    preferredLocale(request.headers.get("accept-language")),
  );
  if (target) {
    // Temporary and never cached: it depends on who is asking.
    return new Response(null, {
      status: 307,
      headers: {
        location: target + url.search,
        "cache-control": "private, no-store",
        vary: "Cookie, Accept-Language",
      },
    });
  }

  // A page that was rendered to HTML at build time is served as that file:
  // the shell with the page's content already in it. Every other page, and
  // such a page whose file is missing, is the empty shell.
  const page = stripLocale(url.pathname);
  const prerendered = isPrerendered(page)
    ? prerenderedFile(page, pathLocale(url.pathname))
    : null;

  let html: string | null = null;
  try {
    if (prerendered) {
      const file = await fetch(`${url.origin}${prerendered}`, {
        signal: AbortSignal.timeout(SHELL_TIMEOUT_MS),
      });
      if (file.ok) html = await file.text();
      else warn("prerender_status", { status: file.status, file: prerendered });
    }
    if (html === null) {
      const shell = await fetch(`${url.origin}/index.html`, {
        signal: AbortSignal.timeout(SHELL_TIMEOUT_MS),
      });
      if (!shell.ok) {
        warn("shell_status", { status: shell.status });
        return fetch(request);
      }
      html = await shell.text();
    }
  } catch (err) {
    warn("shell_fetch", { error: errorName(err) });
    return fetch(request);
  }

  let result;
  try {
    result = await getRouteMeta(url);
  } catch (err) {
    warn("route_meta", { error: errorName(err) });
    return new Response(html, {
      status: 200,
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  }

  const headTags = renderHeadTags(result.meta);
  const replacement = `<!-- og:start -->\n    ${headTags}\n    <!-- og:end -->`;
  const modified = html
    .replace(OG_BLOCK_REGEX, replacement)
    // The shell is written in English; a Japanese address says so.
    .replace(HTML_LANG_REGEX, `<html lang="${result.meta.locale}"`);

  return new Response(modified, {
    status: 200,
    headers: {
      "content-type": "text/html; charset=utf-8",
      // Modest CDN caching keyed by full URL (path + search). Each unique
      // /predict?d=... gets its own cache entry, so tournament-specific tags
      // survive across requests. 1-hour staleness is fine for crawlers.
      // Generic tags standing in for a lookup that failed are not kept: the
      // next request should get the tournament's own.
      "cache-control": result.lookupFailed
        ? "no-store"
        : "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
