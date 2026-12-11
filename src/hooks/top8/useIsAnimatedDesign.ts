import { useAnimationAvailable } from "@/hooks/top8/useAnimationAvailable";
import { useCanvasStore } from "@/store/canvasStore";
import { hasLoopMotion } from "@/utils/top8/animation/motionNode";

/**
 * Whether the design on the canvas is an animated template: one that gives
 * some of its elements a `motion`. Only those can be played and exported as
 * a video; every other design is a still. False while the feature is off,
 * and on a phone.
 */
export const useIsAnimatedDesign = (): boolean => {
  const enabled = useAnimationAvailable();
  const animated = useCanvasStore((state) => hasLoopMotion(state.design));
  return enabled && animated;
};
