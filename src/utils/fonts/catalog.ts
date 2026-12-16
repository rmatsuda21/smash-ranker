import { FONTSOURCE_CATALOG_URL } from "./fontsourceUrls";

export type FontMeta = {
  fontFamily: string;
  id: string;
  weights: number[];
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
  weights:
    data.weights.length > 0 ? [...data.weights].sort((a, b) => a - b) : [400],
});

export const fetchCatalog = async (): Promise<FontMeta[]> => {
  const response = await fetch(FONTSOURCE_CATALOG_URL);
  if (!response.ok) {
    throw new Error(`Failed to fetch font catalog: ${response.statusText}`);
  }
  const data: FontsourceFontResponse[] = await response.json();
  return data
    .filter(
      (font) =>
        font.subsets.includes("japanese") &&
        // Listed by the API, but the package their files would be in does
        // not exist (the Source Han variable fonts).
        font.subsets.includes("latin"),
    )
    .map(mapResponse)
    .sort((a, b) => a.fontFamily.localeCompare(b.fontFamily));
};
