import { useEffect, useState } from "react";

import { useEffectiveCanvasSize } from "@/hooks/top8/useEffectiveCanvasSize";
import { useExportSettingsStore } from "@/store/exportSettingsStore";
import {
  DEFAULT_GIF_FPS,
  DEFAULT_GIF_SIDE,
  DEFAULT_VIDEO_FPS,
  DEFAULT_VIDEO_SIDE,
  getExportSize,
  getVideoFormats,
  GIF_FPS,
  GIF_SIDES,
  VIDEO_FPS,
  VIDEO_SIDES,
  type AnimationFormat,
} from "@/utils/top8/animation/exportVideo";

/** The value asked for when it is one of those offered, else the default
 *  when that is, else the biggest. */
const pick = (options: number[], wanted: number, fallback: number) => {
  if (options.includes(wanted)) return wanted;
  if (options.includes(fallback)) return fallback;
  return options[options.length - 1];
};

/**
 * The choices of an animated export and the ones in force: what the browser
 * can encode, the sizes that fit the graphic, and what was picked last time
 * (kept in `exportSettingsStore`, video and GIF apart). `format` is null
 * until the browser has said which video formats it can make, which is only
 * asked once `active`.
 */
export const useVideoExportOptions = (active: boolean) => {
  const saved = useExportSettingsStore((state) => state.animation);
  const save = useExportSettingsStore((state) => state.setAnimation);
  const canvasSize = useEffectiveCanvasSize();
  const [formats, setFormats] = useState<AnimationFormat[] | null>(null);

  useEffect(() => {
    if (!active || formats) return;
    let cancelled = false;
    getVideoFormats()
      .catch(() => [])
      .then((video) => {
        // Every browser can make a GIF.
        if (!cancelled) setFormats([...video, "gif"]);
      });
    return () => {
      cancelled = true;
    };
  }, [active, formats]);

  const format =
    formats === null
      ? null
      : saved.format && formats.includes(saved.format)
        ? saved.format
        : formats[0];
  const isGif = format === "gif";

  // Sizes up to the graphic's own: it is never enlarged.
  const longer = Math.max(canvasSize.width, canvasSize.height);
  const sides = [
    ...new Set(
      (isGif ? GIF_SIDES : VIDEO_SIDES).map((side) => Math.min(side, longer)),
    ),
  ];
  const side = isGif
    ? pick(sides, saved.gifSide, DEFAULT_GIF_SIDE)
    : pick(sides, saved.videoSide, DEFAULT_VIDEO_SIDE);
  const rates = isGif ? GIF_FPS : VIDEO_FPS;
  const fps = isGif
    ? pick(rates, saved.gifFps, DEFAULT_GIF_FPS)
    : pick(rates, saved.videoFps, DEFAULT_VIDEO_FPS);

  return {
    formats: formats ?? [],
    format,
    sides: sides.map((value) => ({
      value,
      ...getExportSize(canvasSize, value),
    })),
    side,
    size: getExportSize(canvasSize, side),
    rates,
    fps,
    setFormat: (value: AnimationFormat) => save({ format: value }),
    setSide: (value: number) =>
      save(isGif ? { gifSide: value } : { videoSide: value }),
    setFps: (value: number) =>
      save(isGif ? { gifFps: value } : { videoFps: value }),
  };
};
