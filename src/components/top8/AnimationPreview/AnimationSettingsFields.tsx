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
  isDefaultAnimation,
  resolveAnimation,
} from "@/consts/top8/animation";
import { useCanvasStore } from "@/store/canvasStore";
import type { AnimationSettings } from "@/types/top8/Design";

import styles from "./AnimationPreview.module.scss";

const LOOP_OPTIONS = ANIMATION_LOOP_OPTIONS.map((seconds) => ({
  value: String(seconds),
  label: `${seconds}s`,
}));

/** How the graphic moves: speed, how far the art floats, the loop's length
 *  and whether the template's own parts move. Saved with the design. */
export const AnimationSettingsFields = () => {
  const { t } = useLingui();
  const dispatch = useCanvasStore((state) => state.dispatch);
  const stored = useCanvasStore((state) => state.design.animation);

  const settings = resolveAnimation(stored);
  const set = (payload: AnimationSettings) =>
    dispatch({ type: "SET_ANIMATION", payload });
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
      <div className={styles.slider}>
        <Slider
          label={
            <span className={styles.sliderLabel}>
              <Trans>Character float</Trans>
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
      {!isDefaultAnimation(stored) && (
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
