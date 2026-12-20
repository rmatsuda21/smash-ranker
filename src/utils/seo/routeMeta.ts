import { stripLocale } from "../locale/localePath.js";
import { decodeInvite } from "../predict/inviteCode.js";

export type RouteMeta = {
  // The title shared in link previews.
  title: string;
  // The page's `<title>`, when it is shorter than the shared one. The app
  // sets the same words once it runs (`useDocumentTitle`), and a search
  // engine reads the page after that, so the two have to agree.
  tabTitle?: string;
  description: string;
  image: string;
  url: string;
  type: "website" | "article";
  // A page that should not be in search results: someone's own page, or a
  // tool that is not released.
  noindex?: boolean;
  // What the page is, for search engines' structured data: the site's home
  // page, or one of its tools.
  schema?: "site" | "tool";
};

// The address the site is served at: the bare domain redirects here, so
// canonical links and share tags name this one.
const SITE = "https://www.smash-ranker.app";
const DEFAULT_IMAGE = `${SITE}/og-image.jpg`;
// A tool's own share image (1200×630, like the default): its finished
// graphics beside a line about it. Made from `promo/og/tool.html`.
const toolImage = (tool: string) => `${SITE}/og/${tool}.jpg`;

const STATIC_ROUTES: Record<string, RouteMeta> = {
  "/": {
    title: "Smash Ranker — Tournament graphics for Super Smash Bros.",
    description:
      "Free online tools for Super Smash Bros. Ultimate, Melee and Rivals 2 tournaments: Top 8 graphics, tier lists, predictions, player recaps and video thumbnails, filled in from start.gg.",
    image: DEFAULT_IMAGE,
    url: `${SITE}/`,
    type: "website",
    schema: "site",
  },
  "/ranker": {
    title:
      "Top 8 Graphic Maker for Smash Ultimate, Melee & Rivals 2 | Smash Ranker",
    tabTitle: "Top 8 Graphic Maker | Smash Ranker",
    description:
      "Free Top 8 graphic generator for Smash Ultimate, Melee and Rivals 2 tournaments. Paste a start.gg, Challonge or Tonamel link, pick a template and download your results graphic in seconds. No signup.",
    image: toolImage("ranker"),
    url: `${SITE}/ranker`,
    type: "website",
    schema: "tool",
  },
  "/tier": {
    title:
      "Tier List Maker for Smash Ultimate, Melee & Rivals 2 | Smash Ranker",
    tabTitle: "Tier List Maker | Smash Ranker",
    description:
      "Drag and drop every Smash Ultimate, Melee or Rivals 2 character into your own tier list, style it and save it as an image. Free, no signup.",
    image: toolImage("tier"),
    url: `${SITE}/tier`,
    type: "website",
    schema: "tool",
  },
  "/predict": {
    title: "Smash Tournament Prediction Maker | Smash Ranker",
    tabTitle: "Tournament Predictions | Smash Ranker",
    description:
      "Predict the Top 8 of any Super Smash Bros. tournament on start.gg: rank the entrants, share the graphic and invite friends to make their own.",
    image: toolImage("predict"),
    url: `${SITE}/predict`,
    type: "website",
    schema: "tool",
  },
  "/thumbnail": {
    title: "Smash VS Thumbnail Maker for Tournament Videos | Smash Ranker",
    tabTitle: "Thumbnail Maker | Smash Ranker",
    description:
      "Make player vs player video thumbnails for Super Smash Bros. sets. Load a start.gg event to fill in names, characters and rounds, then save every set at once.",
    image: toolImage("thumbnail"),
    url: `${SITE}/thumbnail`,
    type: "website",
    schema: "tool",
  },
  // Not released (behind a flag), so kept out of search results until it is.
  "/studio": {
    title: "Template Studio | Smash Ranker",
    description:
      "Design your own Top 8 graphic template: the player card, the layout and the backdrop.",
    image: DEFAULT_IMAGE,
    url: `${SITE}/studio`,
    type: "website",
    noindex: true,
  },
  "/results": {
    title: "Smash Tournament Recap Graphic Maker | Smash Ranker",
    tabTitle: "Tournament Recap | Smash Ranker",
    description:
      "Turn a player's Super Smash Bros. tournament run into a shareable graphic: placement, record, seed and every set with characters and scores, from a start.gg link.",
    image: toolImage("results"),
    url: `${SITE}/results`,
    type: "website",
    schema: "tool",
  },
  // The visitor's own pages: nothing for a search engine to show.
  "/me": {
    title: "Profile | Smash Ranker",
    description:
      "Your Super Smash Bros. tournament history and stats from start.gg.",
    image: DEFAULT_IMAGE,
    url: `${SITE}/me`,
    type: "website",
    noindex: true,
  },
  "/recap": {
    title: "Yearly Recap | Smash Ranker",
    description: "Your year of Super Smash Bros. tournaments, as a story.",
    image: DEFAULT_IMAGE,
    url: `${SITE}/recap`,
    type: "website",
    noindex: true,
  },
  "/tos": {
    title: "Terms of Service | Smash Ranker",
    description: "Smash Ranker's terms of use and how it handles data.",
    image: DEFAULT_IMAGE,
    url: `${SITE}/tos`,
    type: "website",
  },
};

