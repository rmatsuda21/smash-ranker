import { useMemo } from "react";
import { msg } from "@lingui/core/macro";
import { useLingui } from "@lingui/react";
import { Trans } from "@lingui/react/macro";
import {
  LuArrowDown,
  LuArrowUp,
  LuCopy,
  LuEye,
  LuEyeOff,
  LuTrash2,
} from "react-icons/lu";

import { Button } from "@/components/shared/Button/Button";
import { Checkbox } from "@/components/shared/Checkbox/Checkbox";
import {
  DropDownSelect,
  type DropDownItem,
} from "@/components/shared/DropDownSelect/DropDownSelect";
import { RadioGroup } from "@/components/shared/RadioGroup/RadioGroup";
import { Slider } from "@/components/shared/Slider/Slider";
import { Field, FieldRow } from "@/components/top8/EditorForm/EditorForm";
import { RichTextInput } from "@/components/top8/TextEditor/RichTextInput";
import { PlaceholderLabel } from "@/consts/top8/placeholders";
import { useStudioStore } from "@/store/studioStore";
import type { StudioLayer } from "@/types/studio/Studio";
import type { ElementConfig } from "@/types/top8/Design";
import { getWeights } from "@/utils/fonts/fontLoader";
import {
  conditionsOf,
  ruleOf,
  rulesForLayer,
  type ShowRule,
} from "@/utils/studio/conditions";
import {
  canOutline,
  canShadow,
  isDataBound,
  isText,
} from "@/utils/studio/describe";

import {
  gradientFromColor,
  linkedGradient,
  literalStops,
} from "@/utils/studio/gradients";
import { prepareEditedStops } from "@/utils/top8/gradientStops";
import { resolveColor } from "@/utils/top8/resolveColor";

import {
  ancestorsOf,
  cardSlotOf,
  getLayerElements,
} from "@/utils/studio/elements";
import { newTextId } from "@/utils/studio/texts";

import { ColorField } from "./ColorField";
import { ImageFitFields, OutlineCard, ShadowCard } from "./EffectCards";
import { AlignButtons } from "./AlignButtons";
import { GradientField } from "./GradientField";
import {
  GroupCard,
  InsideField,
  MemberField,
  OtherCharactersCard,
  StackCard,
  StackItemCard,
} from "./LayoutCards";
import { NumberField } from "./NumberField";
import { useElementTypeLabel } from "@/hooks/studio/useElementTypeLabel";
import { Section } from "./Section";
import styles from "./Inspector.module.scss";

type Props = {
  layer: StudioLayer;
  element: ElementConfig;
};

type CharacterArt = "figure" | "closeUp" | "icon";

