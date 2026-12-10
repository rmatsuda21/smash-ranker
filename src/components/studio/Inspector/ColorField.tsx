import cn from "classnames";
import { Trans } from "@lingui/react/macro";

import { ColorInput } from "@/components/shared/ColorInput/ColorInput";
import type { Design } from "@/types/top8/Design";
import { resolveColor } from "@/utils/top8/resolveColor";

import styles from "./Inspector.module.scss";

type Props = {
  label: React.ReactNode;
  /** A palette key or a color. */
  value: string | undefined;
  palette: Design["colorPalette"];
  onChange: (value: string) => void;
};

/**
 * A color that is one of the template's palette colors or its own. A
 * palette color is what someone using the template can change in the
 * Ranker, so those come first.
 */
export const ColorField = ({ label, value, palette, onChange }: Props) => {
  const entries = Object.entries(palette ?? {});
  const resolved = resolveColor(value, palette) ?? "#ffffff";
  const usesPalette = value !== undefined && palette?.[value] !== undefined;

  return (
    <div className={styles.colorField}>
      <span className={styles.fieldLabel}>{label}</span>
      <div className={styles.swatches}>
        {entries.map(([key, entry]) => (
          <button
            key={key}
            type="button"
            className={cn(styles.swatch, { [styles.picked]: value === key })}
            style={{ backgroundColor: entry.color }}
            title={entry.name}
            aria-label={entry.name}
            aria-pressed={value === key}
            onClick={() => onChange(key)}
          />
        ))}
        <ColorInput
          className={cn(styles.custom, { [styles.picked]: !usesPalette })}
          color={resolved}
          onChange={onChange}
        />
      </div>
      <span className={styles.hint}>
        {usesPalette ? (
          <Trans>Palette color: {palette?.[value]?.name}</Trans>
        ) : (
          <Trans>Its own color</Trans>
        )}
      </span>
    </div>
  );
};
