import { Trans, useLingui } from "@lingui/react/macro";

import { Button } from "@/components/shared/Button/Button";
import { Checkbox } from "@/components/shared/Checkbox/Checkbox";
import { RadioGroup } from "@/components/shared/RadioGroup/RadioGroup";
import { Slider } from "@/components/shared/Slider/Slider";
import { FieldGroup } from "@/components/top8/EditorForm/EditorForm";
import {
  ANIMATION_FLOAT_MAX,
  ANIMATION_FLOAT_MIN,
  ANIMATION_FLOAT_STEP,
  ANIMATION_LOOP_OPTIONS,
  ANIMATION_SPEED_MAX,
  ANIMATION_SPEED_MIN,
  ANIMATION_SPEED_STEP,
  CHARACTER_MOTIONS,
  getAnimationSettings,
  isDefaultAnimation,
  resolveAnimation,
} from "@/consts/top8/animation";
import { useCanvasStore } from "@/store/canvasStore";
import type { AnimationSettings, CharacterMotion } from "@/types/top8/Design";

import styles from "./AnimationPreview.module.scss";

const LOOP_OPTIONS = ANIMATION_LOOP_OPTIONS.map((seconds) => ({
  value: String(seconds),
  label: `${seconds}s`,
}));

/** How the graphic moves: speed, how the art moves and how far, the loop's length
 *  and whether the template's own parts move. Saved with the design. */
export const AnimationSettingsFields = () => {
  const { t } = useLingui();
  const dispatch = useCanvasStore((state) => state.dispatch);
  const stored = useCanvasStore((state) => state.design.animation);
  const defaults = useCanvasStore((state) => state.design.animationDefaults);
  const design = { animation: stored, animationDefaults: defaults };

  const settings = resolveAnimation(getAnimationSettings(design));
  const set = (payload: AnimationSettings) =>
    dispatch({ type: "SET_ANIMATION", payload });
  const motionLabels: Record<CharacterMotion, string> = {
    breathe: t`Breathe`,
    drift: t`Drift`,
    float: t`Float`,
    rock: t`Rock`,
    sweep: t`Light sweep`,
  };
  const toggleArt = (motion: CharacterMotion, on: boolean) =>
    set({
      art: on
        ? [...settings.art, motion]
        : settings.art.filter((chosen) => chosen !== motion),
    });
  const speedPercent = Math.round(settings.speed * 100);
  const floatPercent = Math.round(settings.float * 100);

  return (
    <div className={styles.fields}>
      <div className={styles.slider}>
        <Slider
          label={
            <span className={styles.sliderLabel}>
              <Trans>Speed</Trans>
              <span className={styles.sliderValue}>{speedPercent}%</span>
            </span>
          }
          min={ANIMATION_SPEED_MIN * 100}
          max={ANIMATION_SPEED_MAX * 100}
          step={ANIMATION_SPEED_STEP * 100}
          value={speedPercent}
          onValueChange={(value) => set({ speed: value / 100 })}
        />
      </div>
      <FieldGroup label={<Trans>Character motion</Trans>}>
        <div className={styles.motions}>
          {CHARACTER_MOTIONS.map((motion) => (
            <Checkbox
              key={motion}
              size="sm"
              checked={settings.art.includes(motion)}
              onChange={(checked) => toggleArt(motion, checked)}
              label={motionLabels[motion]}
            />
          ))}
        </div>
      </FieldGroup>
      <div className={styles.slider}>
        <Slider
          label={
            <span className={styles.sliderLabel}>
              <Trans>Motion strength</Trans>
              <span className={styles.sliderValue}>
                {floatPercent === 0 ? t`Off` : `${floatPercent}%`}
              </span>
            </span>
          }
          min={ANIMATION_FLOAT_MIN * 100}
          max={ANIMATION_FLOAT_MAX * 100}
          step={ANIMATION_FLOAT_STEP * 100}
          value={floatPercent}
          onValueChange={(value) => set({ float: value / 100 })}
        />
      </div>
      <FieldGroup label={<Trans>Loop length</Trans>}>
        <RadioGroup
          className={styles.loop}
          options={LOOP_OPTIONS}
          value={String(settings.loop)}
          onChange={(value) => set({ loop: Number(value) })}
        />
      </FieldGroup>
      <Checkbox
        size="sm"
        checked={settings.motion}
        onChange={(checked) => set({ motion: checked })}
        label={<Trans>Template motion</Trans>}
      />
      {!isDefaultAnimation(design) && (
        <Button
          className={styles.reset}
          variant="subtle"
          size="sm"
          onClick={() => dispatch({ type: "SET_ANIMATION", payload: null })}
        >
          <Trans>Reset animation</Trans>
        </Button>
      )}
    </div>
  );
};
