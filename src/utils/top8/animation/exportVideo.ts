import { SceneCanvas } from "konva/lib/Canvas";
import { Konva } from "konva/lib/Global";
import type { Stage } from "konva/lib/Stage";

import type { AnimationSettings } from "@/types/top8/Design";
import {
  clearStageSelection,
  drawStageInto,
  releaseCanvas,
} from "@/utils/top8/exportCanvas";
import { createStageAnimation } from "@/utils/top8/animation/stageAnimation";

export type VideoFormat = "mp4" | "webm";
export type AnimationFormat = VideoFormat | "gif";

type Options = {
  stage: Stage;
  format: AnimationFormat;
  /** The longer side of the result, in pixels. The graphic is never
   *  enlarged. */
  maxSide: number;
  fps: number;
  /** The design's animation settings. */
  settings?: AnimationSettings;
  onProgress?: (progress: number) => void;
  signal?: AbortSignal;
};

export type VideoExportResult = {
  blob: Blob;
  mimeType: string;
  extension: AnimationFormat;
  width: number;
  height: number;
  fps: number;
  /** Length of the clip, in seconds. */
  duration: number;
  /** How long rendering and encoding took. */
  renderMs: number;
};

/** This browser cannot encode the format asked for (no WebCodecs, or no
 *  usable codec). */
export class VideoExportUnsupportedError extends Error {
  constructor() {
    super("This browser cannot encode video");
    this.name = "VideoExportUnsupportedError";
  }
}

/** Longer sides offered per kind of file, and the one picked at first. A
 *  GIF is far bigger per pixel than a video, so its sizes are smaller. */
export const VIDEO_SIDES = [960, 1280, 1920];
export const GIF_SIDES = [480, 640, 960];
export const DEFAULT_VIDEO_SIDE = 1280;
export const DEFAULT_GIF_SIDE = 640;
/** Frame rates offered. A GIF's frame time is a whole number of hundredths
 *  of a second, so only rates that divide 100 play at the right speed. */
export const VIDEO_FPS = [30, 60];
export const GIF_FPS = [10, 20];
export const DEFAULT_VIDEO_FPS = 30;
export const DEFAULT_GIF_FPS = 20;

/** Bits per pixel per frame at 30 fps: about 6 Mbps at 1280×720. */
const BITS_PER_PIXEL = 0.22;
const BITRATE_BASE_FPS = 30;
/** Seconds between key frames. */
const KEY_FRAME_INTERVAL = 1;
/** How often the loop lets the page paint its progress, in frames. */
const YIELD_EVERY = 6;
/** Frames a GIF's palette is worked out from, spread over the loop, and
 *  how many of their pixels are looked at (one in this many). */
const PALETTE_FRAMES = 8;
const PALETTE_STRIDE = 3;

const CODECS = {
  mp4: ["avc"],
  webm: ["vp9", "vp8"],
} as const;

// H.264 takes even dimensions only.
const toEven = (value: number) => Math.max(2, Math.round(value / 2) * 2);

// A timer would be slowed to once a second in a background tab.
const yieldToMain = () =>
  new Promise<void>((resolve) => {
    const channel = new MessageChannel();
    channel.port1.onmessage = () => {
      channel.port1.close();
      resolve();
    };
    channel.port2.postMessage(null);
  });

// Firefox's H.264 encoder writes files other players reject on Windows and
// Linux, so it gets WebM first.
const prefersWebM = () => /firefox/i.test(navigator.userAgent);

/** The size a stage is exported at for a longer side of `maxSide`. */
export const getExportSize = (
  stage: { width: number; height: number },
  maxSide: number,
) => {
  const scale = Math.min(1, maxSide / Math.max(stage.width, stage.height));
  return {
    width: toEven(stage.width * scale),
    height: toEven(stage.height * scale),
  };
};

/**
 * The video formats this browser can encode, the one to offer first in
 * front. Empty where there is no WebCodecs encoder at all (a GIF can still
 * be made there).
 */
