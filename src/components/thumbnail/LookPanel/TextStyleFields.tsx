import { useEffect, useId, useRef } from "react";
import type { MessageDescriptor } from "@lingui/core";
import { msg } from "@lingui/core/macro";
import { useLingui } from "@lingui/react";
import { Trans } from "@lingui/react/macro";

import { Button } from "@/components/shared/Button/Button";
import { ColorInput } from "@/components/shared/ColorInput/ColorInput";
import {
  RadioGroup,
  type RadioGroupOption,
} from "@/components/shared/RadioGroup/RadioGroup";
import { Slider } from "@/components/shared/Slider/Slider";
import {
  MAX_TEXT_SCALE,
  MAX_TEXT_STROKE,
  MIN_TEXT_SCALE,
} from "@/consts/thumbnail/thumbnail";
import { useThumbnailStore } from "@/store/thumbnailStore";
import type { ThumbnailTextRole } from "@/types/thumbnail/Thumbnail";
import { resolveTextInk } from "@/utils/thumbnail/painter";
import { getThumbnailTemplate } from "@/utils/thumbnail/templates";
import {
  getTextScale,
  getTextStyles,
  hasTextStyle,
} from "@/utils/thumbnail/textStyle";

import styles from "./LookPanel.module.scss";

const ROLES: { value: ThumbnailTextRole; label: MessageDescriptor }[] = [
  { value: "name", label: msg`Names` },
  { value: "sponsor", label: msg`Sponsor` },
  { value: "round", label: msg`Round` },
  { value: "event", label: msg`Event` },
  { value: "vs", label: msg`VS` },
];

// The outline a text gets when it is given a color before a width.
const STARTING_STROKE = 8;

// The last pick on the preview this panel has brought into view.
let seenPicks = 0;

// One text at a time, as design tools do it: pick the text (here or by
// clicking it on the thumbnail), then set its fill, outline and size.
export const TextStyleFields = () => {
  const { _ } = useLingui();
  const id = useId();
  const rootRef = useRef<HTMLElement>(null);
  const look = useThumbnailStore((s) => s.look);
  const role = useThumbnailStore((s) => s.textRole);
  const picks = useThumbnailStore((s) => s.textPicks);
  const selectText = useThumbnailStore((s) => s.selectText);
  const updateTextStyle = useThumbnailStore((s) => s.updateTextStyle);
  const resetTextStyle = useThumbnailStore((s) => s.resetTextStyle);

  // A text clicked on the thumbnail: its controls come into view.
  useEffect(() => {
    if (picks === seenPicks) return;
    seenPicks = picks;
    rootRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [picks]);

  const style = getTextStyles(look)[role] ?? {};
  const ink = resolveTextInk(
    getThumbnailTemplate(look.templateId).ink[role],
    style,
  );
  const percent = Math.round(getTextScale(look, role) * 100);
  const strokeWidth = Math.round(ink.strokeWidth);
  // The sponsor is drawn on the name's line: it has a fill of its own and
  // takes the name's outline and size.
  const full = role !== "sponsor";

  const options: RadioGroupOption<ThumbnailTextRole>[] = ROLES.map((item) => ({
    value: item.value,
    label: _(item.label),
  }));

  return (
    <section ref={rootRef} className={styles.section}>
      <div className={styles.headingRow}>
        <h3 className={styles.heading}>
          <Trans>Text</Trans>
        </h3>
        {hasTextStyle(look, role) && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => resetTextStyle(role)}
          >
            <Trans>Reset</Trans>
          </Button>
        )}
      </div>
      <RadioGroup
        className={styles.textRoles}
        options={options}
        value={role}
        onChange={(value) => selectText(value)}
      />

      <div className={styles.texts}>
        <div className={styles.text}>
          <span className={styles.textLabel}>
            <Trans>Fill</Trans>
          </span>
          <ColorInput
            color={ink.fill}
            onChange={(color) => updateTextStyle(role, { color }, "color")}
          />
          <span className={styles.textHex}>{ink.fill.slice(0, 7)}</span>
        </div>

        {full && (
          <div className={styles.text}>
            <span className={styles.textLabel}>
              <Trans>Outline</Trans>
            </span>
            <ColorInput
              className={strokeWidth === 0 ? styles.unused : undefined}
              color={ink.stroke}
              onChange={(stroke) =>
                updateTextStyle(
                  role,
                  // A color with no width would show nothing.
                  strokeWidth === 0
                    ? { stroke, strokeWidth: STARTING_STROKE }
                    : { stroke },
                  "stroke",
                )
              }
            />
            <Slider
              className={styles.textSlider}
              id={`${id}-stroke`}
              size="sm"
              min={0}
              max={MAX_TEXT_STROKE}
              step={1}
              value={strokeWidth}
              aria-label={_(msg`Outline width`)}
              onValueChange={(value) =>
                updateTextStyle(role, { strokeWidth: value }, "stroke-width")
              }
            />
            <span className={styles.textValue}>
              {strokeWidth === 0 ? <Trans>Off</Trans> : strokeWidth}
            </span>
          </div>
        )}

        {full && (
          <div className={styles.text}>
            <span className={styles.textLabel}>
              <Trans>Size</Trans>
            </span>
            <Slider
              className={styles.textSlider}
              id={`${id}-size`}
              size="sm"
              min={MIN_TEXT_SCALE * 100}
              max={MAX_TEXT_SCALE * 100}
              step={5}
              value={percent}
              aria-label={_(msg`Text size`)}
              onValueChange={(value) =>
                updateTextStyle(role, { size: value / 100 }, "size")
              }
            />
            <span className={styles.textValue}>{percent}%</span>
          </div>
        )}
      </div>

      <p className={styles.note}>
        {full ? (
          <Trans>
            Click a text on the thumbnail to pick it. Styles are kept for each
            template.
          </Trans>
        ) : (
          <Trans>The sponsor takes its name's outline and size.</Trans>
        )}
      </p>
    </section>
  );
};
