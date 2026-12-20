import { msg } from "@lingui/core/macro";
import type { MessageDescriptor } from "@lingui/core";

import type { ToolArtKind } from "@/components/home/ToolArt/ToolArt";
import type { Platform } from "@/consts/platforms";

export type ToolLandingText = {
  // The home page's drawing of the tool.
  art: ToolArtKind;
  title: MessageDescriptor;
  description: MessageDescriptor;
  // What happens from here, in order: the tool's panes in a few words each.
  steps: MessageDescriptor[];
  // The platforms the tool loads, in the order the screen names them.
  platforms: readonly Platform[];
};

// What each gated tool says about itself before it has a tournament. Kept
// here, outside the tools' own chunks, because `LoginGate` shows the same
// words to someone who is not logged in (and to search engines, which never
// are): the page a visitor lands on has to say what the tool is.
export const TOOL_LANDINGS = {
  predict: {
    art: "predict",
    title: msg`Predictions`,
    description: msg`Call the bracket before it's played: rank who you think places where, and share your picks.`,
    steps: [
      msg`Load a tournament`,
      msg`Drag entrants into your predicted order`,
      msg`Share the graphic, or invite friends to predict`,
    ],
    platforms: ["startgg", "challonge", "tonamel", "hivee"],
  },
  results: {
    art: "recap",
    title: msg`Tournament Recap`,
    description: msg`One player's run through an event as a shareable graphic: placement, record and every set they played.`,
    steps: [
      msg`Load an event`,
      msg`Pick a player`,
      msg`Share their run, set by set`,
    ],
    platforms: ["startgg", "hivee"],
  },
  thumbnail: {
    art: "thumbnail",
    title: msg`Thumbnail Maker`,
    description: msg`A video thumbnail for every set of an event: both players, their characters and the round, filled in for you.`,
    steps: [
      msg`Load an event`,
      msg`Pick the sets and a template`,
      msg`Save one thumbnail, or all of them as a zip`,
    ],
    platforms: ["startgg", "hivee"],
  },
} as const satisfies Record<string, ToolLandingText>;

export type ToolLandingId = keyof typeof TOOL_LANDINGS;
