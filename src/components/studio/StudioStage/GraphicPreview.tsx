import { useRef, type Ref } from "react";
import { Layer, Stage } from "react-konva";
import type { Stage as KonvaStage } from "konva/lib/Stage";

import { RenderProfileContext } from "@/components/top8/Canvas/RenderProfileContext";
import { StaticScene } from "@/components/top8/Canvas/scene/StaticScene";
import { useElementSize } from "@/hooks/studio/useElementSize";
import { useThrottledValue } from "@/hooks/studio/useThrottledValue";
import { useStudioStore } from "@/store/studioStore";
import { getPreviewData } from "@/utils/studio/previewData";
import { OFFSCREEN_PROFILE } from "@/utils/top8/renderProfile";

import styles from "./GraphicPreview.module.scss";

// How often the preview follows the design while it is being dragged: the
// stage has the frames, the preview catches up a few times a second.
const FOLLOW_MS = 120;

type Props = {
  fontFamily: string;
  /** The stage, for whoever saves a picture of the template. */
  stageRef?: Ref<KonvaStage>;
};

/** The whole graphic, small, following every edit a moment behind. */
export const GraphicPreview = ({ fontFamily, stageRef }: Props) => {
  const frameRef = useRef<HTMLDivElement>(null);
  const room = useElementSize(frameRef);
  const design = useThrottledValue(
    useStudioStore((s) => s.design),
    FOLLOW_MS,
  );
  const dataset = useStudioStore((s) => s.dataset);
  const { players, tournament } = getPreviewData(dataset);

  const { width, height } = design.canvasSize;
  const scale = room ? room.width / width : 0;

  return (
    <div
      className={styles.frame}
      ref={frameRef}
      style={{ aspectRatio: `${width} / ${height}` }}
    >
      {scale > 0 && (
        <Stage
          ref={stageRef}
          width={width * scale}
          height={height * scale}
          scaleX={scale}
          scaleY={scale}
          listening={false}
        >
          <RenderProfileContext value={OFFSCREEN_PROFILE}>
            <Layer listening={false}>
              <StaticScene
                design={design}
                players={players}
                tournament={tournament}
                fontFamily={fontFamily}
              />
            </Layer>
          </RenderProfileContext>
        </Stage>
      )}
    </div>
  );
};
