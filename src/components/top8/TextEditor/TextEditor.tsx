import { useMemo } from "react";
import debounce from "lodash/debounce";
import cn from "classnames";
import { msg } from "@lingui/core/macro";
import { Trans, useLingui as useLinguiMacro } from "@lingui/react/macro";
import { useLingui } from "@lingui/react";
import type { MessageDescriptor } from "@lingui/core";

import { useCanvasStore } from "@/store/canvasStore";
import { TEXT_LABELS } from "@/consts/top8/textLabels";
import {
  EditorCard,
  EditorPanel,
} from "@/components/top8/EditorForm/EditorForm";
import { ColorInput } from "@/components/shared/ColorInput/ColorInput";
import type { TextRole } from "@/types/top8/Design";
import { rgbStringToAlphaHex } from "@/utils/top8/rgbStringToHex";
import {
  getPlayerTextRoles,
  getTemplateTextColor,
  type TextTarget,
} from "@/utils/top8/textColor";
import {
  getTemplateRoleWeights,
  getTemplateTextWeights,
} from "@/utils/top8/textWeight";
import { useSetTextWeight } from "@/hooks/top8/useSetTextWeight";
import { useFontStore } from "@/store/fontStore";
import { getFont } from "@/utils/fonts/fontLoader";
import { FontWeightSelect } from "@/components/shared/FontWeightSelect/FontWeightSelect";
import { RichTextInput } from "./RichTextInput";

import styles from "./TextEditor.module.scss";

const DEBOUNCE_TIME = 150;

const ROLE_LABELS: Record<TextRole, MessageDescriptor> = {
  name: msg`Name`,
  prefix: msg`Prefix`,
  placement: msg`Placement`,
};

// What a text with no color of its own and no fill is drawn in.
const DEFAULT_TEXT_COLOR = "#ffffff";

type TextColorProps = {
  target: TextTarget;
  /** The color the user gave the text, if any. */
  color: string | undefined;
  /** The color the design draws it in otherwise. */
  templateColor: string | undefined;
};

/** A text's color swatch. Once the user has picked a color of their own
 *  the swatch is ringed, and its picker offers the way back to the design's
 *  color: nothing appears beside the swatch, so the row never moves. */
const TextColor = ({ target, color, templateColor }: TextColorProps) => {
  const { t } = useLinguiMacro();
  const dispatch = useCanvasStore((state) => state.dispatch);
  const setColor = (next: string | null) =>
    dispatch({ type: "SET_TEXT_COLOR", payload: { target, color: next } });

  return (
    <div
      className={cn(styles.color, { [styles.custom]: color !== undefined })}
      title={color !== undefined ? t`Custom color` : undefined}
    >
      <ColorInput
        className={styles.swatch}
        color={rgbStringToAlphaHex(
          color ?? templateColor ?? DEFAULT_TEXT_COLOR,
        )}
        onChange={setColor}
        // Offered only while the text has a color of its own.
        onReset={color !== undefined ? () => setColor(null) : undefined}
        resetLabel={t`Use the template's color`}
      />
    </div>
  );
};

type TextWeightProps = {
  target: TextTarget;
  /** The text's name, for screen readers. */
  name: string;
  /** The weight the user gave the text, if any. */
  weight: number | undefined;
  /** The weights the design draws it in otherwise. */
  templateWeights: number[];
};

const TextWeight = ({
  target,
  name,
  weight,
  templateWeights,
}: TextWeightProps) => {
  const { t } = useLinguiMacro();
  const fontFamily = useFontStore((state) => state.selectedFont);
  const setWeight = useSetTextWeight(target);

  return (
    <FontWeightSelect
      label={t`${name} font weight`}
      fontFamily={fontFamily}
      value={weight ?? null}
      templateWeights={templateWeights}
      onChange={setWeight}
    />
  );
};

/** Why the weights cannot be changed, for a font that has only one: about
 *  half of them. */
