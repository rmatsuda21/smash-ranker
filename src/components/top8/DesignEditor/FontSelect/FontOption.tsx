import { memo, useEffect, useRef, useState } from "react";
import cn from "classnames";

import { DropDownItem } from "@/components/shared/DropDownSelect/DropDownSelect";
import { useFontStore } from "@/store/fontStore";
import {
  isPreviewReady,
  loadPreviewFont,
  previewFamily,
} from "@/utils/fonts/previewFont";

import styles from "./FontOption.module.scss";

// Rows this close to the visible part of the list load ahead of the scroll.
const LOAD_MARGIN = "200px 0px";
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
  // Fonts with no id are the user's own, already loaded under their name.
  const fontId = useFontStore(
    (state) =>
      Array.from(state.fonts).find((f) => f.fontFamily === fontFamily)?.id,
  );
  const [status, setStatus] = useState<Status>(() =>
    !fontId || isPreviewReady(fontId) ? "ready" : "waiting",
  );

  useEffect(() => {
    const row = ref.current;
    if (!fontId || !row || isPreviewReady(fontId)) {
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

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        timer = setTimeout(() => settle("plain"), MAX_WAIT_MS);
        loadPreviewFont(fontId).then(
          () => settle("ready"),
          () => settle("plain"),
        );
      },
      { root: row.closest('[role="listbox"]'), rootMargin: LOAD_MARGIN },
    );
    observer.observe(row);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      observer.disconnect();
    };
  }, [fontId]);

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
    </span>
  );
});

FontOption.displayName = "FontOption";
