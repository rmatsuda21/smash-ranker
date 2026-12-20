/**
 * Renders the pages in `PRERENDERED_PAGES` to HTML, once per language, after
 * `vite build`:
 *
 *   dist/prerender/<locale>/<page>.html
 *
 * Each file is the built `index.html` with the page's content inside `#root`,
 * so a search engine reads the page and a visitor sees it before the app has
 * started. The edge middleware serves the file in place of the shell
 * (`middleware.ts`), and the app takes the HTML over when it starts
 * (`main.tsx`).
 *
 * The app is built a second time for this, as a module that runs without a
 * browser (`src/prerender.tsx`), into a folder that is not deployed.
 *
 * A failure here fails the build, so pages without their content are never
 * deployed: a page that throws, renders nothing, or comes out without its
 * heading.
 *
 * `--check` renders and judges every page the same way and writes nothing,
 * with no `vite build` needed first (`bun run check:prerender`, which the
 * pre-commit hook runs).
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "fs";
import path from "path";
import { build } from "vite";

import { LOCALES, withLocale } from "../src/utils/locale/localePath";
import {
  PRERENDERED_PAGES,
  prerenderedFile,
} from "../src/utils/prerender/pages";

// React's server renderer is loaded from node_modules when the pages are
// rendered, and picks its production build by this.
process.env.NODE_ENV = "production";

const ROOT = path.resolve(import.meta.dir, "..");
const DIST = path.join(ROOT, "dist");
const SERVER_BUILD = path.join(ROOT, "node_modules/.cache/prerender");
const EMPTY_ROOT = '<div id="root"></div>';
const CHECK_ONLY = process.argv.includes("--check");
// The smallest page is about 5,000 characters. Under this, something that
// holds the page (a gate, a boundary, a provider) rendered in its place.
const MIN_PAGE_LENGTH = 2000;

const judge = (content: string): string | null => {
  if (!content) return "rendered nothing";
  if (content.length < MIN_PAGE_LENGTH) {
    return `rendered only ${content.length} characters`;
  }
  if (!content.includes("<h1")) return "has no heading";
  return null;
};
const PRELOADS = /^(<link rel="preload"[^>]*\/>)+/;

// The app's stores look for saved state as they load and say so when there
// is no storage, which is every time here.
const warn = console.warn;
console.warn = (...args: unknown[]) => {
  if (args[0] === "localStorage unavailable") return;
  warn(...args);
};

const run = async () => {
  const shell = CHECK_ONLY
    ? EMPTY_ROOT
    : readFileSync(path.join(DIST, "index.html"), "utf8");
  if (!shell.includes(EMPTY_ROOT)) {
    throw new Error(`dist/index.html has no ${EMPTY_ROOT}`);
  }

  await build({
    root: ROOT,
    logLevel: "warn",
    build: {
      ssr: "src/prerender.tsx",
      outDir: SERVER_BUILD,
      emptyOutDir: true,
      copyPublicDir: false,
      sourcemap: false,
    },
  });

  const { render } = (await import(
    path.join(SERVER_BUILD, "prerender.js")
  )) as {
    render: (path: string) => Promise<string>;
  };

  // Everything is rendered before anything is written: either every page has
  // its HTML or none does.
  const files: { file: string; html: string }[] = [];
  for (const locale of LOCALES) {
    for (const page of PRERENDERED_PAGES) {
      const content = await render(withLocale(page, locale));
      const problem = judge(content);
      if (problem) throw new Error(`${page} (${locale}) ${problem}`);
      // React puts a preload for every image in front of the page's markup.
      // They are left out: the browser finds the same images in the markup
      // just as early, and `#root` has to hold the app's elements only, or
      // the app does not recognise the HTML as its own.
      const markup = content.replace(PRELOADS, "");
      files.push({
        file: path.join(DIST, prerenderedFile(page, locale)),
        html: shell.replace(EMPTY_ROOT, `<div id="root">${markup}</div>`),
      });
    }
  }

  if (CHECK_ONLY) {
    console.log(`prerender check passed (${files.length} pages)`);
    return;
  }

  rmSync(path.join(DIST, "prerender"), { recursive: true, force: true });
  for (const { file, html } of files) {
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, html);
  }
  console.log(
    `prerendered ${files.length} pages (${PRERENDERED_PAGES.join(", ")} × ${LOCALES.join(", ")})`,
  );
};

// Modules of the app can leave timers running, so the script ends itself.
try {
  await run();
  process.exit(0);
} catch (error) {
  if (!CHECK_ONLY) {
    rmSync(path.join(DIST, "prerender"), { recursive: true, force: true });
  }
  console.error("\nPRERENDER FAILED\n", error, "\n");
  process.exit(1);
}
