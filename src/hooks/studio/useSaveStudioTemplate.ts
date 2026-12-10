import { useCallback, useState, type RefObject } from "react";
import type { Stage as KonvaStage } from "konva/lib/Stage";

import { templateRepository } from "@/db/repository";
import { useStudioStore } from "@/store/studioStore";
import { logError } from "@/utils/observability/log";
import { pruneGradients } from "@/utils/studio/gradients";
import { pruneTexts } from "@/utils/studio/texts";
import { requestPersistentStorage } from "@/utils/persistentStorage";
import { isQuotaError } from "@/utils/safeStorage";

export type SaveOutcome = "saved" | "full" | "failed";

// The picture the Ranker's template picker shows, about 480px wide.
const PREVIEW_WIDTH = 480;

const snapshot = (stage: KonvaStage | null): Promise<Blob | undefined> => {
  if (!stage || stage.width() === 0) return Promise.resolve(undefined);
  const canvas = stage.toCanvas({ pixelRatio: PREVIEW_WIDTH / stage.width() });
  return new Promise((resolve) =>
    canvas.toBlob((blob) => resolve(blob ?? undefined), "image/webp", 0.85),
  );
};

/**
 * Saves the studio's design as one of the user's templates, where the
 * Ranker's picker lists it under Saved. Saving again writes over the same
 * template.
 */
export const useSaveStudioTemplate = (
  previewRef: RefObject<KonvaStage | null>,
) => {
  const [saving, setSaving] = useState(false);

  const save = useCallback(async (): Promise<SaveOutcome> => {
    const { font, templateId, setTemplateId } = useStudioStore.getState();
    const design = pruneTexts(pruneGradients(useStudioStore.getState().design));
    const id = templateId ?? crypto.randomUUID();
    setSaving(true);
    try {
      const previewImage = await snapshot(previewRef.current);
      await templateRepository.put({
        id,
        name: design.name,
        design,
        font,
        previewImage,
      });
      setTemplateId(id);
      requestPersistentStorage();
      return "saved";
    } catch (error) {
      if (isQuotaError(error)) return "full";
      logError(error, { area: "studio", stage: "save_template" });
      return "failed";
    } finally {
      setSaving(false);
    }
  }, [previewRef]);

  return { save, saving };
};
