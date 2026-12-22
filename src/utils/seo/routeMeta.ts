import {
  DEFAULT_LOCALE,
  LOCALES,
  pathLocale,
  stripLocale,
  withLocale,
  type Locale,
} from "../locale/localePath.js";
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
  // The page's own address, in its own language: the canonical one.
  url: string;
  // The language the tags are written in.
  locale: Locale;
  // The same page in every language (`hreflang`), for a page that is meant
  // for search results. Each language's address names itself as canonical
  // and lists all of them, itself included.
  alternates?: { hreflang: string; href: string }[];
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

// What a page says about itself, in one language.
type PageText = {
  title: string;
  tabTitle?: string;
  description: string;
};

// A page in every language. The English text is the page's own fields and
// the Japanese is `ja`; the Japanese `tabTitle` (or `title`) has to be the
// words the app sets in Japanese (`useDocumentTitle` and its translations).
type Page = PageText & {
  ja: PageText;
  image: string;
  type: RouteMeta["type"];
  noindex?: boolean;
  schema?: RouteMeta["schema"];
};

const STATIC_ROUTES: Record<string, Page> = {
  "/": {
    title: "Smash Ranker — Top 8 graphics and tournament tools for Smash Bros.",
    description:
      "Free online tools for Super Smash Bros. Ultimate, Melee and Rivals 2 tournaments: Top 8 graphics, tier lists, predictions, player recaps and video thumbnails, filled in from start.gg.",
    ja: {
      title: "スマッシュランカー — スマブラ大会のTOP8画像・大会ツール",
      description:
        "スマブラSP・スマブラDX・Rivals 2の大会向け無料ツール。TOP8リザルト画像、キャラランク、順位予想、大会振り返り、動画サムネをstart.ggのデータから作成できます。",
    },
    image: DEFAULT_IMAGE,
    type: "website",
    schema: "site",
  },
  "/ranker": {
    title:
      "Smash Bros. Top 8 Graphic Maker for Ultimate, Melee & Rivals 2 | Smash Ranker",
    tabTitle: "Top 8 Graphic Maker | Smash Ranker",
    description:
      "Free Top 8 graphic generator for Smash Ultimate, Melee and Rivals 2 tournaments. Paste a start.gg, Challonge or Tonamel link, pick a template and download your results graphic in seconds. No signup.",
    ja: {
      title:
        "スマブラSP・DX・Rivals 2のTOP8リザルト画像作成 | スマッシュランカー",
      tabTitle: "TOP8リザルト画像作成 | スマッシュランカー",
      description:
        "スマブラSP・スマブラDX・Rivals 2の大会のTOP8リザルト画像を無料で作成。start.gg、Challonge、TonamelのURLを貼ってテンプレートを選ぶだけで、数秒で画像を保存できます。登録不要。",
    },
    image: toolImage("ranker"),
    type: "website",
    schema: "tool",
  },
  "/tier": {
    title:
      "Tier List Maker for Smash Ultimate, Melee & Rivals 2 | Smash Ranker",
    tabTitle: "Tier List Maker | Smash Ranker",
    description:
      "Drag and drop every Smash Ultimate, Melee or Rivals 2 character into your own tier list, style it and save it as an image. Free, no signup.",
    ja: {
      title: "スマブラSP・DX・Rivals 2のキャラランク作成 | スマッシュランカー",
      tabTitle: "キャラランク作成 | スマッシュランカー",
      description:
        "スマブラSP・スマブラDX・Rivals 2の全キャラをドラッグ＆ドロップで並べて、自分だけのキャラランク（ティアリスト）を作成。デザインを整えて画像で保存できます。無料・登録不要。",
    },
    image: toolImage("tier"),
    type: "website",
    schema: "tool",
  },
  "/predict": {
    title: "Smash Tournament Prediction Maker | Smash Ranker",
    tabTitle: "Tournament Predictions | Smash Ranker",
    description:
      "Predict the Top 8 of any Super Smash Bros. tournament on start.gg: rank the entrants, share the graphic and invite friends to make their own.",
    ja: {
      title: "スマブラ大会の順位予想メーカー | スマッシュランカー",
      tabTitle: "大会順位予想 | スマッシュランカー",
      description:
        "start.ggのスマブラ大会のTOP8を予想。参加者を順位に並べて画像でシェアし、友達を予想に招待できます。",
    },
    image: toolImage("predict"),
    type: "website",
    schema: "tool",
  },
  "/thumbnail": {
    title: "Smash VS Thumbnail Maker for Tournament Videos | Smash Ranker",
    tabTitle: "Thumbnail Maker | Smash Ranker",
    description:
      "Make player vs player video thumbnails for Super Smash Bros. sets. Load a start.gg event to fill in names, characters and rounds, then save every set at once.",
    ja: {
      title: "スマブラ対戦動画のサムネ作成 | スマッシュランカー",
      tabTitle: "サムネ作成 | スマッシュランカー",
      description:
        "スマブラの対戦動画用のサムネイルを作成。start.ggの大会を読み込むと、プレイヤー名・キャラ・ラウンドが自動で入り、全試合分をまとめて保存できます。",
    },
    image: toolImage("thumbnail"),
    type: "website",
    schema: "tool",
  },
  // Not released (behind a flag), so kept out of search results until it is.
  "/studio": {
    title: "Template Studio | Smash Ranker",
    description:
      "Design your own Top 8 graphic template: the player card, the layout and the backdrop.",
    ja: {
      title: "テンプレートスタジオ | スマッシュランカー",
      description:
        "TOP8画像のテンプレートを自作できます：プレイヤーカード、レイアウト、背景。",
    },
    image: DEFAULT_IMAGE,
    type: "website",
    noindex: true,
  },
  "/results": {
    title: "Smash Tournament Recap Graphic Maker | Smash Ranker",
    tabTitle: "Tournament Recap | Smash Ranker",
    description:
      "Turn a player's Super Smash Bros. tournament run into a shareable graphic: placement, record, seed and every set with characters and scores, from a start.gg link.",
    ja: {
      title: "スマブラ大会の振り返り画像作成 | スマッシュランカー",
      tabTitle: "大会振り返り | スマッシュランカー",
      description:
        "プレイヤーの大会での戦績をシェアできる画像に。順位、勝敗、シード、全試合のキャラとスコアを、start.ggのURLから作成します。",
    },
    image: toolImage("results"),
    type: "website",
    schema: "tool",
  },
  // The visitor's own pages: nothing for a search engine to show.
  "/me": {
    title: "Profile | Smash Ranker",
    description:
      "Your Super Smash Bros. tournament history and stats from start.gg.",
    ja: {
      title: "マイページ | スマッシュランカー",
      description: "start.ggの大会履歴と戦績をまとめて確認できます。",
    },
    image: DEFAULT_IMAGE,
    type: "website",
    noindex: true,
  },
  "/recap": {
    title: "Yearly Recap | Smash Ranker",
    description: "Your year of Super Smash Bros. tournaments, as a story.",
    ja: {
      title: "1年の振り返り | スマッシュランカー",
      description: "スマブラ大会の1年をストーリーで振り返ります。",
    },
    image: DEFAULT_IMAGE,
    type: "website",
    noindex: true,
  },
  "/tos": {
    title: "Terms of Service | Smash Ranker",
    description: "Smash Ranker's terms of use and how it handles data.",
    ja: {
      title: "利用規約 | スマッシュランカー",
      description: "スマッシュランカーの利用規約とデータの取り扱いについて。",
    },
    image: DEFAULT_IMAGE,
    type: "website",
  },
};

