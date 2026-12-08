import { useEffect, useMemo, useRef, useState } from "react";
import debounce from "lodash/debounce";
import cn from "classnames";
import { useLingui } from "@lingui/react";
import { Trans, useLingui as useLinguiMacro } from "@lingui/react/macro";
import { FaTrash } from "react-icons/fa6";

import { useCanvasStore } from "@/store/canvasStore";
import { COLOR_LABELS } from "@/consts/top8/colorLabels";
import type { GradientColorStop } from "@/types/top8/Gradient";
import { rgbStringToAlphaHex } from "@/utils/top8/rgbStringToHex";
import {
  MAX_GRADIENT_STOPS,
  MIN_GRADIENT_STOPS,
  colorAt,
  snapPosition,
  stopsToCss,
} from "@/utils/top8/gradientStops";
import { useLatestCallback } from "@/hooks/useLatestCallback";
import { ColorInput } from "@/components/shared/ColorInput/ColorInput";
import { Button } from "@/components/shared/Button/Button";
import { Field } from "@/components/top8/EditorForm/EditorForm";

import styles from "./GradientEditor.module.scss";

type Props = {
  label: string;
  stops: GradientColorStop[];
  /** `settled`: the change is not part of a drag still going on (a stop
   *  added or removed, a colour the picker has already debounced). */
  onChange: (stops: GradientColorStop[], settled?: Settled) => void;
};

/** `step` is a stop added or removed: an undo step of its own. */
type Settled = "step" | "value";

// How long a drag has to pause before the canvas is redrawn; the colour
// picker waits as long.
const DEBOUNCE_TIME = 100;

/** The stop furthest along: on a fade it is the one that carries the colour. */
const lastStopIndex = (stops: GradientColorStop[]) =>
  stops.reduce(
    (last, stop, index) =>
      stop.position >= stops[last].position ? index : last,
    0,
  );

/**
 * A gradient's stops on a bar: drag a stop to move it, click the bar to add
 * one, and edit the selected stop (colour, opacity, position, remove) in the
 * row under it. Stops keep their place in the array while they move, so the
 * selected one stays selected when it passes another.
 */
export const GradientEditor = ({ label, stops, onChange }: Props) => {
  const { t } = useLinguiMacro();
  const trackRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef<number | null>(null);
  const [picked, setPicked] = useState(() => lastStopIndex(stops));

  // An undo can take the selected stop away.
  const selected = Math.min(picked, stops.length - 1);
  const stop = stops[selected];
  const canAdd = stops.length < MAX_GRADIENT_STOPS;
  const canRemove = stops.length > MIN_GRADIENT_STOPS;

  const positionAt = (clientX: number) => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return 0;
    return snapPosition((clientX - rect.left) / rect.width);
  };

  const patchStop = (
    index: number,
    patch: Partial<GradientColorStop>,
    settled?: Settled,
  ) => {
    if (!stops[index]) return;
    onChange(
      stops.map((s, i) => (i === index ? { ...s, ...patch } : s)),
      settled,
    );
  };

  const moveStop = (index: number, position: number) => {
    const next = snapPosition(position);
    if (stops[index] && stops[index].position !== next) {
      patchStop(index, { position: next });
    }
  };

  const removeStop = (index: number) => {
    if (!canRemove) return;
    const next = stops.filter((_, i) => i !== index);
    onChange(next, "step");
    setPicked(Math.min(index, next.length - 1));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const thumb = (e.target as HTMLElement).closest<HTMLElement>(
      "[data-stop-index]",
    );

    if (thumb) {
      const index = Number(thumb.dataset.stopIndex);
      setPicked(index);
      draggingRef.current = index;
    } else {
      if (!canAdd) return;
      const position = positionAt(e.clientX);
      onChange(
        [...stops, { position, color: colorAt(stops, position) }],
        "step",
      );
      setPicked(stops.length);
      draggingRef.current = stops.length;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (draggingRef.current === null) return;
    moveStop(draggingRef.current, positionAt(e.clientX));
  };

  const endDrag = () => {
    draggingRef.current = null;
  };

  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    const step = e.shiftKey ? 0.1 : 0.01;
    if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
      e.preventDefault();
      moveStop(index, stops[index].position - step);
    } else if (e.key === "ArrowRight" || e.key === "ArrowUp") {
      e.preventDefault();
      moveStop(index, stops[index].position + step);
    } else if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      removeStop(index);
    }
  };

  // ColorInput debounces around the function it is given, so it has to be
  // the same one from render to render.
  const handleColor = useLatestCallback((color: string) =>
    patchStop(selected, { color }, "value"),
  );

  const percent = Math.round(stop.position * 100);

  return (
    <div className={styles.gradient}>
      <p className={styles.label}>{label}</p>

      <div className={styles.rail}>
        <div
          ref={trackRef}
          className={cn(styles.track, { [styles.full]: !canAdd })}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        >
          <div
            className={styles.fill}
            style={{ "--gradient": stopsToCss(stops) } as React.CSSProperties}
          />
          {stops.map((s, index) => {
            const at = Math.round(s.position * 100);
            return (
              <button
                key={index}
                type="button"
                role="slider"
                data-stop-index={index}
                className={cn(styles.thumb, {
                  [styles.selected]: index === selected,
                })}
                style={{ left: `${s.position * 100}%` }}
                aria-label={t`Color stop`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={at}
                aria-valuetext={`${at}%`}
                onFocus={() => setPicked(index)}
                onKeyDown={(e) => handleKeyDown(e, index)}
              >
                <span
                  className={styles.thumbColor}
                  style={{ backgroundColor: s.color }}
                />
              </button>
            );
          })}
        </div>
      </div>

      <div className={styles.stop}>
        {/* Keyed by stop, so an open picker closes when another is picked. */}
        <ColorInput
          key={selected}
          color={rgbStringToAlphaHex(stop.color)}
          onChange={handleColor}
        />
        <Field
          wrapperClassName={styles.position}
          type="number"
          inputMode="numeric"
          min={0}
          max={100}
          step={1}
          aria-label={t`Position`}
          value={percent}
          trailing={<span className={styles.unit}>%</span>}
          onChange={(e) => {
            const value = Number(e.target.value);
            if (e.target.value !== "" && Number.isFinite(value)) {
              moveStop(selected, value / 100);
            }
          }}
        />
        <Button
          className={styles.remove}
          variant="subtle"
          size="sm"
          disabled={!canRemove}
          tooltip={t`Remove color`}
          onClick={() => removeStop(selected)}
        >
          <FaTrash size={14} />
        </Button>
      </div>

      <p className={styles.hint}>
        {canAdd ? (
          <Trans>
            Tap or click the bar to add a color. Drag a stop to move it.
          </Trans>
        ) : (
          <Trans>Drag a stop to move it.</Trans>
        )}
      </p>
    </div>
  );
};

