import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import type {
  StudioDataset,
  StudioLayer,
  StudioSelection,
  StudioSnapshot,
  StudioStep,
} from "@/types/studio/Studio";
import type { Design, ElementConfig, PlayerDesign } from "@/types/top8/Design";
import {
  isRecord,
  mergePersisted,
  safeLocalStorage,
} from "@/utils/safeStorage";
import {
  cloneElement,
  findElement,
  cardSlotOf,
  getLayerElements,
  mapElement,
  moveElement,
  patchElement,
  reorderElement,
  setLayerElements,
  shiftElement,
  withElementIds,
} from "@/utils/studio/elements";
import { STARTER_FONT, createStarterDesign } from "@/utils/studio/starter";

type State = StudioSnapshot & {
  /** The saved template this draft was saved as, to save over it. */
  templateId: string | null;
  step: StudioStep;
  selection: StudioSelection | null;
  /** The slot the card step shows the card in. */
  slot: number;
  dataset: StudioDataset;
  /** The draft has changes its saved template does not. */
  dirty: boolean;
  /** The inspector sections that are folded away. */
  folded: string[];
  past: StudioSnapshot[];
  future: StudioSnapshot[];
};

type Actions = {
  setStep: (step: StudioStep) => void;
  select: (selection: StudioSelection | null) => void;
  setSlot: (slot: number) => void;
  /** Gives a slot a card of its own (a copy of the shared one to start
   *  with), or hands it back to the shared card. */
  setOwnCard: (index: number, own: boolean) => void;
  setDataset: (dataset: StudioDataset) => void;
  /** The draft was saved as this template. */
  setTemplateId: (id: string) => void;
  // `key` names the kind of edit: edits with the same key within a second
  // (a drag, typing) are one undo step.
  editElement: (
    layer: StudioLayer,
    id: string,
    patch: Partial<ElementConfig>,
    key: string,
    /** A change to the rest of the design that belongs to the same step. */
    designPatch?: Partial<Design>,
  ) => void;
  addElement: (layer: StudioLayer, element: ElementConfig) => void;
  removeElement: (layer: StudioLayer, id: string) => void;
  duplicateElement: (layer: StudioLayer, id: string) => void;
  shiftElement: (layer: StudioLayer, id: string, direction: 1 | -1) => void;
  /** Puts an element inside a group, row or column, or (`null`) back at the
   *  top of its layer. */
  moveElement: (
    layer: StudioLayer,
    id: string,
    containerId: string | null,
  ) => void;
  /** Moves an element among its siblings, to just in front of another or
   *  just behind it. */
  reorderElement: (
    layer: StudioLayer,
    id: string,
    targetId: string,
    place: "front" | "behind",
  ) => void;
  toggleFolded: (id: string) => void;
  editSlot: (index: number, patch: Partial<PlayerDesign>, key: string) => void;
  editDesign: (patch: Partial<Design>, key: string) => void;
  setFont: (font: string) => void;
  /** Starts over from this design: a new draft, with an empty history. */
  /** Replaces the draft. `templateId` is the saved template it came from,
   *  which saving then writes over; without one, saving makes a new one. */
  load: (design: Design, font: string, templateId?: string) => void;
  undo: () => void;
  redo: () => void;
};

const MAX_HISTORY = 60;
const MERGE_WINDOW_MS = 1000;

// The last recorded edit, to merge a burst of the same edit into one step.
let lastEdit = { key: "", at: 0 };

const snapshot = (state: State): StudioSnapshot => ({
  design: state.design,
  font: state.font,
});

const isDesign = (value: unknown): boolean =>
  isRecord(value) &&
  isRecord(value.canvasSize) &&
  isRecord(value.basePlayer) &&
  Array.isArray(value.basePlayer.elements) &&
  Array.isArray(value.players) &&
  isRecord(value.background) &&
  Array.isArray(value.background.elements) &&
  isRecord(value.tournament) &&
  Array.isArray(value.tournament.elements);

const STEPS: StudioStep[] = ["card", "layout", "backdrop"];
const DATASETS: StudioDataset[] = [
  "sample",
  "long",
  "bare",
  "crowded",
  "doubles",
];

