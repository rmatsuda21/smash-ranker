import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { getDeviceRenderProfile } from "@/utils/top8/renderProfile";
import { safeLocalStorage } from "@/utils/safeStorage";

export const PIXEL_RATIO_MIN = 0.5;
export const PIXEL_RATIO_MAX = 4;
export const PIXEL_RATIO_MAX_MOBILE = 2;
export const PIXEL_RATIO_STEP = 0.5;
export const PIXEL_RATIO_DEFAULT = 2;
/** Mobile gets its own setting, defaulting to design resolution: a 2× export
 *  of a 1920×1080 design costs ~33 MB per canvas, which is what pushes
 *  phones over their memory budget. 2× stays available as an opt-in. */
export const PIXEL_RATIO_DEFAULT_MOBILE = 1;

export const QUALITY_MIN = 0.1;
export const QUALITY_MAX = 1;
export const QUALITY_STEP = 0.1;
/** 90% — high quality with mild compression. Aligned to QUALITY_STEP so
 *  the slider thumb lands on a snap point. */
export const QUALITY_DEFAULT = 0.9;

const clampNumber = (
  next: number,
  fallback: number,
  min: number,
  max: number,
): number => {
  if (!Number.isFinite(next)) return fallback;
  if (next < min) return min;
  if (next > max) return max;
  return next;
};

/** What the animated export was last made as. Values are checked against
 *  what is offered when they are read, not here. */
export interface AnimationExportSettings {
  /** null until one is picked: the first format the browser can make. */
  format: "mp4" | "webm" | "gif" | null;
  videoSide: number;
  gifSide: number;
  videoFps: number;
  gifFps: number;
}

interface ExportSettingsState {
  animation: AnimationExportSettings;
  setAnimation: (value: Partial<AnimationExportSettings>) => void;
  pixelRatio: number;
  mobilePixelRatio: number;
  quality: number;
  setPixelRatio: (value: number) => void;
  setMobilePixelRatio: (value: number) => void;
  setQuality: (value: number) => void;
}

export const useExportSettingsStore = create<ExportSettingsState>()(
  persist(
    (set, get) => ({
      animation: {
        format: null,
        videoSide: 1280,
        gifSide: 640,
        videoFps: 30,
        gifFps: 20,
      },
      setAnimation: (value) =>
        set({ animation: { ...get().animation, ...value } }),
      pixelRatio: PIXEL_RATIO_DEFAULT,
      mobilePixelRatio: PIXEL_RATIO_DEFAULT_MOBILE,
      quality: QUALITY_DEFAULT,
      setPixelRatio: (value) =>
        set({
          pixelRatio: clampNumber(
            value,
            get().pixelRatio,
            PIXEL_RATIO_MIN,
            PIXEL_RATIO_MAX,
          ),
        }),
      setMobilePixelRatio: (value) =>
        set({
          mobilePixelRatio: clampNumber(
            value,
            get().mobilePixelRatio,
            PIXEL_RATIO_MIN,
            PIXEL_RATIO_MAX_MOBILE,
          ),
        }),
      setQuality: (value) =>
        set({
          quality: clampNumber(value, get().quality, QUALITY_MIN, QUALITY_MAX),
        }),
    }),
    {
      name: "export-settings",
      version: 1,
      storage: createJSONStorage(() => safeLocalStorage),
      // Defensive: localStorage values can be corrupted or come from older
      // builds where defaults were nonsense (e.g. quality=2). Re-clamp on
      // rehydrate so persisted state is always valid.
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        state.pixelRatio = clampNumber(
          state.pixelRatio,
          PIXEL_RATIO_DEFAULT,
          PIXEL_RATIO_MIN,
          PIXEL_RATIO_MAX,
        );
        state.mobilePixelRatio = clampNumber(
          state.mobilePixelRatio,
          PIXEL_RATIO_DEFAULT_MOBILE,
          PIXEL_RATIO_MIN,
          PIXEL_RATIO_MAX_MOBILE,
        );
        state.quality = clampNumber(
          state.quality,
          QUALITY_DEFAULT,
          QUALITY_MIN,
          QUALITY_MAX,
        );
      },
    },
  ),
);

/** Export pixel ratio for the current device class, with its setter and
 *  upper bound. Desktop and mobile persist separate values. */
export const useExportPixelRatio = () => {
  const mobile = getDeviceRenderProfile().id === "mobile";
  const pixelRatio = useExportSettingsStore((s) =>
    mobile ? s.mobilePixelRatio : s.pixelRatio,
  );
  const setPixelRatio = useExportSettingsStore((s) =>
    mobile ? s.setMobilePixelRatio : s.setPixelRatio,
  );
  return {
    pixelRatio,
    setPixelRatio,
    maxPixelRatio: mobile ? PIXEL_RATIO_MAX_MOBILE : PIXEL_RATIO_MAX,
  };
};
