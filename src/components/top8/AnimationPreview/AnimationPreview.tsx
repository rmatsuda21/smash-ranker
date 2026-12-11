import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Layer, Stage } from "react-konva";
import type { Stage as KonvaStage } from "konva/lib/Stage";
import { FaFilm, FaPause, FaPlay, FaXmark } from "react-icons/fa6";
import { Trans, useLingui } from "@lingui/react/macro";

import { Button } from "@/components/shared/Button/Button";
import { Modal } from "@/components/shared/Modal/Modal";
import { Spinner } from "@/components/shared/Spinner/Spinner";
import { AnimationSettingsFields } from "@/components/top8/AnimationPreview/AnimationSettingsFields";
import { RenderProfileContext } from "@/components/top8/Canvas/RenderProfileContext";
import { StaticScene } from "@/components/top8/Canvas/scene/StaticScene";
import {
  getAnimationSettings,
  resolveAnimation,
} from "@/consts/top8/animation";
import { useEffectiveCanvasSize } from "@/hooks/top8/useEffectiveCanvasSize";
import { useStagePlayer } from "@/hooks/top8/useStagePlayer";
import { useAnimationStore } from "@/store/animationStore";
import { useCanvasStore } from "@/store/canvasStore";
import { useFontStore } from "@/store/fontStore";
import { usePlayerStore } from "@/store/playerStore";
import { useTournamentStore } from "@/store/tournamentStore";
import { getPlaybackProfile } from "@/utils/top8/renderProfile";
import {
  applyBackingRatio,
  computeBackingRatio,
} from "@/utils/top8/stageBackingRatio";

import styles from "./AnimationPreview.module.scss";

/** Steps of the scrubber: fine enough that it glides. */
const SCRUB_STEPS = 1000;