export const useStudioStore = create<State & Actions>()(
  persist(
    (set, get) => {
      // Records the state before a change. A change that leaves the design
      // and font as they were is dropped: no step, no re-render.
      const commit = (next: Partial<StudioSnapshot>, key: string) => {
        const state = get();
        const design = next.design ?? state.design;
        const font = next.font ?? state.font;
        if (design === state.design && font === state.font) return;

        const now = Date.now();
        const merges =
          key !== "" &&
          key === lastEdit.key &&
          now - lastEdit.at < MERGE_WINDOW_MS &&
          state.past.length > 0;
        lastEdit = { key, at: now };

        set({
          design,
          font,
          dirty: true,
          past: merges
            ? state.past
            : [...state.past, snapshot(state)].slice(-MAX_HISTORY),
          future: [],
        });
      };

      const changeLayer = (
        layer: StudioLayer,
        change: (elements: ElementConfig[]) => ElementConfig[],
        key: string,
        designPatch?: Partial<Design>,
      ) => {
        const { design, slot } = get();
        // The card layer is the shown slot's own card when it has one.
        const cardSlot = cardSlotOf(design, slot);
        const elements = getLayerElements(design, layer, cardSlot);
        const next = change(elements);
        if (next === elements && !designPatch) return;
        commit(
          {
            design: setLayerElements(
              designPatch ? { ...design, ...designPatch } : design,
              layer,
              next,
              cardSlot,
            ),
          },
          key === "" ? "" : `${cardSlot ?? "shared"}:${key}`,
        );
      };

      return {
        design: createStarterDesign(),
        font: STARTER_FONT,
        templateId: null,
        step: "card",
        selection: null,
        slot: 0,
        dataset: "sample",
        dirty: false,
        folded: [],
        past: [],
        future: [],

        toggleFolded: (id) =>
          set(({ folded }) => ({
            folded: folded.includes(id)
              ? folded.filter((other) => other !== id)
              : [...folded, id],
          })),

        reorderElement: (layer, id, targetId, place) =>
          changeLayer(
            layer,
            (elements) => reorderElement(elements, id, targetId, place),
            "",
          ),

        setStep: (step) => set({ step, selection: null }),
        select: (selection) => set({ selection }),
        setSlot: (slot) => {
          const state = get();
          // A selected card part belongs to the card that was being edited.
          const sameCard =
            cardSlotOf(state.design, slot) ===
            cardSlotOf(state.design, state.slot);
          set(
            sameCard || state.selection?.layer !== "card"
              ? { slot }
              : { slot, selection: null },
          );
        },

        setOwnCard: (index, own) => {
          const { design, selection } = get();
          const current = design.players[index];
          if (!current || Boolean(current.elements) === own) return;
          let next: Partial<PlayerDesign>;
          if (own) {
            // Starts as the shared card; the two part ways from here.
            next = { ...current, elements: design.basePlayer.elements };
          } else {
            // The card's own size goes with it: the shared card is laid out
            // for the shared size.
            next = { ...current };
            delete next.elements;
            delete next.size;
          }
          commit(
            {
              design: {
                ...design,
                players: design.players.map((slot, i) =>
                  i === index ? next : slot,
                ),
              },
            },
            "",
          );
          if (selection?.layer === "card") set({ selection: null });
        },
        setDataset: (dataset) => set({ dataset }),
        setTemplateId: (templateId) => set({ templateId, dirty: false }),

        editElement: (layer, id, patch, key, designPatch) =>
          changeLayer(
            layer,
            (elements) => patchElement(elements, id, patch),
            // An edit with no key is a step of its own.
            key === "" ? "" : `${layer}:${id}:${key}`,
            designPatch,
          ),

        addElement: (layer, element) => {
          changeLayer(layer, (elements) => [...elements, element], "");
          if (element.id) set({ selection: { layer, id: element.id } });
        },

        removeElement: (layer, id) => {
          changeLayer(
            layer,
            (elements) => mapElement(elements, id, () => null),
            "",
          );
          const { selection } = get();
          if (selection?.layer === layer && selection.id === id) {
            set({ selection: null });
          }
        },

        duplicateElement: (layer, id) => {
          const state = get();
          const source = findElement(
            getLayerElements(
              state.design,
              layer,
              cardSlotOf(state.design, state.slot),
            ),
            id,
          );
          if (!source) return;
          const copy = cloneElement({
            ...source,
            position: {
              x: source.position.x + 20,
              y: source.position.y + 20,
            },
          } as ElementConfig);
          // Beside the original: among the same siblings, one step forward.
          let placed = false;
          const insertAfter = (elements: ElementConfig[]): ElementConfig[] => {
            const index = elements.findIndex((element) => element.id === id);
            if (index < 0) return elements;
            placed = true;
            return [
              ...elements.slice(0, index + 1),
              copy,
              ...elements.slice(index + 1),
            ];
          };
          changeLayer(
            layer,
            (elements) => {
              const top = insertAfter(elements);
              // A nested element's copy goes to the top of the layer.
              return placed ? top : [...elements, copy];
            },
            "",
          );
          if (copy.id) set({ selection: { layer, id: copy.id } });
        },

        shiftElement: (layer, id, direction) =>
          changeLayer(
            layer,
            (elements) => shiftElement(elements, id, direction),
            "",
          ),

        moveElement: (layer, id, containerId) =>
          changeLayer(
            layer,
            (elements) => moveElement(elements, id, containerId),
            "",
          ),

        editSlot: (index, patch, key) => {
          const { design } = get();
          if (!design.players[index]) return;
          commit(
            {
              design: {
                ...design,
                players: design.players.map((slot, i) =>
                  i === index ? { ...slot, ...patch } : slot,
                ),
              },
            },
            `slot:${index}:${key}`,
          );
        },

        editDesign: (patch, key) =>
          commit(
            { design: { ...get().design, ...patch } },
            key === "" ? "" : `design:${key}`,
          ),

        setFont: (font) => commit({ font }, ""),

        load: (design, font, templateId) => {
          lastEdit = { key: "", at: 0 };
          set({
            design: withElementIds(design),
            font,
            templateId: templateId ?? null,
            step: "card",
            selection: null,
            slot: 0,
            dirty: false,
            past: [],
            future: [],
          });
        },

        undo: () => {
          const state = get();
          const previous = state.past[state.past.length - 1];
          if (!previous) return;
          lastEdit = { key: "", at: 0 };
          set({
            ...previous,
            dirty: true,
            past: state.past.slice(0, -1),
            future: [snapshot(state), ...state.future],
          });
        },

        redo: () => {
          const state = get();
          const next = state.future[0];
          if (!next) return;
          lastEdit = { key: "", at: 0 };
          set({
            ...next,
            dirty: true,
            past: [...state.past, snapshot(state)],
            future: state.future.slice(1),
          });
        },
      };
    },
    {
      name: "template-studio",
      version: 1,
      storage: createJSONStorage(() => safeLocalStorage),
      merge: mergePersisted<State & Actions>({
        guards: {
          design: isDesign,
          font: (value) => typeof value === "string" && value !== "",
          templateId: (value) => value === null || typeof value === "string",
          step: (value) => STEPS.includes(value as StudioStep),
          dataset: (value) => DATASETS.includes(value as StudioDataset),
          dirty: (value) => typeof value === "boolean",
          folded: (value) =>
            Array.isArray(value) &&
            value.every((item) => typeof item === "string"),
        },
      }),
      // The draft, not the selection or the undo history.
      partialize: (state) => ({
        design: state.design,
        font: state.font,
        templateId: state.templateId,
        step: state.step,
        dataset: state.dataset,
        dirty: state.dirty,
        folded: state.folded,
      }),
    },
  ),
);

// A draft kept from before a list of elements was given ids (a slot's own
// card) gets them now. The stored draft is read synchronously, so it is
// already in the store here.
useStudioStore.setState((state) => ({ design: withElementIds(state.design) }));

/** The element the selection names, if it is still there. */
export const selectSelectedElement = (
  state: State,
): ElementConfig | undefined =>
  state.selection
    ? findElement(
        getLayerElements(
          state.design,
          state.selection.layer,
          cardSlotOf(state.design, state.slot),
        ),
        state.selection.id,
      )
    : undefined;
