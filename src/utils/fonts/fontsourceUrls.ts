export const FONTSOURCE_API = "https://api.fontsource.org/v1/fonts";

export const FONTSOURCE_CATALOG_URL = (() => {
  const url = new URL(FONTSOURCE_API);
  url.searchParams.set("subsets", "latin");
  return url.toString();
})();

const packageUrl = (id: string): string =>
  `https://cdn.jsdelivr.net/npm/@fontsource/${id}@latest`;

/** One weight of a font, cut into about 120 small files by `unicode-range`,
 *  of which only the ones a text needs are downloaded. */
export const fontsourceCanvasCssUrl = (id: string, weight: number): string =>
  `${packageUrl(id)}/${weight}.css`;

/** The Latin letters of a font alone (about 10 KB), for its name in a list. */
export const fontsourcePreviewFileUrl = (id: string, weight: number): string =>
  `${packageUrl(id)}/files/${id}-latin-${weight}-normal.woff2`;
