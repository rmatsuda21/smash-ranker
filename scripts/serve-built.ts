/**
 * Serves `dist/` the way Vercel serves the site, for looking at a build
 * locally (`bun run build`, then `bun scripts/serve-built.ts`, or the
 * `built` configuration in `.claude/launch.json`):
 *
 *   - an address with a dot is a file of the build;
 *   - a page goes through the edge middleware (`middleware.ts`), so it gets
 *     its language redirect, its search tags and, where there is one, its
 *     HTML rendered at build time;
 *   - anything else is the app's shell.
 *
 * `vite preview` runs no middleware, so it cannot show any of that. There
 * are no API functions here: requests to `/api/` answer 404.
 */
import path from "path";

import middleware, { config } from "../middleware";

const DIST = path.resolve(import.meta.dir, "../dist");
const PORT = Number(process.env.PORT) || 4173;

// The middleware's own matcher: "/tournament/:id" is one segment.
const PAGES = config.matcher.map(
  (pattern) => new RegExp(`^${pattern.replace(/:[a-z]+/g, "[^/]+")}/?$`),
);

Bun.serve({
  port: PORT,
  async fetch(request) {
    const { pathname } = new URL(request.url);
    if (pathname.startsWith("/api/")) {
      return new Response("no API functions here", { status: 404 });
    }
    if (pathname.includes(".")) {
      const file = Bun.file(path.join(DIST, pathname));
      return (await file.exists())
        ? new Response(file)
        : new Response("not found", { status: 404 });
    }
    if (PAGES.some((page) => page.test(pathname))) return middleware(request);
    return new Response(Bun.file(path.join(DIST, "index.html")));
  },
});

console.log(`dist/ served at http://localhost:${PORT}`);
