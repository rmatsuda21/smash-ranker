import type { CSSProperties } from "react";
import { LuCheck } from "react-icons/lu";
import cn from "classnames";

import { useFontPreview } from "@/hooks/useFontPreview";
import type { Font } from "@/store/fontStore";

import styles from "./FontPicker.module.scss";

// Rows scrolled past faster than this ask for nothing.
const PREVIEW_DELAY_MS = 80;

type Props = {
  id: string;
  font: Font;
  style: CSSProperties;
  selected: boolean;
  active: boolean;
  position: number;
  total: number;
  onPick: () => void;
};

export const FontRow = ({
  id,
  font,
  style,
  selected,
  active,
  position,
  total,
  onPick,
}: Props) => {
  const preview = useFontPreview(font, PREVIEW_DELAY_MS);

  return (
    <div
      id={id}
      className={cn(styles.row, { [styles.active]: active })}
      style={style}
      role="option"
      aria-selected={selected}
      aria-setsize={total}
      aria-posinset={position}
      // Keeps the focus, and with it the arrow keys, in the search field.
      onMouseDown={(e) => e.preventDefault()}
      onClick={onPick}
      title={font.fontFamily}
    >
      <span
        className={cn(styles.name, { [styles.waiting]: preview.waiting })}
        style={preview.style}
      >
        {font.fontFamily}
      </span>
      {font.japanese && (
        <span className={styles.tag} lang="ja">
          日本語
        </span>
      )}
      {selected && <LuCheck className={styles.check} aria-hidden />}
    </div>
  );
};
