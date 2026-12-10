import { useEffect, useMemo, useRef, useState } from "react";
import { msg } from "@lingui/core/macro";
import { useLingui } from "@lingui/react";
import { Trans } from "@lingui/react/macro";

import { Checkbox } from "@/components/shared/Checkbox/Checkbox";
import { RadioGroup } from "@/components/shared/RadioGroup/RadioGroup";
import { GradientEditor } from "@/components/top8/DesignEditor/GradientEditor/GradientEditor";
import { FieldRow } from "@/components/top8/EditorForm/EditorForm";
import type { Design } from "@/types/top8/Design";
import type { GradientColorStop, GradientConfig } from "@/types/top8/Gradient";
import {
  linkedGradient,
  literalStops,
  newGradientId,
  withGradientKind,
  type GradientKind,
} from "@/utils/studio/gradients";
import { prepareEditedStops } from "@/utils/top8/gradientStops";

import { NumberField } from "./NumberField";
import styles from "./Inspector.module.scss";

type Props = {
  fill: GradientConfig;
  /** What the gradient is called in the Ranker when it can be edited there. */
  name: string;
  /** The Ranker's group for it: a player card's gradient, or none. */
  group?: string;
  palette: Design["colorPalette"];
  gradientPalette: Design["gradientPalette"];
  /** Writes the fill; `design` goes into the same undo step. */
  onFill: (fill: GradientConfig, key: string, design?: Partial<Design>) => void;
  /** Writes the design alone: the stops of a gradient kept in its palette. */
  onDesign: (patch: Partial<Design>, key: string) => void;
};

/**
 * A gradient fill: its stops on a bar, its kind and angle, and whether
 * someone using the template can change it in the Ranker.
 */
export const GradientField = ({
  fill,
  name,
  group,
  palette,
  gradientPalette,
  onFill,
  onDesign,
}: Props) => {
  const { _ } = useLingui();
  const entry = linkedGradient(fill, gradientPalette);
  const stored = entry ? entry.colorStops : fill.colorStops;
  const shown = useMemo(() => literalStops(stored, palette), [stored, palette]);

  // The bar works on its own copy, in the order the stops were added, so a
  // stop dragged past another stays the selected one; a fill's own stops
  // are stored sorted, which is how they are drawn.
  const [draft, setDraft] = useState(shown);
  const sentRef = useRef<GradientColorStop[] | null>(null);
  useEffect(() => {
    // Changed from outside: an undo, or the switch below.
    if (stored !== sentRef.current) setDraft(shown);
  }, [stored, shown]);

  const writeStops = (next: GradientColorStop[], step: boolean) => {
    setDraft(next);
    const key = step ? "" : "gradient";
    if (entry && fill.paletteId) {
      sentRef.current = next;
      onDesign(
        {
          gradientPalette: {
            ...gradientPalette,
            [fill.paletteId]: { ...entry, colorStops: next },
          },
        },
        step ? "" : `gradient:${fill.paletteId}`,
      );
    } else {
      const sorted = prepareEditedStops(next);
      sentRef.current = sorted;
      onFill({ ...fill, colorStops: sorted }, key);
    }
  };

  const setShared = (shared: boolean) => {
    if (shared) {
      const id = newGradientId(gradientPalette);
      onFill({ ...fill, colorStops: shown, paletteId: id }, "", {
        gradientPalette: {
          ...gradientPalette,
          [id]: { name, ...(group ? { group } : {}), colorStops: shown },
        },
      });
    } else {
      // The entry stays for any other shape that draws it; one nothing
      // draws is left out when the template is saved.
      const own = { ...fill, colorStops: prepareEditedStops(shown) };
      delete own.paletteId;
      onFill(own, "");
    }
  };

  const kinds: { value: GradientKind; label: string }[] = [
    { value: "linear", label: _(msg`Linear`) },
    { value: "radial", label: _(msg`Radial`) },
    { value: "angular", label: _(msg`Conic`) },
  ];

  return (
    <div className={styles.group}>
      <GradientEditor
        label={_(msg`Gradient`)}
        stops={draft}
        onChange={(next, settled) => writeStops(next, settled === "step")}
      />
      <RadioGroup
        options={kinds}
        value={fill.type}
        onChange={(type) => onFill(withGradientKind(fill, type), "")}
      />
      {fill.type !== "radial" && (
        <div className={styles.group}>
          <span className={styles.fieldLabel}>
            <Trans>Angle</Trans>
          </span>
          <FieldRow>
            <NumberField
              prefix="°"
              label={_(msg`Angle`)}
              value={fill.angle ?? 0}
              min={0}
              max={360}
              onChange={(angle) => onFill({ ...fill, angle }, "angle")}
            />
            <div />
          </FieldRow>
        </div>
      )}
      <Checkbox
        size="sm"
        checked={Boolean(entry)}
        onChange={setShared}
        label={<Trans>Can be changed in the Ranker</Trans>}
      />
    </div>
  );
};
