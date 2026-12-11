import { createContext, useContext } from "react";

export type FeatureFlagKey =
  | "thumbnail-enabled"
  | "results-enabled"
  | "recap-enabled"
  | "rivals2-enabled"
  | "studio-enabled"
  | "animation-enabled";
export type FeatureFlags = Record<FeatureFlagKey, boolean>;

export const DEFAULT_FLAGS: FeatureFlags = {
  "thumbnail-enabled": import.meta.env.DEV,
  "results-enabled": import.meta.env.DEV,
  "recap-enabled": import.meta.env.DEV,
  "rivals2-enabled": import.meta.env.DEV,
  "studio-enabled": import.meta.env.DEV,
  "animation-enabled": import.meta.env.DEV,
};

export const FlagsContext = createContext<FeatureFlags>(DEFAULT_FLAGS);
export const FlagsLoadingContext = createContext<boolean>(false);

// Where a flag's value on screen came from: the server's answer this visit,
// what this browser remembered from an earlier one, or the built-in default.
export type FlagSource = "server" | "remembered" | "default";

// What the developer panel shows about the flags, beyond their values.
export type FlagsDebug = {
  sources: Record<FeatureFlagKey, FlagSource>;
  // Whether the server accepted this login's token and evaluated the flags
  // for that start.gg user; null when nobody is logged in or no answer has
  // come yet.
  identified: boolean | null;
};

const DEFAULT_SOURCES = Object.fromEntries(
  Object.keys(DEFAULT_FLAGS).map((key) => [key, "default"]),
) as Record<FeatureFlagKey, FlagSource>;

export const FlagsDebugContext = createContext<FlagsDebug>({
  sources: DEFAULT_SOURCES,
  identified: null,
});

export const useFeatureFlag = (key: FeatureFlagKey): boolean => {
  const flags = useContext(FlagsContext);
  return Boolean(flags[key]);
};

export const useFeatureFlags = (): FeatureFlags => {
  return useContext(FlagsContext);
};

export const useFeatureFlagsDebug = (): FlagsDebug => {
  return useContext(FlagsDebugContext);
};

export const useFeatureFlagsLoading = (): boolean => {
  return useContext(FlagsLoadingContext);
};
