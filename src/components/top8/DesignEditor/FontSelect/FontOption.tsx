import { memo, useEffect, useRef, useState } from "react";
import cn from "classnames";

import { DropDownItem } from "@/components/shared/DropDownSelect/DropDownSelect";
import { getFont } from "@/utils/fonts/fontLoader";
import {
  isPreviewReady,
  loadPreviewFont,
  previewFamily,
} from "@/utils/fonts/previewFont";
import { onceNearViewport } from "@/utils/nearViewport";

import styles from "./FontOption.module.scss";

// After this long a font's name is shown in the app's own font.
const MAX_WAIT_MS = 1500;

type Props = {
  option: DropDownItem<string>;
};

type Status = "waiting" | "ready" | "plain";

/**
 * A font's name drawn in the font. Its preview is fetched only once the row is
 * near the visible part of the list, and the row keeps its place empty until
 * then, so the name appears once and never changes font in front of the user.
 */
export const FontOption = memo(({ option }: Props) => {
  const ref = useRef<HTMLSpanElement>(null);
  const fontFamily = option.value;
  // Not subscribed to: the options are made again when the fonts change.
  // Fonts with no id are the user's own, already loaded under their name.
  const font = getFont(fontFamily);
  const fontId = font?.id;
  const [status, setStatus] = useState<Status>(() =>
    !fontId || isPreviewReady(fontId) ? "ready" : "waiting",
  );

  useEffect(() => {
    const row = ref.current;
    const list = row?.closest('[role="listbox"]');
    if (!fontId || !row || !list || isPreviewReady(fontId)) {
      setStatus("ready");
      return;
    }
    setStatus("waiting");

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const settle = (next: Status) => {
      if (cancelled) return;
      clearTimeout(timer);
      // A font that arrives after its name was shown waits for the next
      // time the list is opened.
      setStatus((prev) => (prev === "waiting" ? next : prev));
    };

    const stopWaiting = onceNearViewport(row, list, () => {
      timer = setTimeout(() => settle("plain"), MAX_WAIT_MS);
      loadPreviewFont(fontId, getFont(fontFamily)?.weights ?? []).then(
        () => settle("ready"),
        () => settle("plain"),
      );
    });

    return () => {
      cancelled = true;
      clearTimeout(timer);
      stopWaiting();
    };
  }, [fontId, fontFamily]);

  const family = fontId ? previewFamily(fontId) : fontFamily;

  return (
    <span
      ref={ref}
      className={cn(styles.fontOption, {
        [styles.waiting]: status === "waiting",
      })}
      style={
        status === "ready"
          ? { fontFamily: `"${family}", sans-serif` }
          : undefined
      }
    >
      <span className={styles.name}>{option.display}</span>
      {font?.japanese && (
        <span className={styles.tag} lang="ja">
          日本語
        </span>
      )}
    </span>
  );
});

FontOption.displayName = "FontOption";
