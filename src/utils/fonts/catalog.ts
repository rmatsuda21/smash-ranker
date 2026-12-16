import { FONTSOURCE_CATALOG_URL } from "./fontsourceUrls";

export type FontMeta = {
  fontFamily: string;
  id: string;
  weights: number[];
  category: string;
  /** Has kana and kanji of its own. */
  japanese: boolean;
};

type FontsourceFontResponse = {
  id: string;
  family: string;
  subsets: string[];
  weights: number[];
  styles: string[];
  defSubset: string;
  variable: boolean;
  category: string;
  license: string;
  type: string;
  lastModified: string;
};

const mapResponse = (data: FontsourceFontResponse): FontMeta => ({
  fontFamily: data.family,
  id: data.id,
  category: data.category,
  japanese: data.subsets.includes("japanese"),
  weights:
    data.weights.length > 0 ? [...data.weights].sort((a, b) => a - b) : [400],
});

// In the catalog, but with no files in the form the loader reads: published
// as a variable font only.
const VARIABLE_ONLY = new Set(["chiron-sung-hk"]);

const isUsable = (font: FontsourceFontResponse): boolean =>
  font.subsets.includes("latin") &&
  font.category !== "icons" &&
  font.styles.includes("normal") &&
  // Fonts from outside Google that are variable come as variable fonts only.
  !(font.variable && font.type === "other") &&
  !VARIABLE_ONLY.has(font.id);

export const fetchCatalog = async (): Promise<FontMeta[]> => {
  const response = await fetch(FONTSOURCE_CATALOG_URL);
  if (!response.ok) {
    throw new Error(`Failed to fetch font catalog: ${response.statusText}`);
  }
  const data: FontsourceFontResponse[] = await response.json();
  return data
    .filter(isUsable)
    .map(mapResponse)
    .sort((a, b) => a.fontFamily.localeCompare(b.fontFamily));
};
