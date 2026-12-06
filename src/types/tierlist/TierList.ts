import { RenderStyleId } from "@/types/Game";

export type TierCharacter = {
  instanceId: string;
  characterId: string;
  alt: number;
};

export type Tier = {
  id: string;
  name: string;
  color: string;
  characterIds: string[];
};

// "main" is the standard render; the rest are the other render styles, each
// offered only for a game that has it.
export type ImageDisplayMode =
  "stock" | "main" | Exclude<RenderStyleId, "standard">;

export type TierListLayout = "side" | "top" | "fancy";

export type LabelFont = {
  family: string;
  size: number;
  weight: number;
};

export type TitleAlign = "left" | "center" | "right";
