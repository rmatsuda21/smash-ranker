import { useFeatureFlag } from "@/hooks/useFeatureFlags";
import { useCanvasStore } from "@/store/canvasStore";
import { hasLoopMotion } from "@/utils/top8/animation/motionNode";

/**
 * Whether the design on the canvas is an animated template: one that gives
 * some of its elements a `motion`. Only those can be played and exported as
 * a video; every other design is a still. False while the feature is off.
 */
export const useIsAnimatedDesign = (): boolean => {
  const enabled = useFeatureFlag("animation-enabled");
  const animated = useCanvasStore((state) => hasLoopMotion(state.design));
  return enabled && animated;
};
