import { msg } from "@lingui/core/macro";
import { useLingui } from "@lingui/react";
import { Trans } from "@lingui/react/macro";

import { Checkbox } from "@/components/shared/Checkbox/Checkbox";
import { RadioGroup } from "@/components/shared/RadioGroup/RadioGroup";
import { Slider } from "@/components/shared/Slider/Slider";
import { FieldRow } from "@/components/top8/EditorForm/EditorForm";
import type { Design, ElementConfig } from "@/types/top8/Design";

import type { Outlined, Shadowed } from "@/utils/studio/describe";

import { ColorField } from "./ColorField";
import { NumberField } from "./NumberField";
import { Section } from "./Section";
import styles from "./Inspector.module.scss";

type Edit = (patch: Partial<ElementConfig>, key: string) => void;
type Palette = Design["colorPalette"];

type Fitted = Extract<
  ElementConfig,
  { type: "characterImage" | "playerFlag" | "tournamentIcon" }
>;

// What a new outline and a new shadow start as.
const OUTLINE_WIDTH = 4;
const SHADOW = { blur: 12, offset: { x: 4, y: 4 }, opacity: 0.6 };

/** A line around a text or shape. */
export const OutlineCard = ({
  element,
  palette,
  edit,
}: {
  element: Outlined;
  palette: Palette;
  edit: Edit;
}) => {
  const { _ } = useLingui();
  const stroke =
    typeof element.stroke === "string" ? element.stroke : undefined;
  const isLettering = element.type === "text" || element.type === "smartText";
  const hasCorners = isLettering || element.type === "polygon";

  const toggle = (on: boolean) =>
    edit(
      (on
        ? {
            stroke: "#000000",
            strokeWidth: OUTLINE_WIDTH,
            // Under the letters and rounded, or it eats into them and
            // spikes at sharp corners.
            ...(isLettering && {
              fillAfterStrokeEnabled: true,
              lineJoin: "round",
            }),
          }
        : {
            stroke: undefined,
            strokeWidth: undefined,
          }) as Partial<ElementConfig>,
      "",
    );

  return (
    <Section id="outline" title={<Trans>Outline</Trans>}>
      <Checkbox
        size="sm"
        checked={Boolean(stroke)}
        onChange={toggle}
        label={<Trans>Draw an outline</Trans>}
      />
      {stroke && (
        <>
          <ColorField
            label={<Trans>Color</Trans>}
            value={stroke}
            palette={palette}
            onChange={(value) =>
              edit({ stroke: value } as Partial<ElementConfig>, "stroke")
            }
          />
          <FieldRow>
            <NumberField
              prefix="W"
              label={_(msg`Outline width`)}
              value={element.strokeWidth ?? 2}
              min={0}
              onChange={(strokeWidth) =>
                edit({ strokeWidth } as Partial<ElementConfig>, "strokeWidth")
              }
            />
            <div />
          </FieldRow>
          {hasCorners && (
            <div className={styles.group}>
              <span className={styles.fieldLabel}>
                <Trans>Corners</Trans>
              </span>
              <RadioGroup
                options={[
                  { value: "miter", label: _(msg`Sharp`) },
                  { value: "round", label: _(msg`Round`) },
                ]}
                value={element.lineJoin === "round" ? "round" : "miter"}
                onChange={(lineJoin) =>
                  edit({ lineJoin } as Partial<ElementConfig>, "")
                }
              />
            </div>
          )}
          {isLettering && (
            <Checkbox
              size="sm"
              checked={Boolean(element.fillAfterStrokeEnabled)}
              onChange={(fillAfterStrokeEnabled) =>
                edit({ fillAfterStrokeEnabled } as Partial<ElementConfig>, "")
              }
              label={<Trans>Keep the outline behind the letters</Trans>}
            />
          )}
        </>
      )}
    </Section>
  );
};

