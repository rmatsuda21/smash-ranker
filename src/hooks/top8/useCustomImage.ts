import { useEffect, useRef, useState } from "react";
import { Image as KonvaImage } from "konva/lib/shapes/Image";

import { getArtCentre, getArtFill } from "@/utils/artBounds";
import { assetRepository } from "@/db/repository";
import { assetIdFromSrc, isIdbImageSrc } from "@/utils/assetSrc";
import { LRUCache } from "@/utils/LRUCache";
import { getDeviceRenderProfile } from "@/utils/top8/renderProfile";
import type { ImageTone } from "@/types/top8/Design";
import type { ArtPose } from "@/utils/top8/animation/loopMotion";
import { logWarning } from "@/utils/observability/log";
import {
  registerLiveImage,
  type LiveImage,
} from "@/utils/top8/animation/animatedImages";

// Decoded sources are kept so interactive edits (resize, crop, template
// switch) re-bake instantly. Profiles that opt out keep none: character art
// is up to ~2000px square (~15 MB decoded each) and only the baked,
// slot-sized canvas is ever drawn. A re-bake there re-reads the file from
// the browser's HTTP cache instead.
const sourceCache = !getDeviceRenderProfile().keepSourceImages
  ? null
  : new LRUCache<string, HTMLImageElement>(200, (_key, img) => {
      // Only clear event handlers — an evicted image may still be mid-bake.
      img.onload = null;
      img.onerror = null;
    });

const inflight = new Map<string, Promise<HTMLImageElement>>();

const MAX_RETRIES = 3;
const RETRY_BACKOFF_MS = [500, 1000, 2000];
const REMOTE_RETRIES = 1;
const REMOTE_RETRY_MS = 800;

const releaseCanvas = (canvas: HTMLCanvasElement) => {
  canvas.width = 0;
  canvas.height = 0;
};

const SUPPORTS_CANVAS_FILTER =
  typeof CanvasRenderingContext2D !== "undefined" &&
  "filter" in CanvasRenderingContext2D.prototype;

const toneToCssFilter = (tone: ImageTone): string =>
  [
    tone.grayscale ? "grayscale(1)" : "",
    tone.contrast !== undefined ? `contrast(${tone.contrast})` : "",
    tone.brightness !== undefined ? `brightness(${tone.brightness})` : "",
  ]
    .filter(Boolean)
    .join(" ");

/** The same result as `toneToCssFilter`, for browsers without `ctx.filter`
 *  (Safari before 18). Runs once per bake, on the slot-sized canvas. */
const applyToneToPixels = (
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  tone: ImageTone,
) => {
  const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const { data } = image;
  const contrast = tone.contrast ?? 1;
  const brightness = tone.brightness ?? 1;

  for (let i = 0; i < data.length; i += 4) {
    let r = data[i];
    let g = data[i + 1];
    let b = data[i + 2];
    if (tone.grayscale) {
      r = g = b = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    }
    data[i] = ((r - 127.5) * contrast + 127.5) * brightness;
    data[i + 1] = ((g - 127.5) * contrast + 127.5) * brightness;
    data[i + 2] = ((b - 127.5) * contrast + 127.5) * brightness;
  }

  ctx.putImageData(image, 0, 0);
};

// An image that fails to load is drawn as nothing, so a broken asset path
// or an outage would otherwise go unseen. Each address is reported once, and
// a page reports a handful at most: one outage fails every image at once.
const MAX_FAILURE_REPORTS = 10;
const reportedFailures = new Set<string>();

const describeSource = (imageSrc: string): string => {
  if (imageSrc.startsWith("data:")) return "data:";
  if (imageSrc.startsWith("blob:")) return "blob:";
  try {
    const url = new URL(imageSrc, window.location.origin);
    return url.host + url.pathname;
  } catch {
    return "invalid";
  }
};

const reportLoadFailure = (imageSrc: string) => {
  // Offline is the user's connection, not a broken image.
  if (typeof navigator !== "undefined" && navigator.onLine === false) return;
  const source = describeSource(imageSrc);
  if (reportedFailures.has(source)) return;
  if (reportedFailures.size >= MAX_FAILURE_REPORTS) return;
  reportedFailures.add(source);
  logWarning("canvas image failed to load", { area: "assets", source });
};

// A stored image's address is answered by the image service worker, and some
// browsers never run it (in-app browsers, a registration the browser turns
// down). The image itself is still in the database: read it from there.
const loadStoredImage = async (
  imageSrc: string,
): Promise<HTMLImageElement | null> => {
  const id = assetIdFromSrc(imageSrc);
  if (!id) return null;
  const asset = await assetRepository.get(id).catch(() => undefined);
  if (!asset) return null;

  const objectUrl = URL.createObjectURL(asset.data);
  return new Promise((resolve) => {
    const image = new window.Image();
    const settle = (result: HTMLImageElement | null) => {
      image.onload = null;
      image.onerror = null;
      // The decoded image outlives its address.
      URL.revokeObjectURL(objectUrl);
      resolve(result);
    };
    image.onload = () => settle(image);
    image.onerror = () => settle(null);
    image.src = objectUrl;
  });
};

