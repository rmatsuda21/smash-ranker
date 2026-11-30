import { useEffect, useState } from "react";

import { getArtBounds } from "@/utils/artBounds";

// Where the figure is inside a character render: its box as shares of the
// file (0–1), and the file's width over its height.
export type ArtFigure = {
  x: number;
  y: number;
  w: number;
  h: number;
  ratio: number;
};

const WHOLE: ArtFigure = { x: 0, y: 0, w: 1, h: 1, ratio: 1 };

// Renders come on canvases of very different sizes with the figure anywhere
// inside, so a slide that wants the character at a set size has to know
// where it is. Null until the image is in; an image that cannot be read back
// is treated as all figure.
export const useArtFigure = (src: string): ArtFigure | null => {
  const [result, setResult] = useState<{ src: string; figure: ArtFigure }>();

  useEffect(() => {
    let cancelled = false;
    const image = new Image();
    // Read back from a canvas, so it must not taint it.
    image.crossOrigin = "anonymous";
    image.onload = () => {
      if (cancelled) return;
      const bounds = getArtBounds(image);
      setResult({
        src,
        figure: {
          x: bounds.x / image.width,
          y: bounds.y / image.height,
          w: bounds.w / image.width,
          h: bounds.h / image.height,
          ratio: image.width / image.height,
        },
      });
    };
    image.onerror = () => {
      if (!cancelled) setResult({ src, figure: WHOLE });
    };
    image.src = src;
    return () => {
      cancelled = true;
    };
  }, [src]);

  return result?.src === src ? result.figure : null;
};
