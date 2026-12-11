import type { Node } from "konva/lib/Node";
import type { Image as KonvaImage } from "konva/lib/shapes/Image";
import type { Stage } from "konva/lib/Stage";

import {
  frameAt,
  getLiveImages,
  loadAnimatedFrames,
  type AnimatedFrames,
  type FloatingImage,
  type LiveImage,
} from "@/utils/top8/animation/animatedImages";
import { resolveAnimation } from "@/consts/top8/animation";
import type { AnimationSettings, LoopMotion } from "@/types/top8/Design";
import {
  getFloatOffset,
  getFloatReach,
  getImageTime,
  getLoopDuration,
  getMotionState,
  MOTION_AT_REST,
  type MotionState,
} from "@/utils/top8/animation/loopMotion";
import {
  LOOP_MOTION_ATTR,
  LOOP_MOTION_NAME,
} from "@/utils/top8/animation/motionNode";

/** The group `ElementList` puts around an element with a `motion`. */
type MovingElement = {
  node: Node;
  motion: LoopMotion;
};

/** An image playback repaints: an animated one, floating character art,
 *  or both. */
type PlayingImage = {
  image: LiveImage;
  node: KonvaImage;
  /** The file's frames, for an animated image. */
  animated: AnimatedFrames | null;
  /** The still, ready to be moved: for floating art that is not animated. */
  floating: FloatingImage | null;
  /** Which slot's art this is, for floating art: slots float out of step. */
  floatOrder: number | null;
  /** The node's own bitmap cache (kept for a shadow), which would go on
   *  showing one frame: dropped while playing, made again after. */
  cachePixelRatio: number | null;
  shown: ImageBitmap | null;
  shownOffset: number;
};

export type StageAnimation = {
  /** Length of the loop, in seconds. */
  duration: number;
  /** Puts the stage at `time` seconds into the loop. Does not draw. */
  seek: (time: number) => void;
  /** Hands the stage back as it was found. */
  restore: () => void;
};

/** The id `createCharacterImageElement` gives a slot's main character art. */
const CHARACTER_ART = "#character";

/** Places a motion group. A turn or a swell is about the motion's pivot, which is in
 *  the group's own coordinates: the group is otherwise at the origin. */
const place = (
  { node, motion }: MovingElement,
  { x, y, rotation, scale, opacity }: MotionState,
) => {
  const pivot = "pivot" in motion ? motion.pivot : { x: 0, y: 0 };
  node.setAttrs({
    x: pivot.x + x,
    y: pivot.y + y,
    offsetX: pivot.x,
    offsetY: pivot.y,
    rotation,
    scaleX: scale,
    scaleY: scale,
    opacity,
  });
};

/**
 * Takes hold of what moves on a stage, so it can be placed at any moment of
 * the loop: elements move as their design's `motion` says, the character art
 * floats, and animated images (a GIF used as a player's image) play.
 *
 * Positions are written straight to the Konva nodes and frames are painted
 * into the canvases the images were baked into: nothing re-renders. React
 * still owns those nodes, so **always call `restore`**.
 */
export const createStageAnimation = async (
  stage: Stage,
  settings?: AnimationSettings,
): Promise<StageAnimation> => {
  const {
    speed,
    float: floatAmount,
    motion,
    loop,
  } = resolveAnimation(settings);

  const moving: MovingElement[] = motion
    ? stage.find(`.${LOOP_MOTION_NAME}`).map((node) => ({
        node,
        motion: node.getAttr(LOOP_MOTION_ATTR) as LoopMotion,
      }))
    : [];

  const canvasHeight = stage.height();
  // The art floats inside its box, repainted there: the box is the crop the
  // design gave it, and moving the node would carry that cut edge along.
  const art = floatAmount ? stage.find(CHARACTER_ART) : [];
  const floatReach = getFloatReach(canvasHeight) * floatAmount;

  const playing: PlayingImage[] = [];
  await Promise.all(
    getLiveImages().map(async (image) => {
      const node = image.getNode();
      if (!node || node.getStage() !== stage) return;
      const order = art.indexOf(node);
      const animated = await loadAnimatedFrames(image.src);
      const floating =
        order >= 0 && !animated ? await image.makeFloat(floatReach) : null;
      if (!animated && !floating) return;
      const cached = node.isCached();
      playing.push({
        image,
        node,
        animated,
        floating,
        floatOrder: order >= 0 ? order : null,
        cachePixelRatio: cached
          ? (node.image() as HTMLCanvasElement).width / node.width()
          : null,
        shown: null,
        shownOffset: 0,
      });
      if (cached) node.clearCache();
    }),
  );

  const duration = getLoopDuration(
    playing.flatMap((p) => (p.animated ? [p.animated.duration] : [])),
    loop,
  );

  const show = (
    entry: PlayingImage,
    frame: ImageBitmap | null,
    offset: number,
  ) => {
    if (entry.shown === frame && entry.shownOffset === offset) return;
    if (frame) entry.image.paint(frame, offset);
    else entry.floating?.paint(offset);
    entry.shown = frame;
    entry.shownOffset = offset;
  };

  return {
    duration,
    seek: (time) => {
      for (const element of moving) {
        place(element, getMotionState(element.motion, time, duration, speed));
      }
      for (const entry of playing) {
        const offset =
          entry.floatOrder === null
            ? 0
            : getFloatOffset(
                time,
                duration,
                entry.floatOrder,
                canvasHeight,
                speed,
              ) * floatAmount;
        const frame = entry.animated
          ? frameAt(
              entry.animated,
              getImageTime(time, duration, entry.animated.duration),
            )
          : null;
        show(entry, frame, offset);
      }
    },
    restore: () => {
      for (const element of moving) place(element, MOTION_AT_REST);
      for (const entry of playing) {
        // The first frame is the still the image is on the canvas.
        show(entry, entry.animated ? entry.animated.frames[0] : null, 0);
        entry.floating?.release();
        if (entry.cachePixelRatio !== null) {
          entry.node.cache({ pixelRatio: entry.cachePixelRatio });
        }
      }
    },
  };
};
