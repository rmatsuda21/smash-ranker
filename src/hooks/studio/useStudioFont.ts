import { useEffect, useMemo, useState } from "react";

import type { Design } from "@/types/top8/Design";
import { collectDesignFontWeights } from "@/utils/fonts/designWeights";
import { isLoaded, loadFamily } from "@/utils/fonts/fontLoader";
import { collectCharacters } from "@/utils/fonts/graphicText";
import type { PreviewData } from "@/utils/studio/previewData";

/**
 * The font the studio's stages draw with: `font` once it and the weights the
 * design asks for have loaded, and the one drawn before until then, so text
 * is never measured with a fallback's metrics. `null` before the first load.
 */
export const useStudioFont = (
  font: string,
  design: Design,
  data: PreviewData,
): string | null => {
  const weights = useMemo(() => collectDesignFontWeights(design), [design]);
  const characters = useMemo(
    () => collectCharacters(design, data),
    [design, data],
  );
  const weightsKey = weights.join(",");
  const [displayed, setDisplayed] = useState<string | null>(() =>
    isLoaded(font) ? font : null,
  );

  useEffect(() => {
    let cancelled = false;
    // A font that fails to load is still shown, in the browser's fallback.
    const show = () => {
      if (!cancelled) setDisplayed(font);
    };
    loadFamily(font, weights, characters).then(show, show);
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- weightsKey stands for weights
  }, [font, weightsKey, characters]);

  return displayed;
};