const fetchSource = (imageSrc: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const fail = () => {
      // An <img> error event carries no reason: name the image instead.
      reportLoadFailure(imageSrc);
      reject(new Error(`Image failed to load: ${describeSource(imageSrc)}`));
    };

    const attemptLoad = (attempt: number) => {
      const image = new window.Image();
      if (imageSrc.startsWith("http://") || imageSrc.startsWith("https://")) {
        image.crossOrigin = "anonymous";
      }
      image.onload = () => {
        image.onload = null;
        image.onerror = null;
        resolve(image);
      };
      image.onerror = () => {
        image.onload = null;
        image.onerror = null;
        if (!isIdbImageSrc(imageSrc)) {
          // A phone's connection drops single requests: ask once more
          // before leaving the image out and reporting it.
          if (attempt < REMOTE_RETRIES) {
            setTimeout(() => attemptLoad(attempt + 1), REMOTE_RETRY_MS);
            return;
          }
          fail();
          return;
        }
        if (attempt < MAX_RETRIES) {
          setTimeout(
            () => attemptLoad(attempt + 1),
            RETRY_BACKOFF_MS[attempt] ?? 2000,
          );
          return;
        }
        loadStoredImage(imageSrc).then((stored) => {
          if (stored) resolve(stored);
          else fail();
        });
      };
      image.src = imageSrc;
    };

    attemptLoad(0);
  });

/** Loads a source image, sharing one request between concurrent callers. */
const loadSource = (imageSrc: string): Promise<HTMLImageElement> => {
  const cached = sourceCache?.get(imageSrc);
  if (cached) return Promise.resolve(cached);

  const pending = inflight.get(imageSrc);
  if (pending) return pending;

  const promise = fetchSource(imageSrc)
    .then((image) => {
      if (sourceCache) {
        sourceCache.set(imageSrc, image);
      } else {
        // Every caller waiting on this promise bakes synchronously in its
        // own continuation, all before this timer fires. After that nothing
        // needs the full-size bitmap, so drop it rather than wait for GC.
        setTimeout(() => {
          image.src = "";
        }, 0);
      }
      return image;
    })
    .finally(() => {
      inflight.delete(imageSrc);
    });

  inflight.set(imageSrc, promise);
  return promise;
};

/** How wide the band of light is, as a share of the box's width, and how
 *  far it leans, as a share of the box's height. */
const SWEEP_WIDTH = 0.42;
const SWEEP_LEAN = 0.3;
const SWEEP_STRENGTH = 0.34;

/**
 * Lays a leaning band of light over what is drawn on `canvas`, and only on
 * that (the art, not the empty part of its box). `at` is where the band is
 * on its way across: 0 just off the left, 1 just off the right.
 */
const paintSweep = (
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  at: number,
) => {
  const band = canvas.width * SWEEP_WIDTH;
  const lean = canvas.height * SWEEP_LEAN;
  // Eased, so the light gathers pace and slows as it leaves.
  const eased = at * at * (3 - 2 * at);
  const left = -band - lean + eased * (canvas.width + band + lean * 2);
  const gradient = ctx.createLinearGradient(left, 0, left + band, 0);
  gradient.addColorStop(0, "rgba(255, 255, 255, 0)");
  gradient.addColorStop(0.5, `rgba(255, 255, 255, ${SWEEP_STRENGTH})`);
  gradient.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  // Leaning to the right at the top.
  ctx.transform(1, 0, -lean / canvas.height, 1, lean, 0);
  ctx.globalCompositeOperation = "source-atop";
  ctx.fillStyle = gradient;
  ctx.fillRect(left - lean, 0, band + lean * 2, canvas.height);
  ctx.globalCompositeOperation = "source-over";
  ctx.setTransform(1, 0, 0, 1, 0, 0);
};

// The most of its box a fitted figure may cover. Renders cover 36% of the
// Tape template's winner box on average, in every art set, and a round body
// that fills its file (Jigglypuff, Kirby, King Dedede) up to 68%.
const MAX_FIGURE_COVER = 0.45;

