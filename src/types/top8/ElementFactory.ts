import { type Design, type ElementConfig } from "@/types/top8/Design";
import { PlayerInfo } from "@/types/top8/Player";
import { TournamentInfo } from "@/types/top8/Tournament";

export interface ElementFactoryContext {
  perfectDraw?: boolean;
  fontFamily?: string;
  player?: PlayerInfo;
  tournament?: TournamentInfo;
  design?: Pick<
    Design,
    | "colorPalette"
    | "textPalette"
    | "gradientPalette"
    | "textColors"
    | "bgAssetId"
    | "bgImageDarkness"
    | "characterScale"
    | "containCharacters"
  >;
  containerSize?: { width: number; height: number };
  onElementSelect?: () => void;
  options?: {
    editable?: boolean;
    disableSelectable?: boolean;
  };
}

export type ElementCreator<T extends ElementConfig = ElementConfig> = ({
  element,
  index,
  context,
}: {
  element: T;
  index: number;
  context: ElementFactoryContext;
}) => React.ReactNode;
