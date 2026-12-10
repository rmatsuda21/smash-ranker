import { msg } from "@lingui/core/macro";
import { useLingui } from "@lingui/react";
import { Trans } from "@lingui/react/macro";
import { LuMinus, LuPlus } from "react-icons/lu";

import { Button } from "@/components/shared/Button/Button";
import { Checkbox } from "@/components/shared/Checkbox/Checkbox";
import { ColorInput } from "@/components/shared/ColorInput/ColorInput";
import { TextFontSelect } from "@/components/shared/TextFontSelect/TextFontSelect";
import { Field, FieldRow } from "@/components/top8/EditorForm/EditorForm";
import { useStudioStore } from "@/store/studioStore";
import { cardSlotOf } from "@/utils/studio/elements";
import { stackPitch } from "@/utils/studio/slots";

import { NumberField } from "./NumberField";
import { Section } from "./Section";
import styles from "./Inspector.module.scss";

// Kept under what tournament loads fetch players for.
const MAX_SLOTS = 32;

/** What the inspector shows with nothing selected: the settings of the step
 *  itself, then the template's colors and font. */
export const DocumentInspector = () => {
  const { _ } = useLingui();
  const step = useStudioStore((s) => s.step);
  const design = useStudioStore((s) => s.design);
  const font = useStudioStore((s) => s.font);
  const slot = useStudioStore((s) => s.slot);
  const editDesign = useStudioStore((s) => s.editDesign);
  const editSlot = useStudioStore((s) => s.editSlot);
  const setSlot = useStudioStore((s) => s.setSlot);
  const setFont = useStudioStore((s) => s.setFont);

  const palette = design.colorPalette ?? {};
  const slotIndex = Math.min(slot, design.players.length - 1);
  const current = design.players[slotIndex] ?? {};
  const position = current.position ?? design.basePlayer.position;
  const scale = current.scale ?? design.basePlayer.scale;

  // The distance from one slot to the next, when the slots are a stack.
  const pitch = stackPitch(design);

  // The card step edits the shown slot's own card when it has one.
  const cardSlot = cardSlotOf(design, slotIndex);
  const cardSize =
    (cardSlot !== null && design.players[cardSlot]?.size) ||
    design.basePlayer.size;

  const setCardSize = (key: "width" | "height", value: number) => {
    const size = { ...cardSize, [key]: value };
    if (cardSlot !== null) {
      editSlot(cardSlot, { size }, `card-${key}`);
    } else {
      editDesign({ basePlayer: { ...design.basePlayer, size } }, `card-${key}`);
    }
  };

  const setCanvasSize = (key: "width" | "height", value: number) =>
    editDesign(
      { canvasSize: { ...design.canvasSize, [key]: value } },
      `canvas-${key}`,
    );

  const addSlot = () => {
    const last = design.players[design.players.length - 1] ?? {};
    const from = last.position ?? design.basePlayer.position;
    editDesign(
      {
        players: [
          ...design.players,
          { ...last, position: { x: from.x + 24, y: from.y + 24 } },
        ],
      },
      "",
    );
    setSlot(design.players.length);
  };

  const removeSlot = () => {
    if (design.players.length <= 1) return;
    editDesign({ players: design.players.slice(0, -1) }, "");
    setSlot(Math.min(slotIndex, design.players.length - 2));
  };

  const addColor = () => {
    let n = Object.keys(palette).length + 1;
    while (palette[`color-${n}`]) n++;
    editDesign(
      {
        colorPalette: {
          ...palette,
          [`color-${n}`]: { color: "#888888", name: _(msg`Color ${n}`) },
        },
      },
      "",
    );
  };

  return (
    <>
      {step === "card" && (
        <Section id="card-size" title={<Trans>Card size</Trans>}>
          <FieldRow>
            <NumberField
              prefix="W"
              label={_(msg`Card width`)}
              value={cardSize.width}
              min={10}
              onChange={(value) => setCardSize("width", value)}
            />
            <NumberField
              prefix="H"
              label={_(msg`Card height`)}
              value={cardSize.height}
              min={10}
              onChange={(value) => setCardSize("height", value)}
            />
          </FieldRow>
          <p className={styles.empty}>
            <Trans>Pick a part to change it, or add one from the list.</Trans>
          </p>
        </Section>
      )}

      {step === "layout" && (
        <Section id="slot" title={<Trans>Slot {slotIndex + 1}</Trans>}>
          <FieldRow>
            <NumberField
              prefix="X"
              label={_(msg`X position`)}
              value={position.x}
              onChange={(x) =>
                editSlot(slotIndex, { position: { ...position, x } }, "x")
              }
            />
            <NumberField
              prefix="Y"
              label={_(msg`Y position`)}
              value={position.y}
              onChange={(y) =>
                editSlot(slotIndex, { position: { ...position, y } }, "y")
              }
            />
          </FieldRow>
          <FieldRow>
            <NumberField
              prefix="%"
              label={_(msg`Size`)}
              value={Math.round(scale.x * 1000) / 10}
              min={5}
              max={500}
              onChange={(value) =>
                editSlot(
                  slotIndex,
                  { scale: { x: value / 100, y: value / 100 } },
                  "scale",
                )
              }
            />
            <div />
          </FieldRow>
          <FieldRow>
            <Button
              variant="outline"
              size="sm"
              onClick={addSlot}
              disabled={design.players.length >= MAX_SLOTS}
            >
              <LuPlus /> <Trans>Add a slot</Trans>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={removeSlot}
              disabled={design.players.length <= 1}
            >
              <LuMinus /> <Trans>Remove last</Trans>
            </Button>
          </FieldRow>
        </Section>
      )}

      {step === "layout" && (
        <Section id="template" title={<Trans>Template</Trans>}>
          <Checkbox
            size="sm"
            checked={Boolean(design.doubles)}
            onChange={(doubles) =>
              editDesign({ doubles: doubles || undefined }, "")
            }
            label={<Trans>Two players in each slot (doubles)</Trans>}
          />
          {design.doubles && (
            <p className={styles.hint}>
              <Trans>
                Add the second player's name, character and flag from the Add
                menu in the Player card step.
              </Trans>
            </p>
          )}
          <Checkbox
            size="sm"
            checked={Boolean(design.reversePlayerZOrder)}
            onChange={(reverse) =>
              editDesign({ reversePlayerZOrder: reverse || undefined }, "")
            }
            label={<Trans>Where cards overlap, earlier slots go on top</Trans>}
          />
          <Checkbox
            size="sm"
            checked={Boolean(design.dynamicPlayerCount)}
            disabled={!design.dynamicPlayerCount && pitch === null}
            onChange={(on) =>
              editDesign(
                {
                  dynamicPlayerCount:
                    on && pitch !== null
                      ? {
                          slotPitch: pitch,
                          min: 1,
                          max: MAX_SLOTS,
                        }
                      : undefined,
                },
                "",
              )
            }
            label={<Trans>Let people change how many players there are</Trans>}
          />
          {design.dynamicPlayerCount ? (
            <FieldRow>
              <NumberField
                prefix="≥"
                label={_(msg`Fewest players`)}
                value={design.dynamicPlayerCount.min}
                min={1}
                max={design.dynamicPlayerCount.max}
                onChange={(min) =>
                  editDesign(
                    {
                      dynamicPlayerCount: {
                        ...design.dynamicPlayerCount!,
                        min,
                      },
                    },
                    "count-min",
                  )
                }
              />
              <NumberField
                prefix="≤"
                label={_(msg`Most players`)}
                value={design.dynamicPlayerCount.max}
                min={design.dynamicPlayerCount.min}
                max={MAX_SLOTS}
                onChange={(max) =>
                  editDesign(
                    {
                      dynamicPlayerCount: {
                        ...design.dynamicPlayerCount!,
                        max,
                      },
                    },
                    "count-max",
                  )
                }
              />
            </FieldRow>
          ) : (
            pitch === null && (
              <p className={styles.hint}>
                <Trans>
                  Changing the number of players needs the slots in one evenly
                  spaced column.
                </Trans>
              </p>
            )
          )}
        </Section>
      )}

      {step !== "card" && (
        <Section id="canvas-size" title={<Trans>Canvas size</Trans>}>
          <FieldRow>
            <NumberField
              prefix="W"
              label={_(msg`Canvas width`)}
              value={design.canvasSize.width}
              min={100}
              max={8000}
              onChange={(value) => setCanvasSize("width", value)}
            />
            <NumberField
              prefix="H"
              label={_(msg`Canvas height`)}
              value={design.canvasSize.height}
              min={100}
              max={8000}
              onChange={(value) => setCanvasSize("height", value)}
            />
          </FieldRow>
        </Section>
      )}

      <Section id="colors" title={<Trans>Colors</Trans>}>
        {Object.entries(palette).map(([key, entry]) => (
          <div key={key} className={styles.paletteRow}>
            <Field
              aria-label={_(msg`Color name`)}
              value={entry.name}
              onChange={(event) =>
                editDesign(
                  {
                    colorPalette: {
                      ...palette,
                      [key]: { ...entry, name: event.target.value },
                    },
                  },
                  `palette-name:${key}`,
                )
              }
            />
            <ColorInput
              color={entry.color}
              onChange={(color) =>
                editDesign(
                  { colorPalette: { ...palette, [key]: { ...entry, color } } },
                  `palette:${key}`,
                )
              }
            />
          </div>
        ))}
        <Button variant="outline" size="sm" onClick={addColor}>
          <LuPlus /> <Trans>Add a color</Trans>
        </Button>
        <p className={styles.empty}>
          <Trans>
            These are the colors people can change when they use the template in
            the Ranker.
          </Trans>
        </p>
      </Section>

      <Section id="font" title={<Trans>Font</Trans>}>
        <TextFontSelect value={font} onChange={setFont} />
      </Section>
    </>
  );
};
