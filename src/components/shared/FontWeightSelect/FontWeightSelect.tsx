import { useLingui as useLinguiMacro } from "@lingui/react/macro";
import { useLingui } from "@lingui/react";
import cn from "classnames";

import {
  DropDownSelect,
  type DropDownItem,
} from "@/components/shared/DropDownSelect/DropDownSelect";
import { FONT_WEIGHT_LABELS } from "@/consts/fontWeights";
import { useFontStore } from "@/store/fontStore";
import { fontStack, getFont, loadFamily } from "@/utils/fonts/fontLoader";
import { pickClosestWeight } from "@/utils/fonts/weightFallback";

import styles from "./FontWeightSelect.module.scss";

type Props = {
  fontFamily: string;
  /** The weight the user asked for, or `null` for the template's. */
  value: number | null;
  /** What the template asks for: several when its texts differ. */
  templateWeights: number[];
  onChange: (weight: number | null) => void;
  /** Names the control for screen readers. */
  label: string;
  className?: string;
};

/**
 * Picks a weight out of the ones the font ships, by name and number, each
 * shown in the font. A weight the font does not have is never offered; one
 * asked for in another font shows as the closest this one has, which is what
 * is drawn. A font with a single weight has nothing to pick, and gets no
 * control.
 */
export const FontWeightSelect = ({
  fontFamily,
  value,
  templateWeights,
  onChange,
  label,
  className,
}: Props) => {
  const { _ } = useLingui();
  const { t } = useLinguiMacro();
  // Unknown until the catalog is in.
  const shipped = useFontStore(() => getFont(fontFamily)?.weights);

  if (shipped?.length === 1) return null;

  const nameOf = (weight: number) =>
    FONT_WEIGHT_LABELS[weight] ? _(FONT_WEIGHT_LABELS[weight]) : String(weight);
  const snap = (weight: number) =>
    shipped ? pickClosestWeight(weight, shipped) : weight;

  const drawnByTemplate = [...new Set(templateWeights.map(snap))];
  const templateName =
    drawnByTemplate.length > 1 ? t`Mixed` : nameOf(drawnByTemplate[0] ?? 400);
  const drawn = value === null ? null : snap(value);

  const options: DropDownItem<number | null>[] = [
    { id: "template", value: null, display: templateName },
    ...(shipped ?? (drawn === null ? [] : [drawn])).map((weight) => ({
      id: String(weight),
      value: weight,
      display: nameOf(weight),
    })),
  ];

  const shownName = drawn === null ? templateName : nameOf(drawn);
  const substituted = value !== null && drawn !== null && value !== drawn;
  const wanted = value === null ? "" : nameOf(value);

  return (
    <div
      className={cn(
        styles.weight,
        { [styles.custom]: value !== null },
        className,
      )}
      title={
        substituted
          ? t`Set to ${wanted}. The closest in this font is ${shownName}.`
          : undefined
      }
    >
      <DropDownSelect
        aria-label={`${label}: ${shownName}`}
        options={options}
        selectedValue={drawn}
        onChange={onChange}
        disabled={!shipped}
        menuWidth={220}
        // For the samples, which also makes picking one instant.
        onOpen={() => {
          loadFamily(fontFamily).catch(() => {
            /* reported by the loader; the samples fall back */
          });
        }}
        renderOption={(option) =>
          option.value === null ? (
            <>
              <span className={styles.name}>{t`Template's weight`}</span>
              <span className={styles.number}>{option.display}</span>
            </>
          ) : (
            <>
              <span
                className={styles.sample}
                style={{
                  fontFamily: fontStack(fontFamily),
                  fontWeight: option.value,
                }}
                aria-hidden
              >
                Aa
              </span>
              <span className={styles.name}>{option.display}</span>
              {option.display !== String(option.value) && (
                <span className={styles.number}>{option.value}</span>
              )}
            </>
          )
        }
      />
    </div>
  );
};