/** A shadow behind a text or rectangle; with no offset it is a glow. */
export const ShadowCard = ({
  element,
  palette,
  edit,
}: {
  element: Shadowed;
  palette: Palette;
  edit: Edit;
}) => {
  const { _ } = useLingui();
  const { shadowColor } = element;
  const offset = element.shadowOffset ?? { x: 0, y: 0 };

  const toggle = (on: boolean) =>
    edit(
      (on
        ? {
            shadowColor: "#000000",
            shadowBlur: SHADOW.blur,
            shadowOffset: SHADOW.offset,
            shadowOpacity: SHADOW.opacity,
          }
        : {
            shadowColor: undefined,
            shadowBlur: undefined,
            shadowOffset: undefined,
            shadowOpacity: undefined,
          }) as Partial<ElementConfig>,
      "",
    );

  return (
    <Section id="shadow" title={<Trans>Shadow</Trans>}>
      <Checkbox
        size="sm"
        checked={Boolean(shadowColor)}
        onChange={toggle}
        label={<Trans>Cast a shadow</Trans>}
      />
      {shadowColor && (
        <>
          <ColorField
            label={<Trans>Color</Trans>}
            value={shadowColor}
            palette={palette}
            onChange={(value) =>
              edit({ shadowColor: value } as Partial<ElementConfig>, "shadow")
            }
          />
          <FieldRow>
            <NumberField
              prefix="X"
              label={_(msg`Shadow X offset`)}
              value={offset.x}
              onChange={(x) =>
                edit(
                  { shadowOffset: { ...offset, x } } as Partial<ElementConfig>,
                  "shadow-x",
                )
              }
            />
            <NumberField
              prefix="Y"
              label={_(msg`Shadow Y offset`)}
              value={offset.y}
              onChange={(y) =>
                edit(
                  { shadowOffset: { ...offset, y } } as Partial<ElementConfig>,
                  "shadow-y",
                )
              }
            />
          </FieldRow>
          <Slider
            label={_(msg`Blur`)}
            min={0}
            max={80}
            value={element.shadowBlur ?? 0}
            onValueChange={(shadowBlur) =>
              edit({ shadowBlur } as Partial<ElementConfig>, "shadow-blur")
            }
          />
          <Slider
            label={_(msg`Strength`)}
            min={0}
            max={100}
            value={Math.round((element.shadowOpacity ?? 1) * 100)}
            onValueChange={(value) =>
              edit(
                { shadowOpacity: value / 100 } as Partial<ElementConfig>,
                "shadow-opacity",
              )
            }
          />
          <p className={styles.hint}>
            <Trans>With X and Y at 0 the shadow is a glow.</Trans>
          </p>
        </>
      )}
    </Section>
  );
};

type ImagePlace = NonNullable<Fitted["align"]>;

/** How a picture fills its box and where it sits in it. */
export const ImageFitFields = ({
  element,
  edit,
}: {
  element: Fitted;
  edit: Edit;
}) => {
  const { _ } = useLingui();

  return (
    <>
      <div className={styles.group}>
        <span className={styles.fieldLabel}>
          <Trans>In its box</Trans>
        </span>
        <RadioGroup
          options={[
            { value: "contain", label: _(msg`Fit inside`) },
            { value: "cover", label: _(msg`Fill it`) },
          ]}
          value={element.fillMode ?? "contain"}
          onChange={(fillMode) =>
            edit({ fillMode } as Partial<ElementConfig>, "")
          }
        />
      </div>
      <div className={styles.group}>
        <span className={styles.fieldLabel}>
          <Trans>Sits at</Trans>
        </span>
        <RadioGroup<ImagePlace>
          options={[
            { value: "left", label: _(msg`Left`) },
            { value: "top", label: _(msg`Top`) },
            { value: "center", label: _(msg`Center`) },
            { value: "bottom", label: _(msg`Bottom`) },
            { value: "right", label: _(msg`Right`) },
          ]}
          value={element.align ?? "center"}
          onChange={(align) => edit({ align } as Partial<ElementConfig>, "")}
        />
      </div>
    </>
  );
};
