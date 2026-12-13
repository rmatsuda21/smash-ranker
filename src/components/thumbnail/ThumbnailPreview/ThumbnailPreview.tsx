import { useEffect, useLayoutEffect, useRef, useState } from "react";
import cn from "classnames";
import { useLingui } from "@lingui/react/macro";

import {
  MAX_ART_ZOOM,
  MIN_ART_ZOOM,
  THUMBNAIL_HEIGHT,
  THUMBNAIL_WIDTH,
} from "@/consts/thumbnail/thumbnail";
import { THUMBNAIL_TOUR_TARGET } from "@/consts/thumbnail/tour";
import { useLatestCallback } from "@/hooks/useLatestCallback";
import { selectCurrentMatch, useThumbnailStore } from "@/store/thumbnailStore";
import { drawThumbnail } from "@/utils/thumbnail/drawThumbnail";
import type {
  ThumbnailTextRole,
  ThumbnailTextSlot,
} from "@/types/thumbnail/Thumbnail";
import type {
  Rect,
  ThumbnailHit,
  ThumbnailAssets,
  ThumbnailScene,
} from "@/utils/thumbnail/painter";
import { clampLogoScale, getLogoPlace } from "@/utils/thumbnail/logoPlace";
import { snapBox, snapLines, type SnapGuide } from "@/utils/thumbnail/snap";
import { getThumbnailTemplate } from "@/utils/thumbnail/templates";
import { getTextPlace } from "@/utils/thumbnail/textPlace";

import styles from "./ThumbnailPreview.module.scss";

type Props = {
  scene: ThumbnailScene;
  assets: ThumbnailAssets;
  className?: string;
  // A text was clicked (not dragged from).
  onPickText?: (role: ThumbnailTextRole) => void;
  // The text being styled, outlined while its controls are open.
  selectedText?: ThumbnailTextRole | null;
  // Whether texts can be dragged to move them; off, a press on a text only
  // picks it.
  moveText?: boolean;
  // Whether the grid is shown (and snapped to).
  grid?: boolean;
};

// Something on the thumbnail the pointer can be over or hold: the logo, a
// player's art, or a text, by its role (every text styled together) or,
// when texts can be moved, by its slot (what moves together).
type Target = ThumbnailHit["role"] | ThumbnailTextSlot;

const isArt = (target: Target): target is "art0" | "art1" =>
  target === "art0" || target === "art1";

// The grid: thirds, which the middle lines are added to.
const GRID_X = [THUMBNAIL_WIDTH / 3, (THUMBNAIL_WIDTH * 2) / 3];
const GRID_Y = [THUMBNAIL_HEIGHT / 3, (THUMBNAIL_HEIGHT * 2) / 3];
// How near a line, in screen pixels, a dragged text or logo is pulled to it.
const SNAP_REACH = 6;

// The box round several: a name with its sponsor.
const union = (rects: Rect[]): Rect => {
  const x = Math.min(...rects.map((r) => r.x));
  const y = Math.min(...rects.map((r) => r.y));
  return {
    x,
    y,
    w: Math.max(...rects.map((r) => r.x + r.w)) - x,
    h: Math.max(...rects.map((r) => r.y + r.h)) - y,
  };
};

// Room between a text and its outline, in template pixels.
const TEXT_PAD = 8;

// A target's boxes as CSS positions over the canvas, cut to the thumbnail.
// What moves together shares one box.
const outlineBoxes = (hits: ThumbnailHit[], target: Target | null) => {
  const groups = new Map<string, Rect[]>();
  for (const hit of hits) {
    if (hit.role !== target && hit.slot !== target) continue;
    const key = hit.slot ?? hit.role;
    groups.set(key, [...(groups.get(key) ?? []), hit.rect]);
  }
  return [...groups.values()].flatMap((rects) => {
    const rect = union(rects);
    const pad = target === "logo" || (target && isArt(target)) ? 0 : TEXT_PAD;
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
};

// Every hit's box under what it moves with.
const groupBoxes = (hits: ThumbnailHit[]) => {
  const groups = new Map<string, Rect[]>();
  for (const hit of hits) {
    const key = hit.slot ?? hit.role;
    groups.set(key, [...(groups.get(key) ?? []), hit.rect]);
  }
  return groups;
};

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
// text. A press on a text never drags the art behind it: it is a click on
// the text, or moves the text when texts can be moved. `origin` is the
// offset it had; `box` is where the logo or the text was.
type Drag = {
  target: 0 | 1 | "logo" | "text";
  slot?: ThumbnailTextSlot;
  startX: number;
  startY: number;
  origin: { x: number; y: number };
  box: Rect;
};

const NO_BOX: Rect = { x: 0, y: 0, w: 0, h: 0 };

// How far an arrow key moves the picked text, in template pixels: one, or
// this many with Shift.
const BIG_NUDGE = 10;
const ARROWS: Record<string, { x: number; y: number }> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
};

// The one text a role moves, when it is one: a name is either player's.
const ROLE_SLOT: Partial<Record<ThumbnailTextRole, ThumbnailTextSlot>> = {
  round: "round",
  event: "event",
  vs: "vs",
};

// Arrow keys belong to a field that has focus, and to whatever is open over
// the page (a dialog, the tour).
const keysAreTaken = (target: EventTarget | null) =>
  (target instanceof HTMLElement &&
    (target.isContentEditable ||
      ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))) ||
  document.querySelector("dialog[open]") !== null ||
  document.body.classList.contains("driver-active");

