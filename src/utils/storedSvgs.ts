import { PREF_KEYS } from "@/consts/prefKeys";
import { getDb } from "@/db/indexDB";
import { assetRepository } from "@/db/repository";
import { logWarning } from "@/utils/observability/log";
import { getPref, setPref } from "@/utils/prefs";
import { isSvgBlob, withSvgBlobSize } from "@/utils/svgSize";

/**
 * Gives the SVGs already in the image library a size, once per browser:
 * storing one does it from now on (`assetRepository.put`), and this covers
 * the ones stored before that. An image on screen keeps its old drawing
 * until it is loaded again.
 */
export const sizeStoredSvgs = async (): Promise<void> => {
  if (getPref(PREF_KEYS.STORED_SVGS_SIZED)) return;

  // A database that will not open is reported where it is opened; there is
  // nothing to size, and the next visit tries again.
  try {
    await getDb();
  } catch {
    return;
  }

  try {
    for (const asset of await assetRepository.getAll()) {
      if (!isSvgBlob(asset.data)) continue;
      const data = await withSvgBlobSize(asset.data);
      if (data !== asset.data) await assetRepository.put({ ...asset, data });
    }
    setPref(PREF_KEYS.STORED_SVGS_SIZED, "1");
  } catch (error) {
    // Tried again on the next visit.
    logWarning("stored svgs could not be sized", {
      area: "storage",
      error: error instanceof Error ? error.message : String(error),
    });
  }
};