type StoredProps = {
  id: string;
  label: string;
  stops: GradientColorStop[];
};

/**
 * A gradient of the design with its editor. The editor works on a copy of
 * the stops, so the bar follows the pointer at once, and the design (and
 * with it the canvas) gets them once a drag pauses.
 */
const StoredGradient = ({ id, label, stops }: StoredProps) => {
  const dispatch = useCanvasStore((state) => state.dispatch);
  const [draft, setDraft] = useState(stops);
  // What the design has not been given yet.
  const pendingRef = useRef<GradientColorStop[] | null>(null);

  const send = useMemo(() => {
    const commit = (colorStops: GradientColorStop[], step: boolean) => {
      pendingRef.current = null;
      dispatch({ type: "UPDATE_GRADIENT", payload: { id, colorStops, step } });
    };
    const later = debounce(() => {
      if (pendingRef.current) commit(pendingRef.current, false);
    }, DEBOUNCE_TIME);

    return {
      later: (colorStops: GradientColorStop[]) => {
        pendingRef.current = colorStops;
        later();
      },
      now: (colorStops: GradientColorStop[], step: boolean) => {
        later.cancel();
        commit(colorStops, step);
      },
      flush: () => later.flush(),
    };
  }, [dispatch, id]);

  // Leaving the tab mid-drag still keeps the change.
  useEffect(() => () => send.flush(), [send]);

  // The design changed from outside (undo, another template), or caught up
  // with the editor.
  useEffect(() => {
    if (!pendingRef.current) setDraft(stops);
  }, [stops]);

  return (
    <GradientEditor
      label={label}
      stops={draft}
      onChange={(next, settled) => {
        setDraft(next);
        if (settled) send.now(next, settled === "step");
        else send.later(next);
      }}
    />
  );
};

/** An editor for each gradient the current design lets the user change;
 *  nothing for a design with none. */
export const GradientPaletteEditor = () => {
  const { _ } = useLingui();
  const gradients = useCanvasStore((state) => state.design.gradientPalette);

  const entries = Object.entries(gradients ?? {}).filter(
    ([, gradient]) => gradient.colorStops.length >= MIN_GRADIENT_STOPS,
  );
  if (entries.length === 0) return null;

  return entries.map(([id, gradient]) => (
    <StoredGradient
      key={id}
      id={id}
      label={
        COLOR_LABELS[gradient.name]
          ? _(COLOR_LABELS[gradient.name])
          : gradient.name
      }
      stops={gradient.colorStops}
    />
  ));
};
