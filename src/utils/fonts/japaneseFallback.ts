import type { Font } from "@/store/fontStore";

// Kana, kanji, and Japanese punctuation and full-width forms.
const JAPANESE =
  /[\u3000-\u30ff\u31f0-\u31ff\u3400-\u9fff\uf900-\ufaff\uff00-\uffef]/;

export const hasJapanese = (text: string): boolean => JAPANESE.test(text);

/**
 * The font that draws Japanese text for one that has none, picked to look at
 * home beside it. Each is in the catalog itself and ships several weights,
 * except the one for display fonts, which is medium bold like most of them.
 */
export const getJapaneseFallback = (font: Font): string | null => {
  // What an uploaded font holds is not known, so it is left alone.
  if (font.japanese || font.isCustom) return null;
  switch (font.category) {
    case "serif":
    case "slab-serif":
      return "Noto Serif JP";
    case "handwriting":
      return "Zen Maru Gothic";
    case "display":
      return "RocknRoll One";
    case "monospace":
      return "M PLUS 1 Code";
    default:
      return "Noto Sans JP";
  }
};
