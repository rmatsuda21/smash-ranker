import { msg } from "@lingui/core/macro";
import { useLingui } from "@lingui/react";

import { useToast } from "@/components/Toast";
import { DBAsset } from "@/types/Repository";
import { logEvent, logWarning } from "@/utils/observability/log";
import { isQuotaError } from "@/utils/safeStorage";

const MB = 1024 * 1024;
const MAX_ASSET_MB = 2;
// Formats that can hold an animation (a GIF as a player's image, played in
// the animated export) are far bigger than a still: two megabytes is a few
// seconds of a small GIF.
const MAX_ANIMATED_ASSET_MB = 10;
const ANIMATED_TYPES = new Set(["image/gif", "image/webp", "image/apng"]);

const maxMegabytes = (file: File): number =>
  ANIMATED_TYPES.has(file.type) ? MAX_ANIMATED_ASSET_MB : MAX_ASSET_MB;

type UploadAsset = (asset: Omit<DBAsset, "id" | "src">) => Promise<string>;

// Validates and stores picked or dropped image files. Resolves to the srcs
// of the assets that were stored, in order.
export const useAssetUpload = (uploadAsset: UploadAsset) => {
  const { _ } = useLingui();
  const { showToast } = useToast();

  return async (files?: File[]): Promise<string[]> => {
    const srcs: string[] = [];

    for (const file of files ?? []) {
      if (!file.type.startsWith("image/")) continue;

      const limit = maxMegabytes(file);
      if (file.size > limit * MB) {
        showToast(_(msg`${file.name} is too large! (Max ${limit}MB)`), {
          variant: "error",
        });
        logEvent("custom_asset_upload_fail", {
          failure_kind: "too_large",
          mime_type: file.type || "unknown",
          size_kb: Math.round(file.size / 1024),
        });
        continue;
      }

      let src: string;
      try {
        src = await uploadAsset({
          fileName: file.name,
          data: new Blob([file], { type: file.type }),
          date: new Date(),
        });
      } catch (error) {
        logWarning("image upload failed", {
          area: "storage",
          error: error instanceof Error ? error.message : String(error),
          size_kb: Math.round(file.size / 1024),
          ...(isQuotaError(error) && { failure_kind: "quota" }),
        });
        showToast(
          isQuotaError(error)
            ? _(
                msg`Storage for Smash Ranker is full in this browser. Remove some saved images, fonts or templates and try again.`,
              )
            : _(msg`Couldn't save ${file.name}. Try again.`),
          { variant: "error" },
        );
        // Nothing after this one would fit either.
        if (isQuotaError(error)) break;
        continue;
      }
      srcs.push(src);

      logEvent(
        "custom_asset_upload",
        {
          mime_type: file.type || "unknown",
          size_kb: Math.round(file.size / 1024),
        },
        { set: { has_uploaded_custom_asset: true } },
      );
    }

    return srcs;
  };
};