export const getVideoFormats = async (): Promise<VideoFormat[]> => {
  if (typeof VideoEncoder === "undefined") return [];
  const { canEncodeVideo } = await import("mediabunny");
  const order: VideoFormat[] = prefersWebM()
    ? ["webm", "mp4"]
    : ["mp4", "webm"];
  const checks = await Promise.all(
    order.map(async (format) => {
      for (const codec of CODECS[format]) {
        if (await canEncodeVideo(codec, { width: 1280, height: 720 })) {
          return true;
        }
      }
      return false;
    }),
  );
  return order.filter((_, index) => checks[index]);
};

/** What takes the frames: `add` reads the frame canvas as it is now. */
type Encoder = {
  mimeType: string;
  /** Called before the first frame with a way to draw any moment. */
  prepare?: (drawAt: (time: number) => void, duration: number) => void;
  add: (time: number, frameSeconds: number) => Promise<void>;
  finish: () => Promise<BlobPart>;
  cancel: () => Promise<void>;
};

const createVideoEncoder = async (
  canvas: HTMLCanvasElement,
  format: VideoFormat,
  fps: number,
): Promise<Encoder> => {
  if (typeof VideoEncoder === "undefined") {
    throw new VideoExportUnsupportedError();
  }
  const {
    BufferTarget,
    CanvasSource,
    Mp4OutputFormat,
    Output,
    Quality,
    WebMOutputFormat,
    getFirstEncodableVideoCodec,
  } = await import("mediabunny");

  const { width, height } = canvas;
  // An explicit bitrate: a bare number would be read as a quality level.
  // Frames closer together differ less, so twice the frames do not need
  // twice the bits: the rate grows with the square root of the frame rate.
  const quality = new Quality({
    bitrate: Math.round(
      width *
        height *
        BITS_PER_PIXEL *
        BITRATE_BASE_FPS *
        Math.sqrt(fps / BITRATE_BASE_FPS),
    ),
  });
  const codec = await getFirstEncodableVideoCodec([...CODECS[format]], {
    width,
    height,
    quality,
  });
  if (!codec) throw new VideoExportUnsupportedError();

  const container =
    format === "mp4"
      ? new Mp4OutputFormat({ fastStart: "in-memory" })
      : new WebMOutputFormat();
  const output = new Output({ format: container, target: new BufferTarget() });
  const source = new CanvasSource(canvas, {
    codec,
    quality,
    keyFrameInterval: KEY_FRAME_INTERVAL,
  });
  output.addVideoTrack(source, { frameRate: fps });
  await output.start();

  return {
    mimeType: container.mimeType,
    add: (time, frameSeconds) => source.add(time, frameSeconds),
    finish: async () => {
      await output.finalize();
      const data = output.target.buffer;
      if (!data) throw new Error("video export produced no file");
      return data;
    },
    cancel: async () => {
      if (output.state === "started") await output.cancel().catch(() => {});
    },
  };
};

/** How far a pixel is pushed before it is matched to the palette, in
 *  levels of 255 from one end of the pattern to the other. About the gap
 *  between neighbouring palette colors in a soft gradient: less leaves bands,
 *  more shows the pattern on flat color. */
const DITHER_SPREAD = 16;
const DITHER_SIZE = 8;

/** An 8×8 Bayer matrix as offsets around zero. */
const DITHER_OFFSETS = (() => {
  let matrix = [[0]];
  while (matrix.length < DITHER_SIZE) {
    const size = matrix.length;
    const next = Array.from({ length: size * 2 }, () =>
      new Array<number>(size * 2).fill(0),
    );
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const value = matrix[y][x] * 4;
        next[y][x] = value;
        next[y][x + size] = value + 2;
        next[y + size][x] = value + 3;
        next[y + size][x + size] = value + 1;
      }
    }
    matrix = next;
  }
  const levels = DITHER_SIZE * DITHER_SIZE;
  return Float32Array.from(
    matrix.flat(),
    (value) => ((value + 0.5) / levels - 0.5) * DITHER_SPREAD,
  );
})();

