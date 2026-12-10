import type { Design } from "@/types/top8/Design";

// A text someone using the template can reword in the Ranker keeps its
// words in the design's text palette, under a `textId` the element names.

export const newTextId = (textPalette: Design["textPalette"]) => {
  let id: string;
  do {
    id = `text-${Math.random().toString(36).slice(2, 8)}`;
  } while (textPalette?.[id]);
  return id;
};

const collectTextIds = (value: unknown, found: Set<string>) => {
  if (Array.isArray(value)) {
    for (const item of value) collectTextIds(item, found);
  } else if (typeof value === "object" && value !== null) {
    for (const [key, item] of Object.entries(value)) {
      if (key === "textId" && typeof item === "string") found.add(item);
      else collectTextIds(item, found);
    }
  }
};

/**
 * The design without the text palette entries no element shows any more
 * (their text was removed, or made the template's own again): the Ranker
 * would list each as a text to edit that changes nothing.
 */
export const pruneTexts = (design: Design): Design => {
  const { textPalette } = design;
  if (!textPalette) return design;

  const used = new Set<string>();
  collectTextIds(
    [design.basePlayer, design.players, design.tournament, design.background],
    used,
  );
  const kept = Object.entries(textPalette).filter(([id]) => used.has(id));
  if (kept.length === Object.keys(textPalette).length) return design;

  return { ...design, textPalette: Object.fromEntries(kept) };
};
