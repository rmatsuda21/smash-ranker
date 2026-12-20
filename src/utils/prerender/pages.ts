// The pages that are rendered to HTML when the site is built, so a search
// engine (and a visitor, before the app has started) gets the page's content
// and not an empty shell: the home page and the landing screens of the tools
// behind the login. Addresses without a language; each is rendered once per
// language. Pure and free of imports: the edge middleware reads it too.
export const PRERENDERED_PAGES = [
  "/",
  "/predict",
  "/results",
  "/thumbnail",
] as const;

// Where a page's HTML is kept in the build: "/prerender/ja/predict.html".
// The home page is "index".
export const prerenderedFile = (page: string, locale: string): string =>
  `/prerender/${locale}/${page === "/" ? "index" : page.slice(1)}.html`;

export const isPrerendered = (page: string): boolean =>
  (PRERENDERED_PAGES as readonly string[]).includes(page);
