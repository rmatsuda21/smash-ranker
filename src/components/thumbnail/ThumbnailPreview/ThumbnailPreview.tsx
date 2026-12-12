import { useEffect, useLayoutEffect, useRef, useState } from "react";
import cn from "classnames";
import { useLingui } from "@lingui/react/macro";

import {
  MAX_ART_ZOOM,
  MIN_ART_ZOOM,
  THUMBNAIL_HEIGHT,
  THUMBNAIL_WIDTH,
} from "@/consts/thumbnail/thumbnail";
import { useLatestCallback } from "@/hooks/useLatestCallback";
import { selectCurrentMatch, useThumbnailStore } from "@/store/thumbnailStore";
import { drawThumbnail } from "@/utils/thumbnail/drawThumbnail";
import type { ThumbnailTextRole } from "@/types/thumbnail/Thumbnail";
import type {
  ThumbnailHit,
  ThumbnailAssets,
  ThumbnailScene,
} from "@/utils/thumbnail/painter";
import { clampLogoScale, getLogoPlace } from "@/utils/thumbnail/logoPlace";
import { getThumbnailTemplate } from "@/utils/thumbnail/templates";

import styles from "./ThumbnailPreview.module.scss";

type Props = {
  scene: ThumbnailScene;
  assets: ThumbnailAssets;
  className?: string;
  // A text was clicked (not dragged from).
  onPickText?: (role: ThumbnailTextRole) => void;
  // The text being styled, outlined while its controls are open.
  selectedText?: ThumbnailTextRole | null;
};

// Something on the thumbnail the pointer can be over or hold: a text (by
// its role), the logo or a player's art.
type Target = ThumbnailHit["role"];

const isArt = (target: Target): target is "art0" | "art1" =>
  target === "art0" || target === "art1";

// Room between a text and its outline, in template pixels.
const TEXT_PAD = 8;

// A target's boxes as CSS positions over the canvas, cut to the thumbnail.
const outlineBoxes = (hits: ThumbnailHit[], target: Target | null) =>
  hits.flatMap(({ role, rect }) => {
    if (role !== target) return [];
    const pad = isArt(role) || role === "logo" ? 0 : TEXT_PAD;
    const left = Math.max(0, rect.x - pad);
    const top = Math.max(0, rect.y - pad);
    const right = Math.min(THUMBNAIL_WIDTH, rect.x + rect.w + pad);
    const bottom = Math.min(THUMBNAIL_HEIGHT, rect.y + rect.h + pad);
    if (right <= left || bottom <= top) return [];
    return [
      {
        left: `${(left / THUMBNAIL_WIDTH) * 100}%`,
        top: `${(top / THUMBNAIL_HEIGHT) * 100}%`,
        width: `${((right - left) / THUMBNAIL_WIDTH) * 100}%`,
        height: `${((bottom - top) / THUMBNAIL_HEIGHT) * 100}%`,
      },
    ];
  });

// A press that moves less than this, in screen pixels, is a click.
const CLICK_SLOP = 4;
// How far outside a text's box a click still picks it, in template pixels.
const HIT_MARGIN = 10;

// Sharper than the saved image on a dense screen, where the preview is
// shown larger than 1280 device pixels.
const BACKING_SCALE = Math.min(window.devicePixelRatio || 1, 1.5);

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

// What a press took hold of: a player's art (by its side), the logo, or a
// text, which does not move: the press is a click on it, and never drags
// the art behind it. `origin` is the offset it had; `centre` is where the
// logo's middle was.
type Drag = {
  target: 0 | 1 | "logo" | "text";
  startX: number;
  startY: number;
  origin: { x: number; y: number };
  centre: { x: number; y: number };
};

