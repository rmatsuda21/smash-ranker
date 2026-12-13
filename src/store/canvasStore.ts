import { create } from "zustand";
import { setTeamLayout, type TeamLayout } from "@/utils/top8/teamLayout";
import isEqual from "lodash/isEqual";
import { createJSONStorage, devtools, persist } from "zustand/middleware";
import { Stage } from "konva/lib/Stage";

import {
  AnimationSettings,
  ElementConfig,
  Design,
  PlayerDesign,
} from "@/types/top8/Design";
import type { GradientColorStop } from "@/types/top8/Gradient";
import { kagaribiDesign } from "@/designs/kagaribi";
import { useHistoryStore, registerHistoryScope } from "@/store/historyStore";
import { useFontStore } from "@/store/fontStore";
import { loadFamily } from "@/utils/fonts/fontLoader";
import { collectDesignFontWeights } from "@/utils/fonts/designWeights";
import { resizePlayerSlots } from "@/utils/top8/playerCount";
import { safeLocalStorage } from "@/utils/safeStorage";
import { clampCharacterScale } from "@/consts/top8/characterScale";
import { withEditableGradients } from "@/utils/top8/editableGradients";
import { setTextColor, type TextColorTarget } from "@/utils/top8/textColor";

const DEFAULT_FONT = "Dela Gothic One";

interface CanvasState {
  design: Design;
  font: string;
  stageRef: Stage | null;
  editable: boolean;
}

export type CanvasAction =
  /** A whole design, as a template load gives it, with the font it is
   *  drawn in when that changes too. */
  | { type: "SET_DESIGN"; payload: Design; font?: string }
  | { type: "SET_STAGE_REF"; payload: Stage | null }
  | { type: "ADD_TOURNAMENT_ELEMENT"; payload: ElementConfig }
  | {
      type: "EDIT_TOURNAMENT_ELEMENT";
      payload: { index: number; element: ElementConfig };
    }
  | {
      type: "UPDATE_PLAYER_CONFIG";
      payload: { index: number; config: Partial<PlayerDesign> };
    }
  | { type: "UPDATE_BASE_PLAYER_CONFIG"; payload: Partial<PlayerDesign> }
  | {
      type: "UPDATE_BASE_ELEMENT_CONFIG";
      payload: { index: number; element: ElementConfig };
    }
  | { type: "SET_EDITABLE"; payload: boolean }
  | { type: "CLEAR_BACKGROUND_IMG" }
  | { type: "SET_BACKGROUND_IMG"; payload: string }
  | { type: "SET_BACKGROUND_IMAGE_DARKNESS"; payload: number }
  /** Every player's render size, as a multiple of the design's own. */
  | { type: "SET_CHARACTER_SCALE"; payload: number }
  /** Changes to how the graphic moves; `null` puts the defaults back. */
  | { type: "SET_ANIMATION"; payload: AnimationSettings | null }
  /** Cut character art at its card's edges. */
  | { type: "SET_CONTAIN_CHARACTERS"; payload: boolean }
  /** A team's players side by side, or one to a line. */
  | { type: "SET_TEAM_LAYOUT"; payload: TeamLayout }
  | {
      type: "UPDATE_COLOR_PALETTE";
      payload: { id: string; value: { color: string; name: string } };
    }
  /** New stops for one of the design's editable gradients. `step` marks a
   *  change that is an undo step of its own (a stop added or removed) and
   *  not more of the drag before it. */
  | {
      type: "UPDATE_GRADIENT";
      payload: { id: string; colorStops: GradientColorStop[]; step?: boolean };
    }
  /** A text's own color, or `null` to hand it back to the design's. */
  | {
      type: "SET_TEXT_COLOR";
      payload: { target: TextColorTarget; color: string | null };
    }
  | {
      type: "UPDATE_TEXT_CONTENT";
      payload: { id: string; value: { text: string; name: string } };
    }
  | { type: "SET_FONT"; payload: string }
  /** Only for designs with `dynamicPlayerCount`; clamped to its range. */
  | { type: "SET_PLAYER_COUNT"; payload: number };

