import { useEffect } from "react";
import { useLocation } from "wouter";
import { useLingui } from "@lingui/react";
import { msg } from "@lingui/core/macro";
import type { MessageDescriptor } from "@lingui/core";

import { RECAP_YEAR } from "@/consts/recap/recap";
import {
  useFeatureFlags,
  type FeatureFlagKey,
  type FeatureFlags,
} from "@/hooks/useFeatureFlags";

type PageName = { name: MessageDescriptor; flag?: FeatureFlagKey };

const recapYear = RECAP_YEAR;

// Each page's name in its title. A search engine reads the title the app
// sets, not only the one in the HTML, so a tool is named by what it makes
// ("Top 8 Graphic Maker", not the menu's "Ranker"). Keep these the same words
// as the titles the edge middleware writes (`src/utils/seo/routeMeta.ts`).
// The login return is the site's name alone; the home page adds the tagline.
const PAGE_NAMES: Record<string, PageName | null> = {
  "/": null,
  "/oauth/callback": null,
  "/ranker": { name: msg`Top 8 Graphic Maker` },
  "/tier": { name: msg`Tier List Maker` },
  "/predict": { name: msg`Tournament Predictions` },
  "/results": { name: msg`Tournament Recap` },
  "/recap": { name: msg`Recap ${recapYear}`, flag: "recap-enabled" },
  "/thumbnail": { name: msg`Thumbnail Maker` },
  "/studio": { name: msg`Template Studio`, flag: "studio-enabled" },
  "/me": { name: msg`Profile` },
  "/tos": { name: msg`Terms of Service` },
};

const TAGLINE = msg`Top 8 graphics and tournament tools for Smash Bros.`;
const NOT_FOUND = msg`Page not found`;

const pageName = (
  path: string,
  flags: FeatureFlags,
): MessageDescriptor | null => {
  if (path.startsWith("/tournament/")) return msg`Tournament`;
  if (!(path in PAGE_NAMES)) return NOT_FOUND;
  const page = PAGE_NAMES[path];
  if (!page) return null;
  // A tool that is switched off shows the not-found page.
  return page.flag && !flags[page.flag] ? NOT_FOUND : page.name;
};

// Keeps the page's title on the current page, in the current language. The
// edge middleware writes one into the HTML for crawlers, in the language of
// the address; this takes over once the app runs.
//
// It also keeps the not-found page out of search results: every address
// answers 200 with the app, so a missing page says so with a `noindex` tag
// (and without the canonical link the HTML came with, which names another
// page).
export const useDocumentTitle = () => {
  const [path] = useLocation();
  const flags = useFeatureFlags();
  const { _ } = useLingui();

  const site = _(msg`Smash Ranker`);
  const page = pageName(path, flags);
  const title = page
    ? `${_(page)} | ${site}`
    : path === "/"
      ? `${site} — ${_(TAGLINE)}`
      : site;
  const notFound = page === NOT_FOUND;

  useEffect(() => {
    document.title = title;
  }, [title]);

  useEffect(() => {
    if (!notFound) return;
    const robots = document.createElement("meta");
    robots.name = "robots";
    robots.content = "noindex";
    document.head.append(robots);
    const canonical = document.head.querySelector('link[rel="canonical"]');
    canonical?.remove();
    return () => {
      robots.remove();
      if (canonical) document.head.append(canonical);
    };
  }, [notFound]);
};