/** How far a pixel may be from its nearest palette color, summed over the
 *  three channels, and still be drawn in that color alone. Flat color (a
 *  frame, lettering, a card) is in the palette nearly exactly and stays
 *  clean; only what falls between colors is dithered. */
const DITHER_TOLERANCE = 9;

/**
 * Ordered dithering, in place: a pixel the palette has no close color for
 * is nudged by a fixed pattern before it is matched again, so a gradient
 * the palette has too few colors for becomes a fine weave of two of them in
 * place of bands. The pattern depends only on where the pixel is, so it
 * holds still from frame to frame; error diffusion would crawl. `index` is
 * each pixel's nearest palette color and is updated; `match` gives the
 * nearest colors for a whole array.
 */
const ditherOntoPalette = (
  data: Uint8ClampedArray,
  index: Uint8Array,
  palette: number[][],
  width: number,
  height: number,
  match: (rgba: Uint8ClampedArray) => Uint8Array,
) => {
  let any = false;
  for (let y = 0; y < height; y += 1) {
    const row = (y % DITHER_SIZE) * DITHER_SIZE;
    let at = y * width * 4;
    for (let x = 0; x < width; x += 1, at += 4) {
      const color = palette[index[at >> 2]];
      const error =
        Math.abs(data[at] - color[0]) +
        Math.abs(data[at + 1] - color[1]) +
        Math.abs(data[at + 2] - color[2]);
      if (error <= DITHER_TOLERANCE) {
        // Marked as settled: the second match leaves it alone.
        data[at + 3] = 0;
        continue;
      }
      const offset = DITHER_OFFSETS[row + (x % DITHER_SIZE)];
      data[at] += offset;
      data[at + 1] += offset;
      data[at + 2] += offset;
      any = true;
    }
  }
  if (!any) return;
  const dithered = match(data);
  for (let pixel = 0; pixel < index.length; pixel += 1) {
    if (data[pixel * 4 + 3] !== 0) index[pixel] = dithered[pixel];
  }
};

/**
 * A GIF with one palette for the whole clip, taken from frames spread over
 * the loop: a palette per frame makes flat colors shimmer from one frame to
 * the next, and a palette from the first frame alone lacks what only shows
 * later. 256 colors are too few for a soft gradient, so frames are dithered
 * onto the palette.
 */
const createGifEncoder = async (
  canvas: HTMLCanvasElement,
): Promise<Encoder> => {
  const { GIFEncoder, applyPalette, quantize } = await import("gifenc");
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("no 2d context for the gif frame");
  const { width, height } = canvas;
  const gif = GIFEncoder();
  let palette: number[][] = [];
  let first = true;

  return {
    mimeType: "image/gif",
    prepare: (drawAt, duration) => {
      const pixels = Math.ceil((width * height) / PALETTE_STRIDE);
      const sample = new Uint8ClampedArray(pixels * 4 * PALETTE_FRAMES);
      let at = 0;
      for (let index = 0; index < PALETTE_FRAMES; index += 1) {
        drawAt((index / PALETTE_FRAMES) * duration);
        const { data } = context.getImageData(0, 0, width, height);
        for (let p = 0; p < data.length; p += 4 * PALETTE_STRIDE) {
          sample[at] = data[p];
          sample[at + 1] = data[p + 1];
          sample[at + 2] = data[p + 2];
          sample[at + 3] = 255;
          at += 4;
        }
      }
      palette = quantize(sample.subarray(0, at), 256);
    },
    add: async (_time, frameSeconds) => {
      const { data } = context.getImageData(0, 0, width, height);
      const index = applyPalette(data, palette);
      ditherOntoPalette(data, index, palette, width, height, (rgba) =>
        applyPalette(rgba, palette),
      );
      gif.writeFrame(index, width, height, {
        // The palette goes in once, with the first frame, for all of them.
        ...(first && { palette, repeat: 0 }),
        delay: Math.round(frameSeconds * 1000),
      });
      first = false;
    },
    finish: async () => {
      gif.finish();
      return gif.bytes() as BlobPart;
    },
    cancel: async () => {},
  };
};