// The live thumbnail. Each character can be dragged around its half and
// resized with the wheel, and so can the logo.
export const ThumbnailPreview = ({
  scene,
  assets,
  className,
  onPickText,
  selectedText = null,
}: Props) => {
  const { t } = useLingui();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dragRef = useRef<Drag | null>(null);
  // Where everything was drawn last, for picking and for the outlines.
  const [hits, setHits] = useState<ThumbnailHit[]>([]);
  // What the pointer is over, and what a drag is moving: outlined on top of
  // the canvas, never drawn into it, so they are not in the saved image.
  const [hovered, setHovered] = useState<Target | null>(null);
  const [dragging, setDragging] = useState<Target | null>(null);
  const updateSide = useThumbnailStore((s) => s.updateSide);
  const updateLogoPlace = useThumbnailStore((s) => s.updateLogoPlace);

  const pointAt = (clientX: number, clientY: number) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * THUMBNAIL_WIDTH,
      y: ((clientY - rect.top) / rect.height) * THUMBNAIL_HEIGHT,
    };
  };

  // The logo's box, when the point of the screen is on it.
  const logoAt = (clientX: number, clientY: number) => {
    const { x, y } = pointAt(clientX, clientY);
    const box = hits.find((hit) => hit.role === "logo")?.rect;
    return box &&
      x >= box.x &&
      x <= box.x + box.w &&
      y >= box.y &&
      y <= box.y + box.h
      ? box
      : null;
  };

  const currentLogoPlace = () =>
    getLogoPlace(useThumbnailStore.getState().look);

  useLayoutEffect(() => {
    if (canvasRef.current) {
      setHits(drawThumbnail(canvasRef.current, scene, assets));
    }
  }, [scene, assets]);

  // Which player's art is under a point of the screen.
  const sideAt = (clientX: number, clientY: number): 0 | 1 => {
    const rect = canvasRef.current!.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * THUMBNAIL_WIDTH;
    const y = ((clientY - rect.top) / rect.height) * THUMBNAIL_HEIGHT;
    const boxes = getThumbnailTemplate(scene.look.templateId).artBoxes;
    const hit = boxes.findIndex(
      (box) =>
        x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h,
    );
    if (hit === 0 || hit === 1) return hit;
    return x < THUMBNAIL_WIDTH / 2 ? 0 : 1;
  };

  const currentSide = (index: 0 | 1) =>
    selectCurrentMatch(useThumbnailStore.getState()).sides[index];

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0) return;
    const start = { startX: e.clientX, startY: e.clientY };
    // The logo is drawn over the art, so it is what a press on it takes.
    const logo = logoAt(e.clientX, e.clientY);
    if (logo) {
      const { x, y } = currentLogoPlace();
      dragRef.current = {
        ...start,
        target: "logo",
        origin: { x, y },
        centre: { x: logo.x + logo.w / 2, y: logo.y + logo.h / 2 },
      };
    } else if (onPickText && textAt(e.clientX, e.clientY)) {
      dragRef.current = {
        ...start,
        target: "text",
        origin: { x: 0, y: 0 },
        centre: { x: 0, y: 0 },
      };
    } else {
      const index = sideAt(e.clientX, e.clientY);
      dragRef.current = {
        ...start,
        target: index,
        origin: currentSide(index).offset,
        centre: { x: 0, y: 0 },
      };
    }
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  // What a press at a point of the screen would act on.
  const targetAt = (clientX: number, clientY: number): Target => {
    if (logoAt(clientX, clientY)) return "logo";
    const text = onPickText && textAt(clientX, clientY);
    if (text) return text;
    return sideAt(clientX, clientY) === 0 ? "art0" : "art1";
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    if (!drag) {
      // A finger has nothing to hover with.
      if (e.pointerType !== "touch") {
        setHovered(targetAt(e.clientX, e.clientY));
      }
      return;
    }
    if (drag.target === "text") return;
    if (
      Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) >= CLICK_SLOP
    ) {
      setDragging(
        drag.target === "logo" ? "logo" : drag.target === 0 ? "art0" : "art1",
      );
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const perPixel = THUMBNAIL_WIDTH / rect.width;
    if (drag.target === "logo") {
      // Its middle stays on the thumbnail, so it can always be found again.
      const dx = (e.clientX - drag.startX) * perPixel;
      const dy = (e.clientY - drag.startY) * perPixel;
      updateLogoPlace(
        {
          x:
            drag.origin.x +
            clamp(drag.centre.x + dx, 0, THUMBNAIL_WIDTH) -
            drag.centre.x,
          y:
            drag.origin.y +
            clamp(drag.centre.y + dy, 0, THUMBNAIL_HEIGHT) -
            drag.centre.y,
        },
        "move",
      );
      return;
    }
    const box = getThumbnailTemplate(scene.look.templateId).artBoxes[
      drag.target
    ];
    updateSide(
      drag.target,
      {
        offset: {
          x: clamp(
            drag.origin.x + ((e.clientX - drag.startX) * perPixel) / box.w,
            -1,
            1,
          ),
          y: clamp(
            drag.origin.y + ((e.clientY - drag.startY) * perPixel) / box.h,
            -1,
            1,
          ),
        },
      },
      "offset",
    );
  };

  // The text under a point of the screen: the last drawn is on top.
  const textAt = (clientX: number, clientY: number) => {
    const { x, y } = pointAt(clientX, clientY);
    for (const { role, rect: box } of [...hits].reverse()) {
      if (
        role !== "logo" &&
        !isArt(role) &&
        x >= box.x - HIT_MARGIN &&
        x <= box.x + box.w + HIT_MARGIN &&
        y >= box.y - HIT_MARGIN &&
        y <= box.y + box.h + HIT_MARGIN
      ) {
        return role;
      }
    }
    return null;
  };

  const endDrag = () => {
    dragRef.current = null;
    setDragging(null);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    endDrag();
    if (!drag || drag.target !== "text" || !onPickText) return;
    const moved = Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY);
    const role = moved < CLICK_SLOP && textAt(e.clientX, e.clientY);
    if (role) onPickText(role);
  };

  // React's wheel listener is passive; this one has to stop the page
  // scrolling while the art is resized.
  const onWheel = useLatestCallback((e: WheelEvent) => {
    e.preventDefault();
    const step = e.deltaY < 0 ? 1.04 : 1 / 1.04;
    if (logoAt(e.clientX, e.clientY)) {
      updateLogoPlace(
        { scale: clampLogoScale(currentLogoPlace().scale * step) },
        "scale",
      );
      return;
    }
    // Over a text the wheel is the text's too: the art behind stays as it is.
    if (onPickText && textAt(e.clientX, e.clientY)) return;
    const index = sideAt(e.clientX, e.clientY);
    const zoom = currentSide(index).zoom * step;
    updateSide(
      index,
      { zoom: clamp(zoom, MIN_ART_ZOOM, MAX_ART_ZOOM) },
      "zoom",
    );
  });
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.addEventListener("wheel", onWheel, { passive: false });
    return () => canvas.removeEventListener("wheel", onWheel);
  }, [onWheel]);

  // One outline at a time for the pointer: what is being dragged, or what
  // is under it. The text being styled keeps its own.
  const active = dragging ?? (hovered !== selectedText ? hovered : null);
  const cursor = dragging
    ? "grabbing"
    : hovered && hovered !== "logo" && !isArt(hovered)
      ? "pointer"
      : "grab";

  return (
    <div className={cn(styles.preview, className)}>
      <canvas
        ref={canvasRef}
        className={styles.canvas}
        style={{ cursor }}
        width={THUMBNAIL_WIDTH * BACKING_SCALE}
        height={THUMBNAIL_HEIGHT * BACKING_SCALE}
        role="img"
        aria-label={t`Thumbnail preview: ${scene.match.sides[0].name} vs ${scene.match.sides[1].name}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={endDrag}
        onPointerLeave={() => setHovered(null)}
      />
      {outlineBoxes(hits, selectedText).map((box, index) => (
        <span
          key={`selected-${index}`}
          className={cn(styles.outline, styles.selected)}
          style={box}
        />
      ))}
      {outlineBoxes(hits, active).map((box, index) => (
        <span
          key={`active-${index}`}
          className={cn(styles.outline, dragging && styles.dragging)}
          style={box}
        />
      ))}
    </div>
  );
};
