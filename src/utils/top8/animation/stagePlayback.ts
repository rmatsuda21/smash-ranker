import type { Stage } from "konva/lib/Stage";

import type { AnimationSettings } from "@/types/top8/Design";
import {
  getBakeCount,
  getLiveImages,
} from "@/utils/top8/animation/animatedImages";
import { LOOP_MOTION_NAME } from "@/utils/top8/animation/motionNode";
import {
  createStageAnimation,
  type StageAnimation,
} from "@/utils/top8/animation/stageAnimation";

/** How often the player looks for nodes that were not there when it started
 *  (art that has loaded since), in frames. */
const RESCAN_EVERY = 45;

/** The least time between two frames drawn: 60 a second on a 120 Hz display,
 *  every frame on a 60 or 90 Hz one. */
const MIN_FRAME_SECONDS = 0.0095;

/** What on the stage can move, as a count: a change means the animation
 *  holds nodes that are gone or lacks ones that came. */
const countMovable = (stage: Stage) =>
  [
    stage.find("#character").length,
    stage.find(`.${LOOP_MOTION_NAME}`).length,
    getLiveImages().filter((image) => image.getNode()?.getStage() === stage)
      .length,
    // An image baked again (the window resized) is a new canvas to paint.
    getBakeCount(),
  ].join();

type Options = {
  settings: AnimationSettings | undefined;
  /** Called with the loop's position after every frame drawn. */
  onFrame?: (time: number, duration: number) => void;
};

export type StagePlayer = {
  setPaused: (paused: boolean) => void;
  /** Jumps to `time` seconds into the loop, playing or not. */
  seek: (time: number) => void;
  /** Plays on with other settings, from where the loop is. */
  setSettings: (settings: AnimationSettings | undefined) => void;
  /** Ends playback and leaves the stage a still. */
  stop: () => void;
};

/**
 * Plays a stage's animation on the stage itself, in real time: the same
 * `seek` the export uses, driven by one rAF loop. For a stage that shows
 * nothing but the animation (the preview): the stage must not be edited
 * while this holds its nodes.
 */
export const createStagePlayer = (
  stage: Stage,
  { settings: initialSettings, onFrame }: Options,
): StagePlayer => {
  let settings = initialSettings;
  let animation: StageAnimation | null = null;
  let stopped = false;
  let paused = false;
  let building = false;
  let rebuild = false;
  let frame = 0;
  let movable = "";
  let request = 0;
  let time = 0;
  let last: number | null = null;
  let sinceDraw = 0;

  const draw = () => {
    if (!animation) return;
    time %= animation.duration;
    animation.seek(time);
    stage.batchDraw();
    onFrame?.(time, animation.duration);
  };

  const build = async () => {
    if (building) {
      rebuild = true;
      return;
    }
    building = true;
    // The old one lets go first: both would hold the same nodes, and its
    // restore would undo what the new one set up (a dropped shadow cache).
    animation?.restore();
    animation = null;
    // At the density of the stage's own canvas, which is what is looked at.
    const canvas = stage.getLayers()[0]?.getCanvas();
    const built = await createStageAnimation(stage, settings, {
      glowCacheRatio: canvas?.getPixelRatio(),
    });
    building = false;
    if (stopped) {
      built.restore();
      return;
    }
    animation = built;
    movable = countMovable(stage);
    draw();
    if (rebuild) {
      rebuild = false;
      void build();
    }
  };

  const tick = (now: number) => {
    if (stopped) return;
    request = requestAnimationFrame(tick);
    const elapsed = last === null ? 0 : (now - last) / 1000;
    last = now;
    if (!animation) return;

    frame += 1;
    if (frame % RESCAN_EVERY === 0 && countMovable(stage) !== movable) {
      void build();
      return;
    }
    if (paused) return;
    // A tab that was in the background comes back with one long frame.
    time += Math.min(elapsed, 0.25);
    // A fast display asks for frames twice as often as the clip has them:
    // every frame repaints the whole stage, so the extra ones are skipped.
    sinceDraw += elapsed;
    if (sinceDraw < MIN_FRAME_SECONDS) return;
    sinceDraw = 0;
    draw();
  };

  void build();
  request = requestAnimationFrame(tick);

  return {
    setPaused: (next) => {
      paused = next;
    },
    seek: (next) => {
      time = Math.max(0, next);
      draw();
    },
    setSettings: (next) => {
      settings = next;
      void build();
    },
    stop: () => {
      if (stopped) return;
      stopped = true;
      cancelAnimationFrame(request);
      animation?.restore();
      animation = null;
    },
  };
};