const SingleWeightHint = () => {
  const fontFamily = useFontStore((state) => state.selectedFont);
  const single = useFontStore(() => getFont(fontFamily)?.weights.length === 1);
  if (!single) return null;
  return (
    <p className={styles.hint}>
      <Trans>
        {fontFamily} comes in one weight. To change the weight, pick another
        font in the Design tab.
      </Trans>
    </p>
  );
};

type Props = {
  className?: string;
};

export const TextEditor = ({ className }: Props) => {
  const { _ } = useLingui();
  const textPalette = useCanvasStore((state) => state.design.textPalette);
  const design = useCanvasStore((state) => state.design);
  const playerRoles = useMemo(() => getPlayerTextRoles(design), [design]);
  const hasTexts = !!textPalette && Object.keys(textPalette).length > 0;
  const dispatch = useCanvasStore((state) => state.dispatch);

  const debouncedDispatch = useMemo(
    () =>
      debounce((id: string, text: string, name: string) => {
        dispatch({
          type: "UPDATE_TEXT_CONTENT",
          payload: { id, value: { text, name } },
        });
      }, DEBOUNCE_TIME),
    [dispatch],
  );

  const handleTextChange = (id: string, text: string, name: string) => {
    debouncedDispatch(id, text, name);
  };

  if (!hasTexts && playerRoles.length === 0) {
    return (
      <EditorPanel className={className}>
        <EditorCard className={styles.empty}>
          <p className={styles.emptyTitle}>
            <Trans>No text content defined in this design.</Trans>
          </p>
          <p className={styles.hint}>
            <Trans>Text content is configured in the design layout.</Trans>
          </p>
        </EditorCard>
      </EditorPanel>
    );
  }

  return (
    <EditorPanel className={className}>
      {hasTexts && (
        <EditorCard>
          <div className={styles.intro}>
            <h4 className={styles.title}>
              <Trans>Tournament Text</Trans>
            </h4>
            <p className={styles.hint}>
              <Trans>
                Select a field to insert live tournament details, such as its
                name or date.
              </Trans>
            </p>
            <SingleWeightHint />
          </div>

          <div className={styles.texts}>
            {Object.entries(textPalette).map(
              ([id, { text, name, color, fontWeight }]) => {
                const label = TEXT_LABELS[name];
                const translatedName = label ? _(label) : name;
                return (
                  <div key={id} className={styles.text}>
                    <div className={styles.textHeader}>
                      <span className={styles.textName}>{translatedName}</span>
                      <TextWeight
                        target={{ textId: id }}
                        name={translatedName}
                        weight={fontWeight}
                        templateWeights={getTemplateTextWeights(design, id)}
                      />
                      <TextColor
                        target={{ textId: id }}
                        color={color}
                        templateColor={getTemplateTextColor(design, id)}
                      />
                    </div>
                    <RichTextInput
                      aria-label={translatedName}
                      value={text}
                      onChange={(newText) =>
                        handleTextChange(id, newText, name)
                      }
                      placeholder={_(
                        msg`Enter ${translatedName.toLowerCase()}...`,
                      )}
                    />
                  </div>
                );
              },
            )}
          </div>
        </EditorCard>
      )}

      {playerRoles.length > 0 && (
        <EditorCard>
          <div className={styles.intro}>
            <h4 className={styles.title}>
              <Trans>Player Text</Trans>
            </h4>
            <p className={styles.hint}>
              <Trans>These apply to every player.</Trans>
            </p>
            {!hasTexts && <SingleWeightHint />}
          </div>
          <div className={styles.roles}>
            {playerRoles.map(({ role, color: templateColor }) => (
              <div key={role} className={styles.textHeader}>
                <span className={styles.roleName}>{_(ROLE_LABELS[role])}</span>
                <TextWeight
                  target={{ role }}
                  name={_(ROLE_LABELS[role])}
                  weight={design.textWeights?.[role]}
                  templateWeights={getTemplateRoleWeights(design, role)}
                />
                <TextColor
                  target={{ role }}
                  color={design.textColors?.[role]}
                  templateColor={templateColor}
                />
              </div>
            ))}
          </div>
        </EditorCard>
      )}
    </EditorPanel>
  );
};
