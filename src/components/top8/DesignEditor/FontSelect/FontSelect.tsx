import { FontPicker } from "@/components/shared/FontPicker/FontPicker";
import { useFontStore } from "@/store/fontStore";

/** The ranker's font, which the whole graphic is drawn in. */
export const FontSelect = () => {
  const selectedFont = useFontStore((state) => state.selectedFont);
  const selectFont = useFontStore((state) => state.selectFont);

  return <FontPicker value={selectedFont} onChange={selectFont} />;
};
