import {
  FONT_SEARCH_TERMS,
  SUGGESTED_JAPANESE_FONTS,
  SUGGESTED_LATIN_FONTS,
} from "@/consts/fonts";
import type { Font } from "@/store/fontStore";

export type FontStyle =
  "sans-serif" | "serif" | "display" | "handwriting" | "monospace";

export type FontFilters = {
  style: FontStyle | null;
  japanese: boolean;
};

export const NO_FILTERS: FontFilters = { style: null, japanese: false };

const isStyle = (font: Font, style: FontStyle): boolean =>
  font.category === style ||
  (style === "serif" && font.category === "slab-serif");

const hasWeight = (from: number, to: number) => (font: Font) =>
  !font.isCustom && font.weights.some((w) => w >= from && w <= to);

const ofStyle = (style: FontStyle) => (font: Font) => isStyle(font, style);

const isJapanese = (font: Font) => font.japanese === true;

// Words of a search that say what a font is like, in both languages, so
// "japanese serif bold" works without touching the filters.
const TRAITS: Record<string, (font: Font) => boolean> = {
  sans: ofStyle("sans-serif"),
  "sans-serif": ofStyle("sans-serif"),
  ゴシック: ofStyle("sans-serif"),
  serif: ofStyle("serif"),
  明朝: ofStyle("serif"),
  display: ofStyle("display"),
  デザイン: ofStyle("display"),
  handwriting: ofStyle("handwriting"),
  handwritten: ofStyle("handwriting"),
  script: ofStyle("handwriting"),
  手書き: ofStyle("handwriting"),
  mono: ofStyle("monospace"),
  monospace: ofStyle("monospace"),
  等幅: ofStyle("monospace"),
  japanese: isJapanese,
  日本語: isJapanese,
  bold: hasWeight(700, 1000),
  太字: hasWeight(700, 1000),
  black: hasWeight(900, 1000),
  heavy: hasWeight(800, 1000),
  light: hasWeight(1, 300),
  thin: hasWeight(1, 200),
};

const normalize = (text: string) => text.normalize("NFKC").toLowerCase();
const squash = (text: string) => text.replace(/[\s-]+/g, "");

// How well a font answers the search: lower is better, null is not at all.
const rank = (font: Font, query: string, words: string[]): number | null => {
  const name = normalize(font.fontFamily);
  if (name.startsWith(query)) return 0;
  // "bebasneue", "noto-sans"
  if (squash(name).includes(squash(query))) {
    return ` ${name}`.includes(` ${query}`) ? 1 : 2;
  }

  const terms = FONT_SEARCH_TERMS[font.fontFamily] ?? "";
  let named = false;
  const matches = words.every((word) => {
    if (name.includes(word)) {
      named = true;
      return true;
    }
    return terms.includes(word) || TRAITS[word]?.(font) === true;
  });
  if (!matches) return null;
  return named ? 3 : 4;
};

const suggestedOrder = new Map(
  [...SUGGESTED_LATIN_FONTS, ...SUGGESTED_JAPANESE_FONTS].map((name, i) => [
    name,
    i,
  ]),
);

const passes = (font: Font, filters: FontFilters): boolean =>
  (!filters.japanese || isJapanese(font)) &&
  (!filters.style || isStyle(font, filters.style));

export const filterFonts = (fonts: Font[], filters: FontFilters): Font[] =>
  fonts.filter((font) => passes(font, filters));

/**
 * The fonts that answer a search, best first. Each word has to be in the
 * font's name or say something true of it (see `TRAITS`).
 */
export const searchFonts = (
  fonts: Font[],
  search: string,
  filters: FontFilters,
): Font[] => {
  const query = normalize(search).trim().replace(/\s+/g, " ");
  const words = query.split(" ");

  return filterFonts(fonts, filters)
    .flatMap((font) => {
      const score = rank(font, query, words);
      return score === null ? [] : [{ font, score }];
    })
    .sort(
      (a, b) =>
        a.score - b.score ||
        (suggestedOrder.get(a.font.fontFamily) ?? Infinity) -
          (suggestedOrder.get(b.font.fontFamily) ?? Infinity) ||
        0,
    )
    .map(({ font }) => font);
};

// Noto has a family for nearly every script there is. All but these are made
// for a script the graphics are not written in, with plain Latin beside it.
const GENERAL_NOTO =
  /^Noto (Sans|Serif|Mono|Sans Mono|Sans Display|Serif Display)$/;

const isForAnotherScript = (font: Font): boolean =>
  font.category === "other" ||
  (font.fontFamily.startsWith("Noto ") &&
    !font.japanese &&
    !GENERAL_NOTO.test(font.fontFamily));

/** Alphabetical, with the fonts hardly anyone is looking for at the end. */
export const sortForBrowsing = (fonts: Font[]): Font[] => [
  ...fonts.filter((font) => !isForAnotherScript(font)),
  ...fonts.filter(isForAnotherScript),
];

// Fonts of symbols, bars or blocks: their own name cannot be read in them.
const UNREADABLE =
  /Barcode|^DSEG|Emoji|Symbols|^YakuHan|^Redacted|^Flow |Blank|^Rosmaryn/;

export const isNameReadable = (font: Font): boolean =>
  !UNREADABLE.test(font.fontFamily);