/**
 * A canvas of exactly `width` × `height` pixels that Konva draws the stage
 * into at `scale`. `SceneCanvas` sizes itself as stage size × pixel ratio,
 * which can land a pixel off an even size, so the size is set by hand.
 */
const createFrameCanvas = (
  stage: Stage,
  width: number,
  height: number,
): SceneCanvas => {
  const canvas = new SceneCanvas({
    width: stage.width(),
    height: stage.height(),
    pixelRatio: width / stage.width(),
  });
  canvas._canvas.width = width;
  canvas._canvas.height = height;
  return canvas;
};

/**
 * Renders one loop of the stage's animation frame by frame and encodes it:
 * an MP4 (H.264) or WebM video, or a GIF.
 *
 * Frames are drawn at their own timestamps, not in real time, so the clip is
 * the same on a slow phone as on a fast desktop. The stage on screen is
 * borrowed for the duration and handed back as it was.
 */
export const exportVideo = async ({
  stage,
  format,
  maxSide,
  fps,
  settings,
  onProgress,
  signal,
}: Options): Promise<VideoExportResult> => {
  const startedAt = performance.now();

  const { width, height } = getExportSize(
    { width: stage.width(), height: stage.height() },
    maxSide,
  );

  clearStageSelection();

  const frame = createFrameCanvas(stage, width, height);
  const buffer = new SceneCanvas({
    width: stage.width(),
    height: stage.height(),
    pixelRatio: width / stage.width(),
  });
  const scaleX = width / stage.width();
  const scaleY = height / stage.height();

  let encoder: Encoder;
  try {
    encoder =
      format === "gif"
        ? await createGifEncoder(frame._canvas)
        : await createVideoEncoder(frame._canvas, format, fps);
  } catch (error) {
    releaseCanvas(frame._canvas);
    releaseCanvas(buffer._canvas);
    throw error;
  }

  const animation = await createStageAnimation(stage, settings);
  const frameCount = Math.round(animation.duration * fps);

  // Moving things would otherwise redraw the stage on screen too, once
  // per frame, while the encoder wants the main thread.
  const autoDraw = Konva.autoDrawEnabled;
  Konva.autoDrawEnabled = false;

  let data: BlobPart;
  try {
    const frameContext = frame._canvas.getContext("2d");
    if (!frameContext) throw new Error("no 2d context for the video frame");

    const drawAt = (time: number) => {
      animation.seek(time);
      frameContext.setTransform(1, 0, 0, 1, 0, 0);
      frameContext.clearRect(0, 0, width, height);
      frameContext.setTransform(scaleX, 0, 0, scaleY, 0, 0);
      drawStageInto(stage, frame, buffer);
    };

    encoder.prepare?.(drawAt, animation.duration);

    for (let index = 0; index < frameCount; index += 1) {
      if (signal?.aborted) throw signal.reason;

      const time = index / fps;
      drawAt(time);
      await encoder.add(time, 1 / fps);
      onProgress?.((index + 1) / frameCount);
      if (index % YIELD_EVERY === YIELD_EVERY - 1) await yieldToMain();
    }

    data = await encoder.finish();
  } catch (error) {
    await encoder.cancel();
    throw error;
  } finally {
    animation.restore();
    Konva.autoDrawEnabled = autoDraw;
    stage.batchDraw();
    releaseCanvas(frame._canvas);
    releaseCanvas(buffer._canvas);
  }

  const renderMs = Math.round(performance.now() - startedAt);
  performance.measure("ranker-video-export", { start: startedAt });

  return {
    blob: new Blob([data], { type: encoder.mimeType }),
    mimeType: encoder.mimeType,
    extension: format,
    width,
    height,
    fps,
    duration: frameCount / fps,
    renderMs,
  };
};
