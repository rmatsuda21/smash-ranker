import type { Image as KonvaImage } from "konva/lib/shapes/Image";

import { assetRepository } from "@/db/repository";
import { assetIdFromSrc } from "@/utils/assetSrc";
import type { ArtPose } from "@/utils/top8/animation/loopMotion";

// Animated images (GIF, animated WebP, APNG) in the graphic. On the canvas
// an image is one still, baked by `useCustomImage`; an animated export asks
// here for the file's frames and has each baked canvas repainted with the
// frame of the moment.

/** A baked image on some stage, as `useCustomImage` registers it. */
export type LiveImage = {
  src: string;
  getNode: () => KonvaImage | null;
  /** Redraws the baked canvas with `frame` in the image's place, or
   *  `offsetY` below it. The box the image was cropped to stays put. */
  paint: (frame: CanvasImageSource, offsetY?: number) => void;
  /** Gets the still ready to be posed inside its box, with `margin` of
   *  what lies round the box to draw from. Null when it cannot be. */
  makeFloat: (margin: number) => Promise<FloatingImage | null>;
};

/** A still that can be redrawn in another pose inside its box. */
export type FloatingImage = {
  paint: (pose: ArtPose) => void;
  release: () => void;
};

const liveImages = new Set<LiveImage>();
let bakes = 0;

/** How many images have been baked so far: a change means some image on
 *  some stage has a new canvas, which whoever is repainting the old one
 *  (playback) has to pick up. */
export const getBakeCount = (): number => bakes;

/** Returns the function that takes the image off the list again. */
export const registerLiveImage = (image: LiveImage): (() => void) => {
  liveImages.add(image);
  bakes += 1;
  return () => {
    liveImages.delete(image);
  };
};

export const getLiveImages = (): LiveImage[] => [...liveImages];

export type AnimatedFrames = {
  frames: ImageBitmap[];
  /** When each frame ends, in seconds from the start of a cycle. */
  ends: number[];
  /** Length of one cycle, in seconds. */
  duration: number;
};

// The part of WebCodecs' ImageDecoder used here; TypeScript's DOM library
// does not have it yet.
type DecodedImage = { image: VideoFrame };
type ImageDecoderLike = {
  tracks: {
    ready: Promise<void>;
    selectedTrack: { animated: boolean; frameCount: number } | null;
  };
  completed: Promise<void>;
  decode: (options: { frameIndex: number }) => Promise<DecodedImage>;
  close: () => void;
};
type ImageDecoderConstructor = {
  new (init: { data: ArrayBuffer; type: string }): ImageDecoderLike;
  isTypeSupported: (type: string) => Promise<boolean>;
};

const getImageDecoder = (): ImageDecoderConstructor | undefined =>
  (globalThis as { ImageDecoder?: ImageDecoderConstructor }).ImageDecoder;

const ANIMATED_TYPES = new Set(["image/gif", "image/webp", "image/apng"]);
/** A frame with no delay of its own plays at the pace browsers give it. */
const DEFAULT_FRAME_SECONDS = 0.1;
/** Decoded frames are kept as bitmaps: at most this many pixels of them per
 *  image (about 250 MB), and an image over it stays a still. */
const MAX_DECODED_PIXELS = 64_000_000;

// Only images the user stored (uploads, saved tournament images) can be
// animated: character art and flags are stills, and are not read again to
// find that out. Read from the database, not through the service worker's
// address, which some browsers never answer.
const readBlob = async (src: string): Promise<Blob | null> => {
  const id = assetIdFromSrc(src);
  if (!id) return null;
  return (await assetRepository.get(id))?.data ?? null;
};

const decode = async (src: string): Promise<AnimatedFrames | null> => {
  const Decoder = getImageDecoder();
  if (!Decoder) return null;

  const blob = await readBlob(src);
  // PNG is checked too: an APNG file says it is a PNG.
  const type = blob?.type === "image/png" ? "image/apng" : blob?.type;
  if (!blob || !type || !ANIMATED_TYPES.has(type)) return null;
  const decoderType = type === "image/apng" ? "image/png" : type;
  if (!(await Decoder.isTypeSupported(decoderType))) return null;

  const decoder = new Decoder({
    data: await blob.arrayBuffer(),
    type: decoderType,
  });
  const frames: ImageBitmap[] = [];
  try {
    await decoder.tracks.ready;
    await decoder.completed;
    const track = decoder.tracks.selectedTrack;
    if (!track?.animated || track.frameCount < 2) return null;

    const ends: number[] = [];
    let elapsed = 0;
    for (let index = 0; index < track.frameCount; index += 1) {
      const { image } = await decoder.decode({ frameIndex: index });
      try {
        const pixels = image.displayWidth * image.displayHeight;
        if (pixels * track.frameCount > MAX_DECODED_PIXELS) {
          for (const frame of frames) frame.close();
          return null;
        }
        frames.push(await createImageBitmap(image));
        // Microseconds; browsers play a delay under 20 ms as 100 ms.
        const seconds = (image.duration ?? 0) / 1_000_000;
        elapsed += seconds < 0.02 ? DEFAULT_FRAME_SECONDS : seconds;
        ends.push(elapsed);
      } finally {
        image.close();
      }
    }
    return { frames, ends, duration: elapsed };
  } catch {
    for (const frame of frames) frame.close();
    return null;
  } finally {
    decoder.close();
  }
};

// The last images decoded: a second export of the same graphic should not
// decode them again, and their bitmaps should not pile up either. More than
// a graphic can show at once (32 slots), so none is closed while in use.
const MAX_KEPT = 40;
const kept = new Map<string, Promise<AnimatedFrames | null>>();

/**
 * The frames of an animated image, or null for a still, for a file that
 * cannot be read, and in a browser that cannot decode frames (no
 * `ImageDecoder`): all of those are drawn as the still they already are.
 */
export const loadAnimatedFrames = (
  src: string,
): Promise<AnimatedFrames | null> => {
  const known = kept.get(src);
  if (known) return known;

  const loading = decode(src).catch(() => null);
  kept.set(src, loading);
  if (kept.size > MAX_KEPT) {
    const [oldest, frames] = kept.entries().next().value!;
    kept.delete(oldest);
    void frames.then((result) => {
      for (const frame of result?.frames ?? []) frame.close();
    });
  }
  return loading;
};

/** The frame showing `time` seconds into a cycle (wrapped to its length). */
export const frameAt = (
  animated: AnimatedFrames,
  time: number,
): ImageBitmap => {
  const wrapped =
    ((time % animated.duration) + animated.duration) % animated.duration;
  const index = animated.ends.findIndex((end) => wrapped < end);
  return animated.frames[index === -1 ? animated.frames.length - 1 : index];
};