export const useCustomImage = ({
  imageSrc,
  width,
  height,
  fillMode = "contain",
  align = "center",
  offset: { x: offsetX, y: offsetY } = { x: 0, y: 0 },
  cropOffset: { x: cropOffsetX, y: cropOffsetY } = { x: 0, y: 0 },
  cropScale = 1,
  flipX = false,
  fitFigure = false,
  centreFigure = false,
  tone,
  bakeScale,
  onReady,
  onError,
}: {
  imageSrc: string;
  width: number;
  height: number;
  fillMode: "contain" | "cover";
  align?: "center" | "left" | "right" | "top" | "bottom";
  offset: { x: number; y: number };
  cropOffset?: { x: number; y: number };
  cropScale?: number;
  flipX?: boolean;
  /** Sizes the figure, not the file: it is made smaller when it would cover
   *  more than `MAX_FIGURE_COVER` of the box. */
  fitFigure?: boolean;
  /** Centres the figure sideways on the weight of what is drawn
   *  (`getArtCentre`), not on the file. */
  centreFigure?: boolean;
  /** Color treatment baked into the canvas. */
  tone?: ImageTone;
  /** Backing pixels per design pixel for the baked canvas. Defaults to the
   *  device pixel ratio capped at 2. */
  bakeScale?: number;
  onReady?: () => void;
  onError?: (error: Error) => void;
}) => {
  const [finalImage, setFinalImage] = useState<HTMLCanvasElement>();
  const ref = useRef<KonvaImage>(null);

  const onReadyRef = useRef(onReady);
  const onErrorRef = useRef(onError);
  onReadyRef.current = onReady;
  onErrorRef.current = onError;

  const scale = bakeScale ?? Math.min(window.devicePixelRatio || 1, 2);

  const toneGrayscale = tone?.grayscale;
  const toneContrast = tone?.contrast;
  const toneBrightness = tone?.brightness;

  useEffect(() => {
    let cancelled = false;
    let unregister: (() => void) | undefined;

    const bake = (sourceImage: HTMLImageElement) => {
      if (cancelled) return;

      // Where the image goes in its box. Worked out once, while the source
      // is still decoded: an animated image's other frames are drawn in the
      // same place later, when the source may have been let go.
      const placeImage = () => {
        const imageAspectRatio = sourceImage.width / sourceImage.height;
        const containerAspectRatio = width / height;

        let imgWidth = width;
        let imgHeight = height;
        let imgX = 0;
        let imgY = 0;

        if (imageAspectRatio > containerAspectRatio) {
          if (fillMode === "contain") {
            imgHeight = width / imageAspectRatio;
            const remainingHeight = height - imgHeight;
            if (align === "top") {
              imgY = 0;
            } else if (align === "bottom") {
              imgY = remainingHeight;
            } else {
              imgY = remainingHeight / 2;
            }
          } else {
            imgWidth = height * imageAspectRatio;
            imgX = (width - imgWidth) / 2;
          }
        } else {
          if (fillMode === "contain") {
            imgWidth = height * imageAspectRatio;
            const remainingWidth = width - imgWidth;
            if (align === "left") {
              imgX = 0;
            } else if (align === "right") {
              imgX = remainingWidth;
            } else {
              imgX = remainingWidth / 2;
            }
          } else {
            imgHeight = width / imageAspectRatio;
            imgY = (height - imgHeight) / 2;
          }
        }

        // A fitted figure that would cover more of the box than this is drawn
        // smaller, so a round body is not far bigger than a standing one.
        let figureScale = 1;
        if (fitFigure) {
          const cover =
            (imgWidth * imgHeight * getArtFill(sourceImage)) / (width * height);
          figureScale = Math.min(1, Math.sqrt(MAX_FIGURE_COVER / cover));
        }
        const scaledWidth = imgWidth * cropScale * figureScale;
        const scaledHeight = imgHeight * cropScale * figureScale;
        const figureShift = centreFigure
          ? (0.5 - getArtCentre(sourceImage).x) * scaledWidth
          : 0;
        // A figure made smaller stays on the edge it was aligned to.
        const shrunkBy = imgHeight * cropScale - scaledHeight;
        const alignShift =
          align === "bottom"
            ? shrunkBy / 2
            : align === "top"
              ? -shrunkBy / 2
              : 0;
        const cropX =
          imgX -
          (scaledWidth - imgWidth) / 2 +
          cropOffsetX * scaledWidth +
          figureShift;
        const cropY =
          imgY -
          (scaledHeight - imgHeight) / 2 +
          cropOffsetY * scaledHeight +
          alignShift;

        return {
          x: cropX + offsetX,
          y: cropY + offsetY,
          width: scaledWidth,
          height: scaledHeight,
        };
      };
      const placement = placeImage();

      const canvas = document.createElement("canvas");
      canvas.width = width * scale;
      canvas.height = height * scale;

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const bakedTone: ImageTone | undefined =
        toneGrayscale ||
        toneContrast !== undefined ||
        toneBrightness !== undefined
          ? {
              grayscale: toneGrayscale,
              contrast: toneContrast,
              brightness: toneBrightness,
            }
          : undefined;
      // Draws `frame` in the image's place on a canvas whose top left is
      // (`shiftX`, `shiftY`) pixels up and left of the box's.
      const drawOn = (
        target: HTMLCanvasElement,
        targetCtx: CanvasRenderingContext2D,
        frame: CanvasImageSource,
        shiftX: number,
        shiftY: number,
      ) => {
        targetCtx.setTransform(1, 0, 0, 1, 0, 0);
        targetCtx.globalCompositeOperation = "source-over";
        targetCtx.clearRect(0, 0, target.width, target.height);
        targetCtx.translate(shiftX, shiftY);
        targetCtx.scale(scale, scale);
        if (flipX) {
          targetCtx.translate(width, 0);
          targetCtx.scale(-1, 1);
        }
        if (bakedTone && SUPPORTS_CANVAS_FILTER) {
          targetCtx.filter = toneToCssFilter(bakedTone);
        }
        targetCtx.drawImage(
          frame,
          placement.x,
          placement.y,
          placement.width,
          placement.height,
        );
        if (bakedTone && !SUPPORTS_CANVAS_FILTER) {
          applyToneToPixels(targetCtx, target, bakedTone);
        }
      };
      const paint = (frame: CanvasImageSource, offsetY = 0) =>
        drawOn(canvas, ctx, frame, 0, offsetY * scale);
      paint(sourceImage);

      // Playback poses the image inside its box: the box is what the bake
      // cropped it to, so moving the node would move that cut edge too. The
      // image is baked once more with `margin` of what lies round the box,
      // and that is copied in, moved, swollen or tilted, every frame, with
      // no need for the source (which may have been let go) or the tone
      // again.
      const makeFloat = async (margin: number) => {
        const source = await loadSource(imageSrc);
        // Whole pixels, so the copy at rest is the still exactly.
        const marginPx = Math.ceil(margin * scale);
        const roomy = document.createElement("canvas");
        roomy.width = canvas.width + marginPx * 2;
        roomy.height = canvas.height + marginPx * 2;
        const roomyCtx = roomy.getContext("2d");
        if (!roomyCtx) return null;
        // Synchronous from here: a source that is not kept is still decoded.
        drawOn(roomy, roomyCtx, source, marginPx, marginPx);
        // The swell and the tilt are about the foot of the box.
        const footX = canvas.width / 2;
        const footY = canvas.height;
        return {
          paint: (pose: ArtPose) => {
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.filter = "none";
            ctx.globalCompositeOperation = "source-over";
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.translate(footX + pose.x * scale, footY + pose.y * scale);
            ctx.rotate((pose.rotation * Math.PI) / 180);
            ctx.scale(pose.scale, pose.scale);
            ctx.drawImage(roomy, -footX - marginPx, -footY - marginPx);
            if (pose.sweep !== null) paintSweep(ctx, canvas, pose.sweep);
          },
          release: () => releaseCanvas(roomy),
        };
      };

      // An animated export repaints this canvas with the image's frames,
      // and with the first of them again when it is done.
      const live: LiveImage = {
        src: imageSrc,
        getNode: () => ref.current,
        paint,
        makeFloat,
      };
      unregister = registerLiveImage(live);

      setFinalImage(canvas);
      onReadyRef.current?.();
    };

    const cached = sourceCache?.get(imageSrc);
    if (cached) {
      bake(cached);
    } else {
      loadSource(imageSrc)
        .then(bake)
        .catch((error: unknown) => {
          if (cancelled) return;
          onErrorRef.current?.(
            error instanceof Error ? error : new Error(String(error)),
          );
          setFinalImage(undefined);
        });
    }

    return () => {
      cancelled = true;
      unregister?.();
    };
  }, [
    imageSrc,
    width,
    height,
    offsetX,
    offsetY,
    cropOffsetX,
    cropOffsetY,
    cropScale,
    fillMode,
    align,
    flipX,
    fitFigure,
    centreFigure,
    scale,
    toneGrayscale,
    toneContrast,
    toneBrightness,
  ]);

  // Free a baked canvas once the node has moved on to its replacement.
  // Runs after the commit that handed Konva the new canvas, so the old one
  // is never drawn at 0×0.
  const liveCanvasRef = useRef<HTMLCanvasElement | undefined>(undefined);
  useEffect(() => {
    const previous = liveCanvasRef.current;
    if (previous && previous !== finalImage) releaseCanvas(previous);
    liveCanvasRef.current = finalImage;
  }, [finalImage]);

  // ...and on unmount. Deferred behind a mounted check because StrictMode
  // runs this cleanup once on a component that is about to keep rendering.
  const mountedRef = useRef(false);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      setTimeout(() => {
        if (mountedRef.current) return;
        if (liveCanvasRef.current) releaseCanvas(liveCanvasRef.current);
        liveCanvasRef.current = undefined;
      }, 0);
    };
  }, []);

  return {
    finalImage,
    ref,
  };
};
