import { create } from "zustand";

interface AnimationState {
  /** Whether the animation preview is open over the editor. */
  previewing: boolean;
  setPreviewing: (previewing: boolean) => void;
  /** Whether the video export's modal is open. Here, not in the export
   *  panel, so the preview can open it too. */
  exportingVideo: boolean;
  setExportingVideo: (exportingVideo: boolean) => void;
}

/** What is open of the ranker's animation: its preview and its export. Not
 *  persisted: the editor opens on a still. */
export const useAnimationStore = create<AnimationState>()((set) => ({
  previewing: false,
  setPreviewing: (previewing) => set({ previewing }),
  exportingVideo: false,
  setExportingVideo: (exportingVideo) => set({ exportingVideo }),
}));