export const ElementInspector = ({ layer, element }: Props) => {
  const { _ } = useLingui();
  const typeLabel = useElementTypeLabel();
  const palette = useStudioStore((s) => s.design.colorPalette);
  const gradientPalette = useStudioStore((s) => s.design.gradientPalette);
  const textPalette = useStudioStore((s) => s.design.textPalette);
  const font = useStudioStore((s) => s.font);
  const editElement = useStudioStore((s) => s.editElement);
  const editDesign = useStudioStore((s) => s.editDesign);
  const removeElement = useStudioStore((s) => s.removeElement);
  const duplicateElement = useStudioStore((s) => s.duplicateElement);
  const shiftElement = useStudioStore((s) => s.shiftElement);
  const moveElement = useStudioStore((s) => s.moveElement);
  const doubles = useStudioStore((s) => Boolean(s.design.doubles));
  // The layer the element is in: the same array until the layer changes.
  const layerElements = useStudioStore((s) =>
    getLayerElements(s.design, layer, cardSlotOf(s.design, s.slot)),
  );

  const id = element.id as string;
  // `key` groups a burst of the same edit into one undo step.
  const edit = (patch: Partial<ElementConfig>, key: string) =>
    editElement(layer, id, patch, key);

  const parent = ancestorsOf(layerElements, id)?.at(-1);
  // What the element is placed on: the card being edited, or the canvas.
  const bounds = useStudioStore((s) => {
    if (layer !== "card") return s.design.canvasSize;
    const cardSlot = cardSlotOf(s.design, s.slot);
    return (
      (cardSlot !== null && s.design.players[cardSlot]?.size) ||
      s.design.basePlayer.size
    );
  });

  const rule = ruleOf(element.conditions);
  const ruleLabels: Record<ShowRule, string> = {
    always: _(msg`Always`),
    sponsor: _(msg`When the player has a sponsor`),
    noSponsor: _(msg`When the player has no sponsor`),
    otherCharacters: _(msg`When the player has other characters`),
    twitter: _(msg`When the player has a Twitter handle`),
    country: _(msg`When the player has a country`),
    teammate: _(msg`When the player has a teammate`),
    logo: _(msg`When the tournament has a logo`),
    custom: _(msg`Custom rule`),
  };
  const ruleOptions: DropDownItem<ShowRule>[] = [
    ...rulesForLayer(layer),
    ...(rule === "custom" ? (["custom"] as const) : []),
  ].map((value) => ({ value, id: value, display: ruleLabels[value] }));

  const weightOptions = useMemo<DropDownItem<number>[]>(() => {
    const weights = getWeights(font);
    return (weights.length ? weights : [400]).map((weight) => ({
      value: weight,
      id: String(weight),
      display: String(weight),
    }));
  }, [font]);

  const sizeOf = (key: "width" | "height") => element.size?.[key];
  const setSize = (key: "width" | "height", value: number) =>
    edit({ size: { ...element.size, [key]: value } }, `size-${key}`);

  // A text whose words are edited in the Ranker keeps them in the palette.
  const textValue = isText(element)
    ? element.textId
      ? (textPalette?.[element.textId]?.text ?? "")
      : (element.text ?? "")
    : "";
  const setText = (text: string) => {
    if (!isText(element)) return;
    const { textId } = element;
    if (textId && textPalette?.[textId]) {
      editDesign(
        {
          textPalette: {
            ...textPalette,
            [textId]: { ...textPalette[textId], text },
          },
        },
        `text:${textId}`,
      );
    } else {
      edit({ text } as Partial<ElementConfig>, "text");
    }
  };

  return (
    <>
      <Section>
        <div className={styles.heading}>
          <span className={styles.kind}>{typeLabel(element)}</span>
          {isDataBound(element) && (
            <span className={styles.dataBadge}>
              {layer === "card" ? (
                <Trans>from the player</Trans>
              ) : (
                <Trans>from the tournament</Trans>
              )}
            </span>
          )}
        </div>
        <Field
          strong
          aria-label={_(msg`Name`)}
          value={element.name ?? ""}
          placeholder={typeLabel(element)}
          onChange={(event) => edit({ name: event.target.value }, "name")}
        />
        <div className={styles.actions}>
          <Button
            variant="subtle"
            size="sm"
            tooltip={_(msg`Bring forward`)}
            aria-label={_(msg`Bring forward`)}
            onClick={() => shiftElement(layer, id, 1)}
          >
            <LuArrowUp />
          </Button>
          <Button
            variant="subtle"
            size="sm"
            tooltip={_(msg`Send backward`)}
            aria-label={_(msg`Send backward`)}
            onClick={() => shiftElement(layer, id, -1)}
          >
            <LuArrowDown />
          </Button>
          <Button
            variant="subtle"
            size="sm"
            tooltip={element.hidden ? _(msg`Show`) : _(msg`Hide`)}
            aria-label={element.hidden ? _(msg`Show`) : _(msg`Hide`)}
            onClick={() => edit({ hidden: !element.hidden }, "")}
          >
            {element.hidden ? <LuEyeOff /> : <LuEye />}
          </Button>
          <Button
            variant="subtle"
            size="sm"
            tooltip={_(msg`Duplicate`)}
            aria-label={_(msg`Duplicate`)}
            onClick={() => duplicateElement(layer, id)}
          >
            <LuCopy />
          </Button>
          <Button
            variant="subtle"
            size="sm"
            tooltip={_(msg`Delete`)}
            aria-label={_(msg`Delete`)}
            onClick={() => removeElement(layer, id)}
          >
            <LuTrash2 />
          </Button>
        </div>
      </Section>

      <Section id="position-and-size" title={<Trans>Position and size</Trans>}>
        <InsideField
          element={element}
          elements={layerElements}
          parent={parent}
          onMove={(containerId) => moveElement(layer, id, containerId)}
        />
        {!parent && element.size?.width && element.size.height ? (
          <AlignButtons
            size={element.size as { width: number; height: number }}
            position={element.position}
            bounds={bounds}
            onMove={(position) => edit({ position }, "")}
          />
        ) : null}
        <FieldRow>
          <NumberField
            prefix="X"
            label={_(msg`X position`)}
            value={element.position.x}
            onChange={(x) =>
              edit({ position: { ...element.position, x } }, "x")
            }
          />
          <NumberField
            prefix="Y"
            label={_(msg`Y position`)}
            value={element.position.y}
            onChange={(y) =>
              edit({ position: { ...element.position, y } }, "y")
            }
          />
        </FieldRow>
        {element.type !== "polygon" && (
          <FieldRow>
            <NumberField
              prefix="W"
              label={_(msg`Width`)}
              value={sizeOf("width")}
              min={1}
              onChange={(value) => setSize("width", value)}
            />
            <NumberField
              prefix="H"
              label={_(msg`Height`)}
              value={sizeOf("height")}
              min={1}
              onChange={(value) => setSize("height", value)}
            />
          </FieldRow>
        )}
        <FieldRow>
          <NumberField
            prefix="°"
            label={_(msg`Rotation`)}
            value={element.rotation ?? 0}
            min={-360}
            max={360}
            onChange={(rotation) => edit({ rotation }, "rotation")}
          />
          <div />
        </FieldRow>
      </Section>

      {isText(element) && (
        <Section id="text" title={<Trans>Text</Trans>}>
          <RichTextInput
            value={textValue}
            onChange={setText}
            aria-label={_(msg`Text`)}
            chips={
              layer === "card"
                ? PlaceholderLabel.playerEntries()
                : PlaceholderLabel.tournamentEntries()
            }
          />
          <FieldRow>
            <NumberField
              prefix="Aa"
              label={_(msg`Font size`)}
              value={element.fontSize ?? 20}
              min={4}
              onChange={(fontSize) =>
                edit({ fontSize } as Partial<ElementConfig>, "fontSize")
              }
            />
            <DropDownSelect
              options={weightOptions}
              selectedValue={Number(element.fontWeight ?? 400)}
              onChange={(fontWeight) =>
                edit({ fontWeight } as Partial<ElementConfig>, "")
              }
            />
          </FieldRow>
          <ColorField
            label={<Trans>Color</Trans>}
            value={element.fill}
            palette={palette}
            onChange={(fill) =>
              edit({ fill } as Partial<ElementConfig>, "fill")
            }
          />
          <div className={styles.group}>
            <span className={styles.fieldLabel}>
              <Trans>Alignment</Trans>
            </span>
            <RadioGroup
              options={[
                { value: "left", label: _(msg`Left`) },
                { value: "center", label: _(msg`Center`) },
                { value: "right", label: _(msg`Right`) },
              ]}
              value={element.align ?? "left"}
              onChange={(align) =>
                edit({ align } as Partial<ElementConfig>, "")
              }
            />
          </div>
          {element.type === "smartText" && (
            <div className={styles.group}>
              <span className={styles.fieldLabel}>
                <Trans>When it is too long</Trans>
              </span>
              <RadioGroup
                options={[
                  { value: "shrink", label: _(msg`Shrink to fit`) },
                  { value: "ellipsis", label: _(msg`Cut with …`) },
                ]}
                value={element.overflow ?? "shrink"}
                onChange={(overflow) =>
                  edit({ overflow } as Partial<ElementConfig>, "")
                }
              />
            </div>
          )}
          <Checkbox
            size="sm"
            checked={element.textTransform === "uppercase"}
            onChange={(checked) =>
              edit({ textTransform: checked ? "uppercase" : undefined }, "")
            }
            label={<Trans>All capitals</Trans>}
          />
          <div className={styles.group}>
            <span className={styles.fieldLabel}>
              <Trans>Up and down</Trans>
            </span>
            <RadioGroup
              options={[
                { value: "top", label: _(msg`Top`) },
                { value: "middle", label: _(msg`Middle`) },
                { value: "bottom", label: _(msg`Bottom`) },
              ]}
              value={element.verticalAlign ?? "top"}
              onChange={(verticalAlign) =>
                edit({ verticalAlign } as Partial<ElementConfig>, "")
              }
            />
          </div>
          <div className={styles.group}>
            <span className={styles.fieldLabel}>
              <Trans>Letter spacing</Trans>
            </span>
            <FieldRow>
              <NumberField
                prefix="A·A"
                label={_(msg`Letter spacing`)}
                value={element.letterSpacing ?? 0}
                onChange={(letterSpacing) =>
                  edit({ letterSpacing } as Partial<ElementConfig>, "spacing")
                }
              />
              <div />
            </FieldRow>
          </div>
          {element.type === "smartText" && element.overflow !== "ellipsis" && (
            <div className={styles.group}>
              <span className={styles.fieldLabel}>
                <Trans>Smallest size it shrinks to</Trans>
              </span>
              <FieldRow>
                <NumberField
                  prefix="Aa"
                  label={_(msg`Smallest font size`)}
                  value={element.minFontSize ?? 0}
                  min={0}
                  onChange={(size) =>
                    edit(
                      {
                        minFontSize: size > 0 ? size : undefined,
                      } as Partial<ElementConfig>,
                      "minFontSize",
                    )
                  }
                />
                <div />
              </FieldRow>
              <span className={styles.hint}>
                <Trans>0 lets it shrink as far as it has to.</Trans>
              </span>
            </div>
          )}
          {element.type === "text" && element.size?.width !== undefined && (
            <div className={styles.group}>
              <span className={styles.fieldLabel}>
                <Trans>Tallest the lines may get</Trans>
              </span>
              <FieldRow>
                <NumberField
                  prefix="H"
                  label={_(msg`Maximum height`)}
                  value={element.maxHeight ?? 0}
                  min={0}
                  onChange={(height) =>
                    edit(
                      {
                        maxHeight: height > 0 ? height : undefined,
                      } as Partial<ElementConfig>,
                      "maxHeight",
                    )
                  }
                />
                <div />
              </FieldRow>
              <span className={styles.hint}>
                <Trans>Past it the text gets smaller. 0 sets no limit.</Trans>
              </span>
            </div>
          )}
          {element.type === "smartText" && (
            <>
              <Checkbox
                size="sm"
                checked={Boolean(element.background)}
                onChange={(on) =>
                  edit(
                    {
                      background: on
                        ? {
                            fill: "#000000",
                            padding: { top: 4, right: 12, bottom: 4, left: 12 },
                          }
                        : undefined,
                    } as Partial<ElementConfig>,
                    "",
                  )
                }
                label={<Trans>Box behind the text</Trans>}
              />
              {element.background && (
                <>
                  <ColorField
                    label={<Trans>Box color</Trans>}
                    value={element.background.fill}
                    palette={palette}
                    onChange={(fill) =>
                      edit(
                        {
                          background: { ...element.background, fill },
                        } as Partial<ElementConfig>,
                        "tab-fill",
                      )
                    }
                  />
                  <FieldRow>
                    <NumberField
                      prefix="↔"
                      label={_(msg`Padding left and right`)}
                      value={element.background.padding?.left ?? 0}
                      min={0}
                      onChange={(side) =>
                        edit(
                          {
                            background: {
                              ...element.background,
                              padding: {
                                ...element.background?.padding,
                                left: side,
                                right: side,
                              },
                            },
                          } as Partial<ElementConfig>,
                          "tab-x",
                        )
                      }
                    />
                    <NumberField
                      prefix="↕"
                      label={_(msg`Padding top and bottom`)}
                      value={element.background.padding?.top ?? 0}
                      min={0}
                      onChange={(side) =>
                        edit(
                          {
                            background: {
                              ...element.background,
                              padding: {
                                ...element.background?.padding,
                                top: side,
                                bottom: side,
                              },
                            },
                          } as Partial<ElementConfig>,
                          "tab-y",
                        )
                      }
                    />
                  </FieldRow>
                </>
              )}
            </>
          )}
          {layer !== "card" && (
            <Checkbox
              size="sm"
              checked={Boolean(element.textId && textPalette?.[element.textId])}
              onChange={(on) => {
                if (on) {
                  const textId = newTextId(textPalette);
                  editElement(layer, id, { textId }, "", {
                    textPalette: {
                      ...textPalette,
                      [textId]: {
                        text: textValue,
                        name: element.name ?? _(msg`Text`),
                      },
                    },
                  });
                } else {
                  // The entry is left out when the template is saved.
                  edit(
                    {
                      textId: undefined,
                      text: textValue,
                    } as Partial<ElementConfig>,
                    "",
                  );
                }
              }}
              label={<Trans>Can be changed in the Ranker</Trans>}
            />
          )}
        </Section>
      )}

      {element.type === "rect" && (
        <Section id="shape" title={<Trans>Shape</Trans>}>
          <div className={styles.group}>
            <span className={styles.fieldLabel}>
              <Trans>Filled with</Trans>
            </span>
            <RadioGroup
              options={[
                { value: "color", label: _(msg`Solid`) },
                { value: "gradient", label: _(msg`Gradient`) },
              ]}
              value={typeof element.fill === "object" ? "gradient" : "color"}
              onChange={(kind) => {
                const { fill } = element;
                if (kind === "gradient" && typeof fill !== "object") {
                  const color = resolveColor(fill, palette) ?? "#000000";
                  edit({ fill: gradientFromColor(color) }, "");
                } else if (kind === "color" && typeof fill === "object") {
                  // The color the gradient ends on.
                  const stops = literalStops(
                    linkedGradient(fill, gradientPalette)?.colorStops ??
                      fill.colorStops,
                    palette,
                  );
                  const last = prepareEditedStops(stops).at(-1);
                  edit({ fill: last?.color ?? "#000000" }, "");
                }
              }}
            />
          </div>
          {typeof element.fill === "object" ? (
            <GradientField
              key={`${id}:${element.fill.paletteId ?? ""}`}
              fill={element.fill}
              name={element.name ?? _(msg`Gradient`)}
              group={layer === "card" ? "Player" : undefined}
              palette={palette}
              gradientPalette={gradientPalette}
              onFill={(fill, key, designPatch) =>
                editElement(layer, id, { fill }, key, designPatch)
              }
              onDesign={editDesign}
            />
          ) : (
            <ColorField
              label={<Trans>Fill</Trans>}
              value={element.fill}
              palette={palette}
              onChange={(fill) =>
                edit({ fill } as Partial<ElementConfig>, "fill")
              }
            />
          )}
          <FieldRow>
            <NumberField
              prefix="R"
              label={_(msg`Corner radius`)}
              value={
                typeof element.cornerRadius === "number"
                  ? element.cornerRadius
                  : 0
              }
              min={0}
              onChange={(cornerRadius) =>
                edit({ cornerRadius } as Partial<ElementConfig>, "radius")
              }
            />
            <div />
          </FieldRow>
          <Slider
            label={_(msg`Opacity`)}
            min={0}
            max={100}
            value={Math.round((element.opacity ?? 1) * 100)}
            onValueChange={(value) =>
              edit(
                { opacity: value / 100 } as Partial<ElementConfig>,
                "opacity",
              )
            }
          />
        </Section>
      )}

      {element.type === "polygon" && (
        <Section id="shape" title={<Trans>Shape</Trans>}>
          <ColorField
            label={<Trans>Fill</Trans>}
            value={element.fill}
            palette={palette}
            onChange={(fill) =>
              edit({ fill } as Partial<ElementConfig>, "fill")
            }
          />
        </Section>
      )}

      {element.type === "pattern" && (
        <Section id="pattern" title={<Trans>Pattern</Trans>}>
          <RadioGroup
            options={[
              { value: "dots", label: _(msg`Dots`) },
              { value: "lines", label: _(msg`Lines`) },
              { value: "burst", label: _(msg`Burst`) },
              { value: "brick", label: _(msg`Bricks`) },
            ]}
            value={element.pattern}
            onChange={(pattern) =>
              edit({ pattern } as Partial<ElementConfig>, "")
            }
          />
          <ColorField
            label={<Trans>Color</Trans>}
            value={element.color}
            palette={palette}
            onChange={(color) =>
              edit({ color } as Partial<ElementConfig>, "color")
            }
          />
          <FieldRow>
            <NumberField
              prefix="↔"
              label={_(msg`Spacing`)}
              value={element.spacing ?? 24}
              min={2}
              onChange={(spacing) =>
                edit({ spacing } as Partial<ElementConfig>, "spacing")
              }
            />
            <NumberField
              prefix="°"
              label={_(msg`Angle`)}
              value={element.angle ?? 0}
              onChange={(angle) =>
                edit({ angle } as Partial<ElementConfig>, "angle")
              }
            />
          </FieldRow>
          <Slider
            label={_(msg`Opacity`)}
            min={0}
            max={100}
            value={Math.round((element.opacity ?? 1) * 100)}
            onValueChange={(value) =>
              edit(
                { opacity: value / 100 } as Partial<ElementConfig>,
                "opacity",
              )
            }
          />
        </Section>
      )}

      {element.type === "characterImage" && (
        <Section id="art" title={<Trans>Art</Trans>}>
          <RadioGroup<CharacterArt>
            options={[
              { value: "closeUp", label: _(msg`Close-up`) },
              { value: "figure", label: _(msg`Full figure`) },
              { value: "icon", label: _(msg`Head icon`) },
            ]}
            value={
              element.imageType === "stock"
                ? "icon"
                : element.uncropped
                  ? "figure"
                  : "closeUp"
            }
            onChange={(art) =>
              edit(
                {
                  imageType: art === "icon" ? "stock" : undefined,
                  uncropped: art === "figure" ? true : undefined,
                } as Partial<ElementConfig>,
                "",
              )
            }
          />
          <Slider
            label={_(msg`Size`)}
            min={50}
            max={200}
            value={Math.round((element.cropScaleMultiplier ?? 1) * 100)}
            onValueChange={(value) =>
              edit(
                { cropScaleMultiplier: value / 100 } as Partial<ElementConfig>,
                "cropScale",
              )
            }
          />
          <Checkbox
            size="sm"
            checked={Boolean(element.clip)}
            onChange={(clip) => edit({ clip }, "")}
            label={<Trans>Cut at the card's edges</Trans>}
          />
          <Checkbox
            size="sm"
            checked={Boolean(element.tone?.grayscale)}
            onChange={(grayscale) =>
              edit(
                {
                  tone: { ...element.tone, grayscale },
                } as Partial<ElementConfig>,
                "",
              )
            }
            label={<Trans>Black and white</Trans>}
          />
          {element.clip && (
            <div className={styles.group}>
              <span className={styles.fieldLabel}>
                <Trans>How far it may reach past each edge</Trans>
              </span>
              <FieldRow>
                {(["top", "bottom"] as const).map((side) => (
                  <NumberField
                    key={side}
                    prefix={side === "top" ? "↑" : "↓"}
                    label={
                      side === "top"
                        ? _(msg`Past the top`)
                        : _(msg`Past the bottom`)
                    }
                    value={element.clipOffset?.[side] ?? 0}
                    min={0}
                    onChange={(value) =>
                      edit(
                        {
                          clipOffset: { ...element.clipOffset, [side]: value },
                        },
                        `spill-${side}`,
                      )
                    }
                  />
                ))}
              </FieldRow>
              <FieldRow>
                {(["left", "right"] as const).map((side) => (
                  <NumberField
                    key={side}
                    prefix={side === "left" ? "←" : "→"}
                    label={
                      side === "left"
                        ? _(msg`Past the left`)
                        : _(msg`Past the right`)
                    }
                    value={element.clipOffset?.[side] ?? 0}
                    min={0}
                    onChange={(value) =>
                      edit(
                        {
                          clipOffset: { ...element.clipOffset, [side]: value },
                        },
                        `spill-${side}`,
                      )
                    }
                  />
                ))}
              </FieldRow>
            </div>
          )}
          <ImageFitFields element={element} edit={edit} />
          <Slider
            label={_(msg`Contrast`)}
            min={50}
            max={200}
            value={Math.round((element.tone?.contrast ?? 1) * 100)}
            onValueChange={(value) =>
              edit(
                {
                  tone: { ...element.tone, contrast: value / 100 },
                } as Partial<ElementConfig>,
                "contrast",
              )
            }
          />
          <Slider
            label={_(msg`Brightness`)}
            min={50}
            max={200}
            value={Math.round((element.tone?.brightness ?? 1) * 100)}
            onValueChange={(value) =>
              edit(
                {
                  tone: { ...element.tone, brightness: value / 100 },
                } as Partial<ElementConfig>,
                "brightness",
              )
            }
          />
          <Slider
            label={_(msg`Opacity`)}
            min={0}
            max={100}
            value={Math.round((element.opacity ?? 1) * 100)}
            onValueChange={(value) =>
              edit(
                { opacity: value / 100 } as Partial<ElementConfig>,
                "opacity",
              )
            }
          />
          <Checkbox
            size="sm"
            checked={element.shadowEnabled ?? true}
            onChange={(shadowEnabled) =>
              edit({ shadowEnabled } as Partial<ElementConfig>, "")
            }
            label={<Trans>Drop shadow</Trans>}
          />
          {(element.shadowEnabled ?? true) && (
            <>
              <ColorField
                label={<Trans>Shadow color</Trans>}
                value={element.shadowColor ?? "#000000"}
                palette={palette}
                onChange={(shadowColor) =>
                  edit({ shadowColor } as Partial<ElementConfig>, "shadow")
                }
              />
              <Slider
                label={_(msg`Blur`)}
                min={0}
                max={80}
                value={element.shadowBlur ?? 0}
                onValueChange={(shadowBlur) =>
                  edit({ shadowBlur } as Partial<ElementConfig>, "shadow-blur")
                }
              />
            </>
          )}
        </Section>
      )}

      {element.type === "flexGroup" && (
        <StackCard element={element} edit={edit} />
      )}
      {element.type === "group" && <GroupCard element={element} edit={edit} />}
      {parent?.type === "flexGroup" && (
        <StackItemCard element={element} edit={edit} />
      )}
      {(element.type === "altCharacterImage" ||
        element.type === "customAltCharacterImage") && (
        <OtherCharactersCard element={element} edit={edit} />
      )}
      {(doubles || "member" in element) &&
        (element.type === "characterImage" ||
          element.type === "altCharacterImage" ||
          element.type === "customAltCharacterImage" ||
          element.type === "playerFlag") && (
          <MemberField element={element} edit={edit} />
        )}

      {(element.type === "playerFlag" || element.type === "tournamentIcon") && (
        <Section id="picture" title={<Trans>Picture</Trans>}>
          <ImageFitFields element={element} edit={edit} />
          {element.type === "playerFlag" && (
            <Slider
              label={_(msg`Opacity`)}
              min={0}
              max={100}
              value={Math.round((element.opacity ?? 1) * 100)}
              onValueChange={(value) =>
                edit(
                  { opacity: value / 100 } as Partial<ElementConfig>,
                  "opacity",
                )
              }
            />
          )}
        </Section>
      )}

      {canOutline(element) && (
        <OutlineCard element={element} palette={palette} edit={edit} />
      )}
      {canShadow(element) && (
        <ShadowCard element={element} palette={palette} edit={edit} />
      )}

      <Section id="show" title={<Trans>Show</Trans>}>
        <DropDownSelect
          options={ruleOptions}
          selectedValue={rule}
          onChange={(next) => {
            if (next !== "custom") edit({ conditions: conditionsOf(next) }, "");
          }}
        />
      </Section>
    </>
  );
};