// The live thumbnail. Each character can be dragged around its half and
// resized with the wheel, and so can the logo; texts are dragged when
// `moveText` is on. A dragged text or logo snaps, with a guide line.
export const ThumbnailPreview = ({
  scene,
  assets,
  className,
  onPickText,
  selectedText = null,
  moveText = false,
  grid = false,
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
  const updateTextPlace = useThumbnailStore((s) => s.updateTextPlace);
  // The lines a dragged text or logo is sitting on.
  const [guides, setGuides] = useState<SnapGuide[]>([]);
  // The text pressed last while texts can be moved: the one the arrow keys
  // nudge. Without one, it is the text being styled, when that is one text.
  const [picked, setPicked] = useState<ThumbnailTextSlot | null>(null);
  const nudged = moveText
    ? (picked ?? (selectedText && ROLE_SLOT[selectedText]) ?? null)
    : null;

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
    const text = !logo && onPickText ? textHitAt(e.clientX, e.clientY) : null;
    if (!text) setPicked(null);
    if (logo) {
      const { x, y } = currentLogoPlace();
      dragRef.current = {
        ...start,
        target: "logo",
        origin: { x, y },
        box: logo,
      };
    } else if (text) {
      const slot = text.slot;
      setPicked((moveText && slot) || null);
      dragRef.current = {
        ...start,
        target: "text",
        slot,
        origin: slot
          ? getTextPlace(useThumbnailStore.getState().look, slot)
          : { x: 0, y: 0 },
        box: union(
          hits.filter((hit) => hit.slot === slot).map((hit) => hit.rect),
        ),
      };
    } else {
      const index = sideAt(e.clientX, e.clientY);
      dragRef.current = {
        ...start,
        target: index,
        origin: currentSide(index).offset,
        box: NO_BOX,
      };
    }
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  // What a press at a point of the screen would act on.
  const targetAt = (clientX: number, clientY: number): Target => {
    if (logoAt(clientX, clientY)) return "logo";
    const text = onPickText && textHitAt(clientX, clientY);
    if (text) return (moveText && text.slot) || text.role;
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
    const text = drag.target === "text";
    if (text && !(moveText && drag.slot)) return;
    const moving =
      Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) >=
      CLICK_SLOP;
    // A press on a text that has not moved yet may still be a click.
    if (text && !moving && !dragging) return;
    if (moving) {
      setDragging(
        text
          ? drag.slot!
          : drag.target === "logo"
            ? "logo"
            : drag.target === 0
              ? "art0"
              : "art1",
      );
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const perPixel = THUMBNAIL_WIDTH / rect.width;
    if (drag.target === "logo" || text) {
      // Its middle stays on the thumbnail, so it can always be found again.
      const { box } = drag;
      const cx = box.x + box.w / 2;
      const cy = box.y + box.h / 2;
      let dx =
        clamp(cx + (e.clientX - drag.startX) * perPixel, 0, THUMBNAIL_WIDTH) -
        cx;
      let dy =
        clamp(cy + (e.clientY - drag.startY) * perPixel, 0, THUMBNAIL_HEIGHT) -
        cy;
      // Pulled onto the middle, the edges, the grid and the other texts and
      // the logo, unless Alt is held.
      if (e.altKey) {
        setGuides([]);
      } else {
        const own = text ? drag.slot : "logo";
        const others = [...groupBoxes(hits).entries()]
          .filter(([key]) => key !== own && key !== "art0" && key !== "art1")
          .map(([, rects]) => union(rects));
        const snapped = snapBox(
          { ...box, x: box.x + dx, y: box.y + dy },
          snapLines(
            THUMBNAIL_WIDTH,
            THUMBNAIL_HEIGHT,
            others,
            grid ? { x: GRID_X, y: GRID_Y } : null,
          ),
          SNAP_REACH * perPixel,
        );
        dx += snapped.dx;
        dy += snapped.dy;
        setGuides(snapped.guides);
      }
      const place = { x: drag.origin.x + dx, y: drag.origin.y + dy };
      if (text) updateTextPlace(drag.slot!, place, "move");
      else updateLogoPlace(place, "move");
      return;
    }
    if (drag.target === "text") return;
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
  const textHitAt = (clientX: number, clientY: number) => {
    const { x, y } = pointAt(clientX, clientY);
    for (const hit of [...hits].reverse()) {
      const { role, rect: box } = hit;
      if (
        role !== "logo" &&
        !isArt(role) &&
        x >= box.x - HIT_MARGIN &&
        x <= box.x + box.w + HIT_MARGIN &&
        y >= box.y - HIT_MARGIN &&
        y <= box.y + box.h + HIT_MARGIN
      ) {
        return hit as ThumbnailHit & { role: ThumbnailTextRole };
      }
    }
    return null;
  };
  const textAt = (clientX: number, clientY: number) =>
    textHitAt(clientX, clientY)?.role ?? null;

  const endDrag = () => {
    dragRef.current = null;
    setDragging(null);
    setGuides([]);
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

  // The arrow keys move the picked text a pixel at a time, ten with Shift.
  // Its middle stays on the thumbnail, as when it is dragged.
  const onKeyDown = useLatestCallback((e: KeyboardEvent) => {
    const arrow = ARROWS[e.key];
    if (!arrow || !nudged || dragRef.current) return;
    if (e.metaKey || e.ctrlKey || e.altKey || keysAreTaken(e.target)) return;
    const rects = hits
      .filter((hit) => hit.slot === nudged)
      .map((hit) => hit.rect);
    if (rects.length === 0) return;
    e.preventDefault();
    const box = union(rects);
    const step = e.shiftKey ? BIG_NUDGE : 1;
    const cx = box.x + box.w / 2;
    const cy = box.y + box.h / 2;
    const place = getTextPlace(useThumbnailStore.getState().look, nudged);
    updateTextPlace(
      nudged,
      {
        x: place.x + clamp(cx + arrow.x * step, 0, THUMBNAIL_WIDTH) - cx,
        y: place.y + clamp(cy + arrow.y * step, 0, THUMBNAIL_HEIGHT) - cy,
      },
      "nudge",
    );
  });
  useEffect(() => {
    if (!nudged) return;
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [nudged, onKeyDown]);

  // One outline at a time for the pointer: what is being dragged, or what
  // is under it. The text being styled keeps its own.
  // While texts can be moved, the outlined text is the one the arrow keys
  // move.
  const selected: Target | null = nudged ?? selectedText;
  const active = dragging ?? (hovered !== selected ? hovered : null);
  const cursor = dragging
    ? "grabbing"
    : hovered && hovered !== "logo" && !isArt(hovered) && !moveText
      ? "pointer"
      : "grab";

  const percentX = (x: number) => `${(x / THUMBNAIL_WIDTH) * 100}%`;
  const percentY = (y: number) => `${(y / THUMBNAIL_HEIGHT) * 100}%`;

  return (
    <div
      className={cn(styles.preview, className)}
      data-tour={THUMBNAIL_TOUR_TARGET.PREVIEW}
    >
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
      {grid && (
        <div className={styles.grid} aria-hidden>
          {[...GRID_X, THUMBNAIL_WIDTH / 2].map((x) => (
            <span
              key={`x${x}`}
              className={cn(
                styles.gridLine,
                styles.vertical,
                x === THUMBNAIL_WIDTH / 2 && styles.middle,
              )}
              style={{ left: percentX(x) }}
            />
          ))}
          {[...GRID_Y, THUMBNAIL_HEIGHT / 2].map((y) => (
            <span
              key={`y${y}`}
              className={cn(
                styles.gridLine,
                styles.horizontal,
                y === THUMBNAIL_HEIGHT / 2 && styles.middle,
              )}
              style={{ top: percentY(y) }}
            />
          ))}
        </div>
      )}
      {guides.map(({ axis, at }) => (
        <span
          key={`${axis}${at}`}
          className={cn(
            styles.guide,
            axis === "x" ? styles.vertical : styles.horizontal,
          )}
          style={axis === "x" ? { left: percentX(at) } : { top: percentY(at) }}
        />
      ))}
      {outlineBoxes(hits, selected).map((box, index) => (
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
