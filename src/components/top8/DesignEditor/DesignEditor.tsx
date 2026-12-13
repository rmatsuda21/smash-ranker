import { Trans } from "@lingui/react/macro";

import { FontSelect } from "@/components/top8/DesignEditor/FontSelect/FontSelect";
import { CustomFontManager } from "@/components/top8/DesignEditor/CustomFontManager/CustomFontManager";
import { useCanvasStore } from "@/store/canvasStore";
import { usePlayerStore } from "@/store/playerStore";
import { useTournamentStore } from "@/store/tournamentStore";
import { GAMES } from "@/consts/games";
import { RenderStyleSwitch } from "@/components/shared/RenderStyleSwitch/RenderStyleSwitch";
import { ColorPaletteEditor } from "@/components/top8/DesignEditor/ColorPaletteEditor/ColorPaletteEditor";
import { GradientPaletteEditor } from "@/components/top8/DesignEditor/GradientEditor/GradientEditor";
import { AnimationCard } from "@/components/top8/DesignEditor/AnimationCard/AnimationCard";
import { useIsAnimatedDesign } from "@/hooks/top8/useIsAnimatedDesign";
import { AssetSelector } from "@/components/top8/AssetSelector/AssetSelector";
import { Slider } from "@/components/shared/Slider/Slider";
import { Button } from "@/components/shared/Button/Button";
import { Checkbox } from "@/components/shared/Checkbox/Checkbox";
import { hasCharacterOverflow } from "@/utils/top8/characterOverflow";
import { getTeamLayout, type TeamLayout } from "@/utils/top8/teamLayout";
import { RadioGroup } from "@/components/shared/RadioGroup/RadioGroup";
import {
  CHARACTER_SCALE_MAX,
  CHARACTER_SCALE_MIN,
  CHARACTER_SCALE_STEP,
} from "@/consts/top8/characterScale";
import {
  EditorCard,
  EditorPanel,
  FieldGroup,
} from "@/components/top8/EditorForm/EditorForm";

import styles from "./DesignEditor.module.scss";

type Props = {
  className?: string;
};

export const DesignEditor = ({ className }: Props) => {
  const canvasDispatch = useCanvasStore((state) => state.dispatch);
  const bgAssetId = useCanvasStore((state) => state.design.bgAssetId);
  const bgImageDarkness = useCanvasStore(
    (state) => state.design.bgImageDarkness ?? 0,
  );
  const game = useTournamentStore((state) => state.game);
  const renderStyle = usePlayerStore((state) => state.renderStyle);
  const playerDispatch = usePlayerStore((state) => state.dispatch);
  const characterScale = useCanvasStore(
    (state) => state.design.characterScale ?? 1,
  );
  const containCharacters = useCanvasStore(
    (state) => !!state.design.containCharacters,
  );
  // Only a design whose art reaches past its cards has anything to contain.
  const canContain = useCanvasStore((state) =>
    hasCharacterOverflow(state.design),
  );
  // Only a design that draws every player of a team has a layout to pick.
  const teamLayout = useCanvasStore((state) => getTeamLayout(state.design));
  const hasAnimation = useIsAnimatedDesign();
  const darknessPercent = Math.round(bgImageDarkness * 100);
  const characterPercent = Math.round(characterScale * 100);
  const setCharacterScale = (scale: number) =>
    canvasDispatch({ type: "SET_CHARACTER_SCALE", payload: scale });

  return (
    <EditorPanel className={className}>
      <EditorCard title={<Trans>Character Art</Trans>}>
        {/* One style for every player; only for a game with more than one. */}
        {GAMES[game].renderStyles.length > 1 && (
          <RenderStyleSwitch
            className={styles.renderStyle}
            game={game}
            value={renderStyle}
            onChange={(value) =>
              playerDispatch({ type: "SET_RENDER_STYLE", payload: value })
            }
          />
        )}
        <div className={styles.slider}>
          <Slider
            label={
              <span className={styles.sliderLabel}>
                <Trans>Character size</Trans>
                <span className={styles.sliderValue}>{characterPercent}%</span>
              </span>
            }
            min={CHARACTER_SCALE_MIN * 100}
            max={CHARACTER_SCALE_MAX * 100}
            step={CHARACTER_SCALE_STEP * 100}
            value={characterPercent}
            onValueChange={(value) => setCharacterScale(value / 100)}
          />
        </div>
        {characterPercent !== 100 && (
          <Button
            className={styles.reset}
            variant="subtle"
            size="sm"
            onClick={() => setCharacterScale(1)}
          >
            <Trans>Reset size</Trans>
          </Button>
        )}
        {canContain && (
          <Checkbox
            size="sm"
            checked={containCharacters}
            onChange={(checked) =>
              canvasDispatch({
                type: "SET_CONTAIN_CHARACTERS",
                payload: checked,
              })
            }
            label={<Trans>Keep characters inside their cards</Trans>}
          />
        )}
      </EditorCard>

      {teamLayout && (
        <EditorCard title={<Trans>Teams</Trans>}>
          <FieldGroup label={<Trans>Players of a team</Trans>}>
            <RadioGroup<TeamLayout>
              className={styles.renderStyle}
              value={teamLayout}
              onChange={(value) =>
                canvasDispatch({ type: "SET_TEAM_LAYOUT", payload: value })
              }
              options={[
                { value: "flow", label: <Trans>Side by side</Trans> },
                { value: "lines", label: <Trans>One per line</Trans> },
              ]}
            />
          </FieldGroup>
        </EditorCard>
      )}

      {hasAnimation && <AnimationCard />}

      <EditorCard title={<Trans>Font</Trans>}>
        <FontSelect />
        <FieldGroup label={<Trans>Custom Fonts</Trans>}>
          <CustomFontManager />
        </FieldGroup>
      </EditorCard>

      <EditorCard title={<Trans>Background Image</Trans>}>
        <AssetSelector
          selectedSrc={bgAssetId}
          onSelect={(id) => {
            canvasDispatch({
              type: "SET_BACKGROUND_IMG",
              payload: id,
            });
          }}
          onClear={() => {
            canvasDispatch({
              type: "CLEAR_BACKGROUND_IMG",
            });
          }}
        />
        {bgAssetId && (
          <div className={styles.slider}>
            <Slider
              label={
                <span className={styles.sliderLabel}>
                  <Trans>Image darkness</Trans>
                  <span className={styles.sliderValue}>{darknessPercent}%</span>
                </span>
              }
              min={0}
              max={100}
              value={darknessPercent}
              onValueChange={(value) => {
                canvasDispatch({
                  type: "SET_BACKGROUND_IMAGE_DARKNESS",
                  payload: value / 100,
                });
              }}
            />
          </div>
        )}
      </EditorCard>

      <EditorCard title={<Trans>Color Palette</Trans>}>
        <ColorPaletteEditor />
        <GradientPaletteEditor />
      </EditorCard>
    </EditorPanel>
  );
};