const PreviewBody = ({ onClose }: { onClose: () => void }) => {
  const { t } = useLingui();
  const design = useCanvasStore((state) => state.design);
  const players = usePlayerStore((state) => state.players);
  const tournament = useTournamentStore((state) => state.info);
  const fontFamily = useFontStore((state) => state.displayedFont);
  const canvasSize = useEffectiveCanvasSize();
  const setExportingVideo = useAnimationStore(
    (state) => state.setExportingVideo,
  );

  // The stage is laid out at the design's size and scaled to fit the room
  // it is given, like the editor's.
  const frameRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState<number | null>(null);
  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const measure = () => {
      const { width, height } = frame.getBoundingClientRect();
      if (!width || !height) return;
      setScale(
        Math.min(width / canvasSize.width, height / canvasSize.height, 1),
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    return () => observer.disconnect();
  }, [canvasSize.width, canvasSize.height]);

  const [stage, setStage] = useState<KonvaStage | null>(null);
  const [isReady, setIsReady] = useState(false);
  // Layers take Konva's global pixel ratio when they are made, which is the
  // editor's; this stage is shown at another size.
  useEffect(() => {
    if (stage && scale !== null) {
      applyBackingRatio(stage, computeBackingRatio(scale), {
        shrinkHitCanvases: true,
      });
    }
  }, [stage, scale]);

  // Bitmaps as dense as the stage is shown, and no denser.
  const backingRatio = scale === null ? null : computeBackingRatio(scale);
  const profile = useMemo(
    () => getPlaybackProfile(backingRatio ?? 1),
    [backingRatio],
  );

  // The transport follows playback without a render per frame.
  const scrubRef = useRef<HTMLInputElement>(null);
  const timeRef = useRef<HTMLSpanElement>(null);
  // The same object until a setting changes: playback is rebuilt on a new one.
  const settings = useMemo(
    () =>
      getAnimationSettings({
        animation: design.animation,
        animationDefaults: design.animationDefaults,
      }),
    [design.animation, design.animationDefaults],
  );
  const durationRef = useRef(resolveAnimation(settings).loop);
  const scrubbing = useRef(false);
  const onFrame = useCallback((time: number, duration: number) => {
    durationRef.current = duration;
    if (scrubRef.current && !scrubbing.current) {
      scrubRef.current.value = String(
        Math.round((time / duration) * SCRUB_STEPS),
      );
    }
    if (timeRef.current) {
      timeRef.current.textContent = `${time.toFixed(1)} / ${duration.toFixed(1)} s`;
    }
  }, []);

  const { paused, setPaused, seek } = useStagePlayer({
    stage: isReady ? stage : null,
    settings,
    onFrame,
  });

  // Space plays and pauses, as in any player.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.code !== "Space") return;
      const target = event.target as HTMLElement | null;
      if (target?.closest("button, input, select, textarea")) return;
      event.preventDefault();
      setPaused((value) => !value);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setPaused]);

  return (
    <div className={styles.preview}>
      <header className={styles.header}>
        <div className={styles.heading}>
          <h2 id="animation-preview-title" className={styles.title}>
            <Trans>Animation preview</Trans>
          </h2>
          <p className={styles.note}>
            <Trans>Editing is paused while you preview.</Trans>
          </p>
        </div>
        <Button variant="subtle" size="sm" onClick={onClose}>
          <FaXmark size={12} />
          <Trans>Back to editing</Trans>
        </Button>
      </header>

      <div className={styles.body}>
        <div className={styles.viewer}>
          <div ref={frameRef} className={styles.frame}>
            {scale !== null && (
              <div
                className={styles.stageBox}
                style={{
                  width: canvasSize.width * scale,
                  height: canvasSize.height * scale,
                }}
              >
                <div
                  className={styles.stage}
                  style={{ transform: `scale(${scale})` }}
                >
                  <Stage
                    ref={setStage}
                    width={canvasSize.width}
                    height={canvasSize.height}
                    listening={false}
                  >
                    <RenderProfileContext value={profile}>
                      <Layer listening={false}>
                        <StaticScene
                          design={design}
                          players={players}
                          tournament={tournament}
                          fontFamily={fontFamily}
                          onReady={() => setIsReady(true)}
                        />
                      </Layer>
                    </RenderProfileContext>
                  </Stage>
                </div>
                {!isReady && (
                  <div className={styles.loading}>
                    <Spinner size={40} />
                  </div>
                )}
              </div>
            )}
          </div>

          <div className={styles.transport}>
            <button
              type="button"
              className={styles.playButton}
              onClick={() => setPaused(!paused)}
              aria-label={paused ? t`Play` : t`Pause`}
            >
              {paused ? <FaPlay size={14} /> : <FaPause size={14} />}
            </button>
            <input
              ref={scrubRef}
              className={styles.scrubber}
              type="range"
              min={0}
              max={SCRUB_STEPS}
              defaultValue={0}
              aria-label={t`Position in the loop`}
              onPointerDown={() => {
                scrubbing.current = true;
              }}
              onPointerUp={() => {
                scrubbing.current = false;
              }}
              onBlur={() => {
                scrubbing.current = false;
              }}
              onChange={(event) =>
                seek(
                  (Number(event.currentTarget.value) / SCRUB_STEPS) *
                    durationRef.current,
                )
              }
            />
            <span ref={timeRef} className={styles.time}>
              0.0 / {durationRef.current.toFixed(1)} s
            </span>
          </div>
        </div>

        <aside className={styles.panel}>
          <AnimationSettingsFields />
          <Button
            className={styles.export}
            fullWidth
            onClick={() => {
              onClose();
              setExportingVideo(true);
            }}
          >
            <FaFilm size={14} />
            <Trans>Export video</Trans>
          </Button>
        </aside>
      </div>
    </div>
  );
};

/**
 * The graphic's animation, played on a stage of its own over the editor,
 * with the settings that shape it. The editor underneath is inert while
 * this is open: playing on the editor's own canvas made every edit slow.
 */
export const AnimationPreview = () => {
  const previewing = useAnimationStore((state) => state.previewing);
  const setPreviewing = useAnimationStore((state) => state.setPreviewing);
  const close = useCallback(() => setPreviewing(false), [setPreviewing]);

  // Leaving the editor closes it, so coming back opens on the editor.
  useEffect(() => close, [close]);

  return (
    <Modal
      isOpen={previewing}
      onClose={close}
      aria-labelledby="animation-preview-title"
    >
      <PreviewBody onClose={close} />
    </Modal>
  );
};