// A tournament's page: its own address as the canonical one (not the home
// page's), with the id only, since the event and tab are views of it.
const TOURNAMENT_PATH = /^\/tournament\/[A-Za-z0-9_-]+$/;
const TOURNAMENT_PAGE: Page = {
  title: "Tournament results | Smash Ranker",
  tabTitle: "Tournament | Smash Ranker",
  description:
    "Results, top 8, bracket and upsets for this tournament, with graphics made from them in a click.",
  ja: {
    title: "大会結果 | スマッシュランカー",
    tabTitle: "大会情報 | スマッシュランカー",
    description:
      "この大会の結果、TOP8、トーナメント表、番狂わせ。ワンクリックで画像も作成できます。",
  },
  image: DEFAULT_IMAGE,
  type: "website",
};

// A page's address in a language: `/ranker` or `/ja/ranker` (the home page
// is `/` and `/ja`). `path` has no language, and may carry a query.
const address = (path: string, locale: Locale) =>
  `${SITE}${withLocale(path, locale)}`;

// A page's tags in one language. `path` is the page without its language.
const toMeta = (page: Page, path: string, locale: Locale): RouteMeta => {
  const text = locale === "ja" ? page.ja : page;
  return {
    title: text.title,
    tabTitle: text.tabTitle,
    description: text.description,
    image: page.image,
    url: address(path, locale),
    locale,
    alternates: page.noindex
      ? undefined
      : [
          ...LOCALES.map((hreflang) => ({
            hreflang,
            href: address(path, hreflang),
          })),
          // For a searcher in neither language.
          { hreflang: "x-default", href: address(path, DEFAULT_LOCALE) },
        ],
    type: page.type,
    noindex: page.noindex,
    schema: page.schema,
  };
};

