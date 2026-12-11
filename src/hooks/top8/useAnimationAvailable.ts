import { useFeatureFlag } from "@/hooks/useFeatureFlags";
import { isMobile } from "@/utils/isMobile";

/**
 * Whether animated graphics are offered here at all: the feature is on and
 * this is not a phone. Playing and encoding a clip is too heavy, and the
 * preview too cramped, to be worth having there, so on a phone an animated
 * template is a still like any other, with nothing about video on screen.
 */
export const useAnimationAvailable = (): boolean => {
  const enabled = useFeatureFlag("animation-enabled");
  return enabled && !isMobile();
};
