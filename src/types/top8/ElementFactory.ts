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
    | "textWeights"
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
    /** Wraps every element in a group named after its id, so an editor can
     *  find where a nested element was drawn. */
    tagIds?: boolean;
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