const escapeAttr = (value: string): string =>
  value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

const SITE_NAME: Record<Locale, string> = {
  en: "Smash Ranker",
  ja: "スマッシュランカー",
};
// Open Graph's names for the languages.
const OG_LOCALE: Record<Locale, string> = { en: "en_US", ja: "ja_JP" };

// schema.org data for search engines. A data block, not a script that runs.
const renderSchema = (meta: RouteMeta): string | null => {
  if (!meta.schema) return null;
  const app = {
    "@type": "WebApplication",
    name:
      meta.schema === "site"
        ? SITE_NAME[meta.locale]
        : (meta.tabTitle ?? meta.title).split(" | ")[0],
    url: meta.url,
    description: meta.description,
    image: meta.image,
    applicationCategory: "DesignApplication",
    operatingSystem: "Any",
    browserRequirements: "Requires JavaScript",
    inLanguage: meta.locale,
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  };
  const graph =
    meta.schema === "site"
      ? [
          {
            "@type": "WebSite",
            name: SITE_NAME[meta.locale],
            alternateName: "smash-ranker.app",
            url: address("/", meta.locale),
            inLanguage: meta.locale,
          },
          app,
        ]
      : [
          {
            ...app,
            isPartOf: {
              "@type": "WebSite",
              name: SITE_NAME[meta.locale],
              url: address("/", meta.locale),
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
    ...(meta.noindex ? [] : (meta.alternates ?? [])).map(
      ({ hreflang, href }) =>
        `<link rel="alternate" hreflang="${hreflang}" href="${escapeAttr(href)}" />`,
    ),
    `<meta property="og:type" content="${meta.type}" />`,
    `<meta property="og:site_name" content="${SITE_NAME[meta.locale]}" />`,
    `<meta property="og:locale" content="${OG_LOCALE[meta.locale]}" />`,
    ...LOCALES.filter((locale) => locale !== meta.locale).map(
      (locale) =>
        `<meta property="og:locale:alternate" content="${OG_LOCALE[locale]}" />`,
    ),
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
  // The address says the language: `/ja/ranker` gets the ranker's Japanese
  // tags, with itself as the canonical address.
  const locale = pathLocale(url.pathname);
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
          const { name } = tournament;
          const code = encodeURIComponent(inviteCode);
          return {
            meta: toMeta(
              {
                title: `Predict ${name} | Smash Ranker`,
                description: `Make your Top 8 prediction for ${name} and share it.`,
                ja: {
                  title: `${name}の順位予想 | スマッシュランカー`,
                  description: `${name}のTOP8を予想してシェアしよう。`,
                },
                image: `${SITE}/api/og-image?d=${code}`,
                type: "article",
              },
              `/predict?d=${code}`,
              locale,
            ),
            lookupFailed: false,
          };
        }
      }
    }
  }

  const page = STATIC_ROUTES[pathname];
  if (page) return { meta: toMeta(page, pathname, locale), lookupFailed };
  if (TOURNAMENT_PATH.test(pathname)) {
    return { meta: toMeta(TOURNAMENT_PAGE, pathname, locale), lookupFailed };
  }
  return { meta: toMeta(STATIC_ROUTES["/"], "/", locale), lookupFailed };
};
