import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { msg } from "@lingui/core/macro";
import { useLingui } from "@lingui/react";
import { Trans } from "@lingui/react/macro";
import { Group, Layer, Rect, Stage, Transformer } from "react-konva";
import { LuMinus, LuPlus } from "react-icons/lu";
import type { KonvaEventObject, Node as KonvaNode } from "konva/lib/Node";
import type { Transformer as KonvaTransformer } from "konva/lib/shapes/Transformer";

import { Button } from "@/components/shared/Button/Button";
import { RenderProfileContext } from "@/components/top8/Canvas/RenderProfileContext";
import { PlayersContent } from "@/components/top8/Canvas/scene/PlayersContent";
import { StaticScene } from "@/components/top8/Canvas/scene/StaticScene";
import { useElementSize } from "@/hooks/studio/useElementSize";
import type { SceneDesign } from "@/hooks/top8/useSceneFactoryContext";
import { useStudioStore } from "@/store/studioStore";
import type { StudioLayer } from "@/types/studio/Studio";
import type { ElementConfig } from "@/types/top8/Design";
import type { ElementFactoryContext } from "@/types/top8/ElementFactory";
import { cardSlotOf, getLayerElements } from "@/utils/studio/elements";
import { getPreviewData } from "@/utils/studio/previewData";
import { OFFSCREEN_PROFILE } from "@/utils/top8/renderProfile";
import { getPlayerConfigs } from "@/utils/top8/scene";

import {
  ElementHandles,
  ElementsContent,
  STAGE_ACCENT,
  type ElementBoxes,
} from "./EditableElements";
import { SlotHandles } from "./SlotHandles";
import styles from "./StudioStage.module.scss";

// The stage is two layers. The scene (the design itself) is drawn read-only,
// with none of the ranker's selection wrappers and without Konva's
// perfect-draw buffering, which made a repaint five times slower. The overlay
// holds the handles and the transformer, so hovering, picking and the
// transformer's own redraws on every pointer move never repaint the scene.
const STUDIO_PROFILE = OFFSCREEN_PROFILE;
const LAYERS: StudioLayer[] = ["card", "tournament", "background"];

type LayerHandlers = {
  select: (id: string) => void;
  edit: (id: string, patch: Partial<ElementConfig>, key: string) => void;
  boxes: (boxes: ElementBoxes) => void;
};
const NO_BOXES: ElementBoxes = {};
const READ_ONLY = { editable: false, disableSelectable: true, tagIds: true };

// How far the stage zooms, as a multiple of the size that fits the room.
const MIN_ZOOM = 0.5;
const MAX_ZOOM = 8;
type View = { factor: number; x: number; y: number };
const FIT: View = { factor: 1, x: 0, y: 0 };

// Room kept around what is being edited, in screen pixels.
const PADDING = 56;

type Props = {
  /** The font to draw with, already loaded. */
  fontFamily: string;
};

