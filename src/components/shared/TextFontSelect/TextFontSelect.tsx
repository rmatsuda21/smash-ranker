import { useCallback } from "react";

import { FontPicker } from "@/components/shared/FontPicker/FontPicker";
import { loadFamily } from "@/utils/fonts/fontLoader";

type Props = {
  value: string;
  onChange: (fontFamily: string) => void;
  /** Weights to fetch for the picked font. Omit to fetch all of them. */
  weights?: number[];
  /** Shown when `value` is not one of the fonts on offer. */
  placeholder?: string;
  className?: string;
};

// The font picker for a tool that keeps its own font: unlike the ranker's
// `FontSelect` it leaves the global `selectedFont` alone, so a font picked
// here never shows up in the Top 8 graphic.
export const TextFontSelect = ({
  value,
  onChange,
  weights,
  placeholder,
  className,
}: Props) => {
  const handleChange = useCallback(
    (fontFamily: string) => {
      onChange(fontFamily);
      loadFamily(fontFamily, weights).catch(() => {
        /* reported by `loadFamily`; the text stays in a fallback font */
      });
    },
    [onChange, weights],
  );

  return (
    <FontPicker
      value={value}
      onChange={handleChange}
      placeholder={placeholder}
      className={className}
    />
  );
};
