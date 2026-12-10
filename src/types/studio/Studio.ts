import type { Design } from "@/types/top8/Design";

// The studio's three workspaces: the card every slot draws, where the slots
// sit, and what is around them.
export type StudioStep = "card" | "layout" | "backdrop";

// The three element lists of a design.
export type StudioLayer = "card" | "tournament" | "background";

// Made-up players a template is tried against.
export type StudioDataset = "sample" | "long" | "bare" | "crowded" | "doubles";

export type StudioSelection = { layer: StudioLayer; id: string };

// What undo and redo restore.
export type StudioSnapshot = { design: Design; font: string };

/** An element's box on the stage, in the coordinates of its layer. */
export type ElementBox = {
  x: number;
  y: number;
  width: number;
  height: number;
};
