import { useMemo } from "react";

import type { DropDownItem } from "@/components/shared/DropDownSelect/DropDownSelect";
import { useFontStore } from "@/store/fontStore";

// Comic Sans itself belongs to Microsoft and is in no free catalog.
const SEARCH_TERMS: Record<string, string[]> = {
  "Comic Relief": ["Comic Sans MS"],
  "Comic Neue": ["Comic Sans MS"],
  "Comic Mono": ["Comic Sans MS"],
};

const JAPANESE_TERMS = ["Japanese", "日本語"];

/** Every font there is to pick, as options of a font picker. */
export const useFontOptions = (): DropDownItem<string>[] => {
  const fonts = useFontStore((state) => state.fonts);

  return useMemo(
    () =>
      Array.from(fonts).map(({ fontFamily, japanese }) => ({
        value: fontFamily,
        id: fontFamily,
        display: fontFamily,
        searchTerms: japanese ? JAPANESE_TERMS : SEARCH_TERMS[fontFamily],
      })),
    [fonts],
  );
};