// Dragged and typed values: changes with the same key made soon after one
// another are one undo step. Everything else is a step of its own.
const getMergeKey = (action: CanvasAction): string | undefined => {
  switch (action.type) {
    case "SET_CHARACTER_SCALE":
    case "SET_BACKGROUND_IMAGE_DARKNESS":
      return action.type;
    case "SET_ANIMATION":
      // One step per setting dragged; a reset is its own.
      return action.payload
        ? `animation:${Object.keys(action.payload).join()}`
        : undefined;
    case "UPDATE_COLOR_PALETTE":
      return `color:${action.payload.id}`;
    case "UPDATE_GRADIENT":
      // A stop added or removed is not more of the drag before it.
      return action.payload.step ? undefined : `gradient:${action.payload.id}`;
    case "SET_TEXT_COLOR":
      // Handing the color back to the design is not more of a drag.
      return action.payload.color === null
        ? undefined
        : `textColor:${JSON.stringify(action.payload.target)}`;
    case "UPDATE_TEXT_CONTENT":
      return `text:${action.payload.id}`;
    default:
      return undefined;
  }
};

// What an undo step of this store keeps: the design and font from before
// and after it, by reference. Designs are never mutated, so a step shares
// everything it did not change with its neighbours.
type CanvasSnapshot = Pick<CanvasState, "design" | "font">;

const initialState: CanvasState = {
  design: kagaribiDesign,
  font: DEFAULT_FONT,
  stageRef: null,
  editable: false,
};

/** The design with new stops for one of its editable gradients; a gradient
 *  the design does not have is left alone. */
const setGradientStops = (
  design: Design,
  id: string,
  colorStops: GradientColorStop[],
): Design => {
  const gradient = design.gradientPalette?.[id];
  if (!gradient) return design;
  return {
    ...design,
    gradientPalette: {
      ...design.gradientPalette,
      [id]: { ...gradient, colorStops },
    },
  };
};

const canvasReducer = (
  state: CanvasState,
  action: CanvasAction,
): Partial<CanvasState> => {
  switch (action.type) {
    case "SET_DESIGN":
      return {
        design: withEditableGradients(action.payload),
        ...(action.font !== undefined && { font: action.font }),
      };
    case "SET_STAGE_REF":
      return { stageRef: action.payload };
    case "ADD_TOURNAMENT_ELEMENT":
      return {
        design: {
          ...state.design,
          tournament: {
            ...state.design.tournament,
            elements: [
              ...(state.design.tournament?.elements ?? []),
              action.payload,
            ],
          },
        },
      };
    case "EDIT_TOURNAMENT_ELEMENT":
      return {
        design: {
          ...state.design,
          tournament: {
            ...state.design.tournament,
            elements:
              state.design.tournament?.elements?.map((element, index) =>
                index === action.payload.index
                  ? action.payload.element
                  : element,
              ) ?? [],
          },
        },
      };
    case "UPDATE_PLAYER_CONFIG":
      return {
        design: {
          ...state.design,
          players: state.design.players.map((player, index) =>
            index === action.payload.index ? action.payload.config : player,
          ),
        },
      };
    case "UPDATE_BASE_PLAYER_CONFIG":
      return {
        design: {
          ...state.design,
          basePlayer: { ...state.design.basePlayer, ...action.payload },
        },
      };
    case "UPDATE_BASE_ELEMENT_CONFIG":
      return {
        design: {
          ...state.design,
          basePlayer: {
            ...state.design.basePlayer,
            elements: state.design.basePlayer.elements.map((element, index) =>
              index === action.payload.index ? action.payload.element : element,
            ),
          },
        },
      };
    case "SET_EDITABLE":
      return { editable: action.payload };
    case "CLEAR_BACKGROUND_IMG":
      return {
        design: {
          ...state.design,
          bgAssetId: undefined,
        },
      };
    case "SET_BACKGROUND_IMG":
      return {
        design: {
          ...state.design,
          bgAssetId: action.payload,
        },
      };
    case "SET_BACKGROUND_IMAGE_DARKNESS":
      return {
        design: {
          ...state.design,
          bgImageDarkness: Math.max(0, Math.min(1, action.payload)),
        },
      };
    case "SET_CHARACTER_SCALE":
      return {
        design: {
          ...state.design,
          characterScale: clampCharacterScale(action.payload),
        },
      };
    case "SET_ANIMATION":
      return {
        design: {
          ...state.design,
          animation: action.payload
            ? { ...state.design.animation, ...action.payload }
            : undefined,
        },
      };
    case "SET_CONTAIN_CHARACTERS":
      return {
        design: { ...state.design, containCharacters: action.payload },
      };
    case "SET_TEAM_LAYOUT":
      return { design: setTeamLayout(state.design, action.payload) };
    case "UPDATE_COLOR_PALETTE":
      return {
        design: {
          ...state.design,
          colorPalette: {
            ...state.design.colorPalette,
            [action.payload.id]: {
              ...state.design.colorPalette?.[action.payload.id],
              ...action.payload.value,
            },
          },
        },
      };
    case "UPDATE_GRADIENT":
      return {
        design: setGradientStops(
          state.design,
          action.payload.id,
          action.payload.colorStops,
        ),
      };
    case "SET_TEXT_COLOR":
      return {
        design: setTextColor(
          state.design,
          action.payload.target,
          action.payload.color,
        ),
      };
    case "UPDATE_TEXT_CONTENT":
      return {
        design: {
          ...state.design,
          textPalette: {
            ...state.design.textPalette,
            // Spread over the entry: it may hold the text's own color.
            [action.payload.id]: {
              ...state.design.textPalette?.[action.payload.id],
              ...action.payload.value,
            },
          },
        },
      };
    case "SET_FONT":
      return { font: action.payload };
    case "SET_PLAYER_COUNT":
      return { design: resizePlayerSlots(state.design, action.payload) };
    default:
      return state;
  }
};

