import { isMobile } from "@/utils/isMobile";

/**
 * Whether animated graphics are offered here at all: everywhere but on a
 * phone. Playing and encoding a clip is too heavy, and the preview too
 * cramped, to be worth having there, so on a phone an animated template is a
 * still like any other, with nothing about video on screen.
 */
export const useAnimationAvailable = (): boolean => !isMobile();