export const StudioStage = ({ fontFamily }: Props) => {
  const { _ } = useLingui();
  const containerRef = useRef<HTMLDivElement>(null);
  const room = useElementSize(containerRef);
  const transformerRef = useRef<KonvaTransformer>(null);
  const [target, setTarget] = useState<KonvaNode | null>(null);
  // Where each layer's elements were drawn, as the scene reports it.
  const [boxes, setBoxes] = useState<
    Partial<Record<StudioLayer, ElementBoxes>>
  >({});

  const design = useStudioStore((s) => s.design);
  const step = useStudioStore((s) => s.step);
  const selection = useStudioStore((s) => s.selection);
  const slot = useStudioStore((s) => s.slot);
  const dataset = useStudioStore((s) => s.dataset);
  const select = useStudioStore((s) => s.select);
  const setSlot = useStudioStore((s) => s.setSlot);
  const editElement = useStudioStore((s) => s.editElement);
  const editSlot = useStudioStore((s) => s.editSlot);

  const { players, tournament } = getPreviewData(dataset);

  const factorRef = useRef(1);
  useEffect(() => {
    factorRef.current = view.factor;
  });

  const {
    colorPalette,
    textPalette,
    gradientPalette,
    textColors,
    textWeights,
    bgAssetId,
    bgImageDarkness,
    characterScale,
    containCharacters,
  } = design;
  const sceneDesign = useMemo<SceneDesign>(
    () => ({
      colorPalette,
      textPalette,
      gradientPalette,
      textColors,
      textWeights,
      bgAssetId,
      bgImageDarkness,
      characterScale,
      containCharacters,
    }),
    [
      colorPalette,
      textPalette,
      gradientPalette,
      textColors,
      textWeights,
      bgAssetId,
      bgImageDarkness,
      characterScale,
      containCharacters,
    ],
  );

  const configs = useMemo(
    () =>
      getPlayerConfigs(
        design.basePlayer,
        design.players,
        design.dynamicPlayerHeight,
        players,
        fontFamily,
        0,
        design.playerTable,
        design.collapsibleBand,
        design.textWeights,
      ),
    [
      design.basePlayer,
      design.players,
      design.dynamicPlayerHeight,
      design.playerTable,
      design.collapsibleBand,
      design.textWeights,
      players,
      fontFamily,
    ],
  );

  const slotIndex = Math.min(slot, Math.max(0, configs.length - 1));
  // The card being edited: the shown slot's own, at its own size, or the
  // shared one at the shared size.
  const cardSlot = cardSlotOf(design, slotIndex);
  const cardSize =
    (cardSlot !== null && design.players[cardSlot]?.size) ||
    design.basePlayer.size;
  const cardElements = getLayerElements(design, "card", cardSlot);
  const cardWidth = cardSize.width;
  const cardHeight = cardSize.height;
  const cardBounds = useMemo(
    () => ({ width: cardWidth, height: cardHeight }),
    [cardWidth, cardHeight],
  );
  const canvasSize = design.canvasSize;
  const scene = step === "card" ? cardBounds : canvasSize;

  // A step, and a card or canvas of another size, starts with all of it in
  // view.
  const [view, setView] = useState(FIT);
  const viewKey = `${step}:${scene.width}x${scene.height}`;
  const [viewOf, setViewOf] = useState(viewKey);
  if (viewOf !== viewKey) {
    setViewOf(viewKey);
    setView(FIT);
  }

  const fit = room
    ? Math.max(
        0.05,
        Math.min(
          (room.width - PADDING * 2) / scene.width,
          (room.height - PADDING * 2) / scene.height,
        ),
      )
    : 1;
  const zoom = fit * view.factor;
  const originX = room ? (room.width - scene.width * zoom) / 2 + view.x : 0;
  const originY = room ? (room.height - scene.height * zoom) / 2 + view.y : 0;

  // Zooms about a point of the stage's box (its middle when none is given),
  // so what is under the pointer stays under it.
  const zoomTo = useCallback(
    (factor: number, at?: { x: number; y: number }) => {
      if (!room) return;
      setView((current) => {
        const next = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, factor));
        if (next === current.factor) return current;
        const centre = { x: room.width / 2, y: room.height / 2 };
        const point = at ?? centre;
        const ratio = next / current.factor;
        return {
          factor: next,
          x: (point.x - centre.x) * (1 - ratio) + current.x * ratio,
          y: (point.y - centre.y) * (1 - ratio) + current.y * ratio,
        };
      });
    },
    [room],
  );

  const setFactorAt = useCallback(
    (multiplier: number, at: { x: number; y: number }) =>
      zoomTo(factorRef.current * multiplier, at),
    [zoomTo],
  );

  // Ctrl or Cmd with the wheel (a trackpad pinch) zooms; the wheel alone
  // moves the view. React's wheel listener is passive, so this one is added
  // by hand to stop the page scrolling or zooming with it.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      if (event.ctrlKey || event.metaKey) {
        const box = container.getBoundingClientRect();
        const at = { x: event.clientX - box.left, y: event.clientY - box.top };
        setFactorAt(Math.exp(-event.deltaY * 0.01), at);
      } else {
        setView((current) => ({
          ...current,
          x: current.x - event.deltaX,
          y: current.y - event.deltaY,
        }));
      }
    };
    container.addEventListener("wheel", onWheel, { passive: false });
    return () => container.removeEventListener("wheel", onWheel);
  }, [setFactorAt]);

  const player = players[slotIndex];
  const cardContext = useMemo<ElementFactoryContext>(
    () => ({
      options: READ_ONLY,
      fontFamily,
      player,
      containerSize: cardBounds,
      design: sceneDesign,
    }),
    [fontFamily, player, cardBounds, sceneDesign],
  );
  const canvasContext = useMemo<ElementFactoryContext>(
    () => ({
      options: READ_ONLY,
      fontFamily,
      tournament,
      containerSize: canvasSize,
      design: sceneDesign,
    }),
    [fontFamily, tournament, canvasSize, sceneDesign],
  );

  // One transformer for whatever is selected: a card part, a backdrop
  // element or, in the layout step, a slot.
  useEffect(() => {
    const transformer = transformerRef.current;
    if (!transformer) return;
    transformer.nodes(target ? [target] : []);
    transformer.getLayer()?.batchDraw();
  }, [target]);

  const selectedIn = (layer: StudioLayer) =>
    selection?.layer === layer ? selection.id : null;

  const handlers = useMemo(() => {
    const make = (layer: StudioLayer): LayerHandlers => ({
      select: (id) => select({ layer, id }),
      edit: (id, patch, key) => editElement(layer, id, patch, key),
      boxes: (next) => setBoxes((current) => ({ ...current, [layer]: next })),
    });
    return Object.fromEntries(
      LAYERS.map((layer) => [layer, make(layer)]),
    ) as Record<StudioLayer, LayerHandlers>;
  }, [select, editElement]);

  const content = (layer: StudioLayer, elements: ElementConfig[]) => (
    <ElementsContent
      elements={elements}
      context={layer === "card" ? cardContext : canvasContext}
      onBoxes={handlers[layer].boxes}
    />
  );

  const handles = (layer: StudioLayer, elements: ElementConfig[]) => (
    <ElementHandles
      elements={elements}
      boxes={boxes[layer] ?? NO_BOXES}
      bounds={layer === "card" ? cardBounds : canvasSize}
      zoom={zoom}
      selectedId={selectedIn(layer)}
      onSelect={handlers[layer].select}
      onEdit={handlers[layer].edit}
      onSelectedNode={setTarget}
    />
  );

  const handleStageDown = useCallback(
    (event: KonvaEventObject<MouseEvent | TouchEvent>) => {
      if (event.target === event.target.getStage()) select(null);
    },
    [select],
  );

  const percent = Math.round(view.factor * 100);

  return (
    <div className={styles.stage} ref={containerRef}>
      <div className={styles.zoom}>
        <Button
          variant="ghost"
          size="sm"
          tooltip={_(msg`Zoom out`)}
          aria-label={_(msg`Zoom out`)}
          disabled={view.factor <= MIN_ZOOM}
          onClick={() => zoomTo(view.factor / 1.25)}
        >
          <LuMinus />
        </Button>
        <span className={styles.zoomValue}>{percent}%</span>
        <Button
          variant="ghost"
          size="sm"
          tooltip={_(msg`Zoom in`)}
          aria-label={_(msg`Zoom in`)}
          disabled={view.factor >= MAX_ZOOM}
          onClick={() => zoomTo(view.factor * 1.25)}
        >
          <LuPlus />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          disabled={view === FIT}
          onClick={() => setView(FIT)}
        >
          <Trans>Fit</Trans>
        </Button>
      </div>
      {room && (
        <Stage
          width={room.width}
          height={room.height}
          onMouseDown={handleStageDown}
          onTouchStart={handleStageDown}
        >
          <RenderProfileContext value={STUDIO_PROFILE}>
            <Layer listening={false}>
              <Group x={originX} y={originY} scaleX={zoom} scaleY={zoom}>
                {step === "card" && content("card", cardElements)}

                {step === "backdrop" && (
                  <>
                    {content("background", design.background.elements)}
                    <PlayersContent
                      players={players}
                      configs={configs}
                      reverseZOrder={design.reversePlayerZOrder}
                      canvasSize={canvasSize}
                      design={sceneDesign}
                      fontFamily={fontFamily}
                    />
                    {content("tournament", design.tournament.elements)}
                  </>
                )}

                {step === "layout" && (
                  <StaticScene
                    design={design}
                    players={players}
                    tournament={tournament}
                    fontFamily={fontFamily}
                  />
                )}
              </Group>
            </Layer>

            <Layer>
              <Group x={originX} y={originY} scaleX={zoom} scaleY={zoom}>
                {step === "card" && (
                  <>
                    {handles("card", cardElements)}
                    <Rect
                      width={cardBounds.width}
                      height={cardBounds.height}
                      stroke={STAGE_ACCENT}
                      strokeWidth={1}
                      opacity={0.5}
                      dash={[4, 4]}
                      strokeScaleEnabled={false}
                      perfectDrawEnabled={false}
                      listening={false}
                    />
                  </>
                )}

                {step === "backdrop" && (
                  <>
                    {handles("background", design.background.elements)}
                    {handles("tournament", design.tournament.elements)}
                  </>
                )}

                {step === "layout" && (
                  <SlotHandles
                    design={design}
                    configs={configs}
                    selected={slotIndex}
                    zoom={zoom}
                    onSelect={setSlot}
                    onEdit={editSlot}
                    onSelectedNode={setTarget}
                  />
                )}
              </Group>

              <Transformer
                ref={transformerRef}
                rotateEnabled={false}
                flipEnabled={false}
                ignoreStroke
                keepRatio={step === "layout"}
                enabledAnchors={
                  step === "layout"
                    ? ["top-left", "top-right", "bottom-left", "bottom-right"]
                    : undefined
                }
                anchorSize={9}
                anchorCornerRadius={2}
                anchorStroke={STAGE_ACCENT}
                borderStroke={STAGE_ACCENT}
                borderStrokeWidth={1.5}
                boundBoxFunc={(oldBox, newBox) =>
                  newBox.width < 8 || newBox.height < 8 ? oldBox : newBox
                }
              />
            </Layer>
          </RenderProfileContext>
        </Stage>
      )}
    </div>
  );
};