interface CanvasStore extends CanvasState {
  /** Any change to the design or font is an undo step, whatever the action:
   *  a new action needs nothing to be undoable. `skipHistory` is for a
   *  change that is not the user's. */
  dispatch: (action: CanvasAction, skipHistory?: boolean) => void;
}

export const useCanvasStore = create<CanvasStore>()(
  devtools(
    persist(
      (set, get) => ({
        ...initialState,
        dispatch: (action: CanvasAction, skipHistory = false) => {
          const state = get();
          const next = canvasReducer(state, action);
          const design = next.design ?? state.design;
          const font = next.font ?? state.font;

          if (design !== state.design || font !== state.font) {
            // An action that changes nothing (the same color picked again,
            // a count already at its limit) is no step and no re-render.
            // Unchanged parts are the same objects, so this compares only
            // what the action rebuilt.
            if (font === state.font && isEqual(design, state.design)) return;

            if (!skipHistory) {
              const undoData: CanvasSnapshot = {
                design: state.design,
                font: state.font,
              };
              const redoData: CanvasSnapshot = { design, font };
              useHistoryStore.getState().record({
                scope: "canvas",
                type: action.type,
                mergeKey: getMergeKey(action),
                undoData,
                redoData,
              });
            }
          }

          set(next, false, action);
        },
      }),
      {
        name: "canvas-store",
        version: 4,
        storage: createJSONStorage(() => safeLocalStorage),
        partialize: (state) => ({
          design: state.design,
          font: state.font,
        }),
        migrate: (persisted, version) => {
          if (version < 2) {
            return { design: kagaribiDesign, font: DEFAULT_FONT };
          }

          if (!persisted || typeof persisted !== "object") {
            return { design: kagaribiDesign, font: DEFAULT_FONT };
          }

          const persistedAny = persisted as {
            design?: unknown;
            font?: unknown;
          };
          const design: any = persistedAny.design ?? {};

          if (
            !design?.canvasSize?.width ||
            !design?.canvasSize?.height ||
            typeof design?.canvasDisplayScale !== "number"
          ) {
            return { design: kagaribiDesign, font: DEFAULT_FONT };
          }

          // v2 → v3: force every returning user to the Kagaribi default font.
          // Existing font preferences lived in a cookie; this overwrite is
          // intentional so users currently seeing the default Kagaribi canvas
          // (rendered with the wrong font due to the original bug) get its
          // intended font on next load.
          const font =
            version < 3 || typeof persistedAny.font !== "string"
              ? DEFAULT_FONT
              : (persistedAny.font as string);

          // v3 → v4: the card fade of a design kept from before it could be
          // edited becomes an editable gradient.
          return { design: withEditableGradients(design as Design), font };
        },
        onRehydrateStorage: () => (state) => {
          if (state?.font) {
            useFontStore.setState({ selectedFont: state.font });
          }
        },
      },
    ),
  ),
);

// Undo and redo put a recorded design and font back as they were.
registerHistoryScope("canvas", (data, entry) => {
  const { design, font } = data as CanvasSnapshot;
  const fontChanged = font !== useCanvasStore.getState().font;

  useCanvasStore.setState({ design, font });

  if (fontChanged) {
    useFontStore
      .getState()
      .dispatch({ type: "SET_SELECTED_FONT", payload: font });
  }
  // A design from another template can draw in weights this one never
  // asked for.
  if (fontChanged || entry.type === "SET_DESIGN") {
    loadFamily(font, collectDesignFontWeights(design)).catch(() => {
      /* failure handled by the Canvas's own load gate */
    });
  }
});
