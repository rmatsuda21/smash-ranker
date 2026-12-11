import { useEffect, useRef, useState } from "react";
import type { Stage } from "konva/lib/Stage";

import type { AnimationSettings } from "@/types/top8/Design";
import {
  createStagePlayer,
  type StagePlayer,
} from "@/utils/top8/animation/stagePlayback";

/** How long a setting has to rest before playback takes it up: a slider
 *  drag is a change per frame, and each one bakes the art again. */
const SETTINGS_DELAY_MS = 150;

type Options = {
  /** The stage to play, once its scene has loaded. */
  stage: Stage | null;
  settings: AnimationSettings | undefined;
  onFrame: (time: number, duration: number) => void;
};

/** Plays `stage`'s animation for as long as the component is mounted, with
 *  pause and seek. */
export const useStagePlayer = ({ stage, settings, onFrame }: Options) => {
  const [paused, setPaused] = useState(false);
  const player = useRef<StagePlayer | null>(null);
  const onFrameRef = useRef(onFrame);
  onFrameRef.current = onFrame;
  const settingsRef = useRef(settings);
  const applied = useRef(settings);

  useEffect(() => {
    if (!stage) return;
    applied.current = settingsRef.current;
    const created = createStagePlayer(stage, {
      settings: settingsRef.current,
      onFrame: (time, duration) => onFrameRef.current(time, duration),
    });
    player.current = created;
    return () => {
      created.stop();
      player.current = null;
    };
  }, [stage]);

  useEffect(() => {
    settingsRef.current = settings;
    if (applied.current === settings) return;
    const timer = setTimeout(() => {
      applied.current = settings;
      player.current?.setSettings(settings);
    }, SETTINGS_DELAY_MS);
    return () => clearTimeout(timer);
  }, [settings]);

  useEffect(() => {
    player.current?.setPaused(paused);
  }, [paused, stage]);

  return {
    paused,
    setPaused,
    seek: (time: number) => player.current?.seek(time),
  };
};
