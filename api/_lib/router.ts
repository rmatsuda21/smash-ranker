import type { VercelRequest } from "@vercel/node";

import type { Handler } from "./withLogging.js";

// Vercel stores every function's bundle with every deployment, so the
// endpoints are packaged as two functions (`api/image.ts`, `api/core.ts`)
// that each serve several routes, not as one function per route. The public
// addresses are unchanged: vercel.json rewrites `/api/<route>` to the function
// that has it.

type Loader = () => Promise<{ default: Handler }>;

const has = (routes: Record<string, Loader>, name: string) =>
  Object.prototype.hasOwnProperty.call(routes, name);

const WELL_KNOWN_FLAGS = "/.well-known/vercel/flags";

// The route a request is for. A rewritten request keeps the address the
// browser asked for in `req.url`; the rewrite also names the route as `fn`,
// which is used when the path does not say.
const routeOf = (req: VercelRequest, routes: Record<string, Loader>) => {
  const path = (req.url ?? "").split("?")[0];
  const fromPath =
    path === WELL_KNOWN_FLAGS
      ? "vercel-flags"
      : path.startsWith("/api/")
        ? path.slice("/api/".length).replace(/\/+$/, "").replace("/", "-")
        : "";
  if (has(routes, fromPath)) return fromPath;

  const fn = req.query?.fn;
  const named = Array.isArray(fn) ? fn : [fn];
  return named.find(
    (name): name is string => typeof name === "string" && has(routes, name),
  );
};

// Each route's handler is loaded on its first request, so a route does not
// pay for another's dependencies when an instance starts. A loader has to be
// a literal `import("…")` in the entry file: that is what Vercel's file
// tracer follows.
export const createRouter = (routes: Record<string, Loader>): Handler => {
  return async (req, res) => {
    const route = routeOf(req, routes);
    if (!route) {
      res.setHeader("Cache-Control", "no-store");
      return res.status(404).json({ error: "Not found" });
    }
    const { default: handler } = await routes[route]();
    return handler(req, res);
  };
};
