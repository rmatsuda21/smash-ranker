import Konva from "konva";
import type { Container } from "konva/lib/Container";
import type { Node } from "konva/lib/Node";
import type { Shape } from "konva/lib/Shape";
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
  ART_AT_REST,
  getArtMargin,
  getArtPose,
  type ArtPose,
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
  shownPose: ArtPose;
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
  const pivot = ("pivot" in motion && motion.pivot) || { x: 0, y: 0 };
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

export type StageAnimationOptions = {
  /**
   * Draw each moving group that glows (has a blurred shadow in it) from a
   * bitmap of itself, at this many pixels per design pixel: a blur is by far
   * the dearest thing to draw, and such a group is moved, turned or faded as
   * one piece, so its inside never changes. For playback on the stage's own
   * canvas, at that canvas's density; an export draws at its own size and
   * leaves this out.
   */
  glowCacheRatio?: number;
};

/** Whether anything under `node` is drawn with a blurred shadow. */
const hasGlow = (node: Container): boolean =>
  node
    .find<Shape>("Shape")
    .some(
      (shape) =>
        shape.shadowEnabled() &&
        shape.shadowBlur() > 0 &&
        shape.shadowOpacity() > 0,
    );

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
  { glowCacheRatio }: StageAnimationOptions = {},
): Promise<StageAnimation> => {
  const {
    speed,
    float: artAmount,
    art: artLayers,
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
  // The art moves inside its box, repainted there: the box is the crop the
  // design gave it, and moving the node would carry that cut edge along.
  const art = artAmount && artLayers.length ? stage.find(CHARACTER_ART) : [];

  const playing: PlayingImage[] = [];
  await Promise.all(
    getLiveImages().map(async (image) => {
      const node = image.getNode();
      if (!node || node.getStage() !== stage) return;
      const order = art.indexOf(node);
      const animated = await loadAnimatedFrames(image.src);
      const floating =
        order >= 0 && !animated
          ? await image.makeFloat(
              getArtMargin(artLayers, node.size(), canvasHeight, artAmount),
            )
          : null;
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
        shownPose: ART_AT_REST,
      });
      if (cached) node.clearCache();
    }),
  );

  // Moving groups that glow, drawn from a bitmap while playing. Not one
  // whose inside changes too: another moving group, or an image that is
  // repainted.
  const repainted = new Set<Node>(playing.map((entry) => entry.node));
  const flattened: Node[] = [];
  if (glowCacheRatio) {
    for (const { node } of moving) {
      if (!(node instanceof Konva.Container) || node.isCached()) continue;
      if (node.find(`.${LOOP_MOTION_NAME}`).length) continue;
      if (node.find("Image").some((image) => repainted.has(image))) continue;
      if (!hasGlow(node)) continue;
      node.cache({ pixelRatio: glowCacheRatio });
      flattened.push(node);
    }
  }

  const duration = getLoopDuration(
    playing.flatMap((p) => (p.animated ? [p.animated.duration] : [])),
    loop,
  );

  const show = (
    entry: PlayingImage,
    frame: ImageBitmap | null,
    pose: ArtPose,
  ) => {
    const was = entry.shownPose;
    if (
      entry.shown === frame &&
      was.x === pose.x &&
      was.y === pose.y &&
      was.scale === pose.scale &&
      was.rotation === pose.rotation &&
      was.sweep === pose.sweep
    ) {
      return;
    }
    // An animated image is only moved up and down: its frames are painted
    // straight from the file, with nothing round the box to draw from.
    if (frame) entry.image.paint(frame, pose.y);
    else entry.floating?.paint(pose);
    entry.shown = frame;
    entry.shownPose = pose;
  };

  return {
    duration,
    seek: (time) => {
      for (const element of moving) {
        place(element, getMotionState(element.motion, time, duration, speed));
      }
      for (const entry of playing) {
        const pose =
          entry.floatOrder === null
            ? ART_AT_REST
            : getArtPose(
                artLayers,
                time,
                duration,
                entry.floatOrder,
                canvasHeight,
                speed,
                artAmount,
              );
        const frame = entry.animated
          ? frameAt(
              entry.animated,
              getImageTime(time, duration, entry.animated.duration),
            )
          : null;
        show(entry, frame, pose);
      }
    },
    restore: () => {
      for (const node of flattened) node.clearCache();
      for (const element of moving) place(element, MOTION_AT_REST);
      for (const entry of playing) {
        // The first frame is the still the image is on the canvas.
        show(
          entry,
          entry.animated ? entry.animated.frames[0] : null,
          ART_AT_REST,
        );
        entry.floating?.release();
        if (entry.cachePixelRatio !== null) {
          entry.node.cache({ pixelRatio: entry.cachePixelRatio });
        }
      }
    },
  };
};
