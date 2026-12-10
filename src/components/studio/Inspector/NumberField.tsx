import { useEffect, useRef, useState } from "react";

import { Field } from "@/components/top8/EditorForm/EditorForm";

type Props = {
  /** A letter or two shown before the value. */
  prefix: string;
  /** What the number is, for screen readers. */
  label: string;
  value: number | undefined;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
};

const show = (value: number | undefined) =>
  value === undefined ? "" : String(Math.round(value * 100) / 100);

/** A number that can be typed over freely: the store hears of it whenever
 *  what is typed is a number, and the field follows the store while it is
 *  not being typed in. */
export const NumberField = ({
  prefix,
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
}: Props) => {
  const [draft, setDraft] = useState(show(value));
  const focusedRef = useRef(false);

  useEffect(() => {
    if (!focusedRef.current) setDraft(show(value));
  }, [value]);

  return (
    <Field
      prefix={prefix}
      aria-label={label}
      title={label}
      type="number"
      inputMode="decimal"
      step={step}
      min={min}
      max={max}
      value={draft}
      onFocus={() => {
        focusedRef.current = true;
      }}
      onBlur={() => {
        focusedRef.current = false;
        setDraft(show(value));
      }}
      onChange={(event) => {
        const text = event.target.value;
        setDraft(text);
        const number = Number(text);
        if (text.trim() === "" || !Number.isFinite(number)) return;
        const clamped = Math.min(
          max ?? Infinity,
          Math.max(min ?? -Infinity, number),
        );
        onChange(clamped);
      }}
    />
  );
};
