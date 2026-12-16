import { fontsourcePreviewFileUrl } from "./fontsourceUrls";
import { pickClosestWeight } from "./weightFallback";

// A font's name in a picker is drawn with a face of its own, under a family
// name nothing else uses. Under the font's real name it would replace the
// face the canvas is drawing with.
const PREVIEW_PREFIX = "font-preview-";

const previews = new Map<string, Promise<void>>();
const ready = new Set<string>();

export const previewFamily = (id: string): string => `${PREVIEW_PREFIX}${id}`;

export const isPreviewFace = (face: FontFace): boolean =>
  face.family.replace(/["']/g, "").startsWith(PREVIEW_PREFIX);

export const isPreviewReady = (id: string): boolean => ready.has(id);

/** Resolves once the preview can be drawn. A failed load can be tried again. */
export const loadPreviewFont = (
  id: string,
  weights: number[],
): Promise<void> => {
  const existing = previews.get(id);
  if (existing) return existing;

  const face = new FontFace(
    previewFamily(id),
    `url("${fontsourcePreviewFileUrl(id, pickClosestWeight(400, weights))}") format("woff2")`,
  );
  const promise = face.load().then(
    () => {
      document.fonts.add(face);
      ready.add(id);
    },
    (error) => {
      previews.delete(id);
      throw error;
    },
  );
  previews.set(id, promise);
  return promise;
};