// A tournament's page: its own address as the canonical one (not the home
// page's), with the id only, since the event and tab are views of it.
const TOURNAMENT_PATH = /^\/tournament\/[A-Za-z0-9_-]+$/;
const tournamentMeta = (pathname: string): RouteMeta => ({
  title: "Tournament results | Smash Ranker",
  tabTitle: "Tournament | Smash Ranker",
  description:
    "Results, top 8, bracket and upsets for this tournament, with graphics made from them in a click.",
  image: DEFAULT_IMAGE,
  url: `${SITE}${pathname}`,
  type: "website",
});

const escapeAttr = (value: string): string =>
  value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

// schema.org data for search engines. A data block, not a script that runs.
const renderSchema = (meta: RouteMeta): string | null => {
  if (!meta.schema) return null;
  const app = {
    "@type": "WebApplication",
    name:
      meta.schema === "site"
        ? "Smash Ranker"
        : (meta.tabTitle ?? meta.title).split(" | ")[0],
    url: meta.url,
    description: meta.description,
    image: meta.image,
    applicationCategory: "DesignApplication",
    operatingSystem: "Any",
    browserRequirements: "Requires JavaScript",
    inLanguage: ["en", "ja"],
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  };
  const graph =
    meta.schema === "site"
      ? [
          {
            "@type": "WebSite",
            name: "Smash Ranker",
            alternateName: "smash-ranker.app",
            url: `${SITE}/`,
          },
          app,
        ]
      : [
          {
            ...app,
            isPartOf: {
              "@type": "WebSite",
              name: "Smash Ranker",
              url: `${SITE}/`,
            },
          },
        ];
  const json = JSON.stringify({
    "@context": "https://schema.org",
    "@graph": graph,
  }).replace(/</g, "\\u003c");
  return `<script type="application/ld+json">${json}</script>`;
};

export const renderHeadTags = (meta: RouteMeta): string => {
  const t = escapeAttr(meta.title);
  const tab = escapeAttr(meta.tabTitle ?? meta.title);
  const d = escapeAttr(meta.description);
  const u = escapeAttr(meta.url);
  const i = escapeAttr(meta.image);

  return [
    `<title>${tab}</title>`,
    `<meta name="description" content="${d}" />`,
    // A page kept out of search results names no canonical address: the two
    // together contradict each other.
    meta.noindex
      ? `<meta name="robots" content="noindex" />`
      : `<link rel="canonical" href="${u}" />`,
    `<meta property="og:type" content="${meta.type}" />`,
    `<meta property="og:site_name" content="Smash Ranker" />`,
    `<meta property="og:title" content="${t}" />`,
    `<meta property="og:description" content="${d}" />`,
    `<meta property="og:url" content="${u}" />`,
    `<meta property="og:image" content="${i}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${t}" />`,
    `<meta name="twitter:description" content="${d}" />`,
    `<meta name="twitter:image" content="${i}" />`,
    renderSchema(meta),
  ]
    .filter((tag): tag is string => tag !== null)
    .join("\n    ");
};

// `null`: the invite names no tournament we could find (the generic tags are
// the right answer). `"failed"`: the lookup itself broke or timed out, so the
// generic tags are a stand-in that must not be cached.
type TournamentLookup = { name: string } | null | "failed";

// The edge middleware waits on this before any HTML goes out.
const LOOKUP_TIMEOUT_MS = 5000;

const fetchTournamentName = async (
  origin: string,
  inviteCode: string,
): Promise<TournamentLookup> => {
  try {
    const res = await fetch(
      `${origin}/api/tournament-meta?d=${encodeURIComponent(inviteCode)}`,
      {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(LOOKUP_TIMEOUT_MS),
      },
    );
    if (res.status === 404) return null;
    if (!res.ok) {
      console.warn(
        JSON.stringify({
          fn: "route-meta",
          lookup: "failed",
          status: res.status,
        }),
      );
      return "failed";
    }
    const json = (await res.json()) as { name?: string };
    if (!json.name) return null;
    return { name: json.name };
  } catch (err) {
    console.warn(
      JSON.stringify({
        fn: "route-meta",
        lookup: "failed",
        error: err instanceof Error ? err.name : "unknown",
      }),
    );
    return "failed";
  }
};

export type RouteMetaResult = {
  meta: RouteMeta;
  // The page's own tags could not be worked out and these are the generic
  // ones in their place.
  lookupFailed: boolean;
};

export const getRouteMeta = async (url: URL): Promise<RouteMetaResult> => {
  // A Japanese address (`/ja/ranker`) gets its English page's tags for now,
  // canonical link included, so the two are not indexed as duplicates.
  const pathname = stripLocale(url.pathname);
  let lookupFailed = false;

  if (pathname === "/predict") {
    const inviteCode = url.searchParams.get("d");
    if (inviteCode) {
      const invite = decodeInvite(inviteCode);
      if (invite) {
        const tournament = await fetchTournamentName(url.origin, inviteCode);
        if (tournament === "failed") {
          lookupFailed = true;
        } else if (tournament) {
          return {
            meta: {
              title: `Predict ${tournament.name} | Smash Ranker`,
              description: `Make your Top 8 prediction for ${tournament.name} and share it.`,
              image: `${SITE}/api/og-image?d=${encodeURIComponent(inviteCode)}`,
              url: `${SITE}/predict?d=${encodeURIComponent(inviteCode)}`,
              type: "article",
            },
            lookupFailed: false,
          };
        }
      }
    }
  }

  return {
    meta:
      STATIC_ROUTES[pathname] ??
      (TOURNAMENT_PATH.test(pathname)
        ? tournamentMeta(pathname)
        : STATIC_ROUTES["/"]),
    lookupFailed,
  };
};
