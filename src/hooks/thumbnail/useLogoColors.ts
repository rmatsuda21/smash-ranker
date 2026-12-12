import { useEffect, useState } from "react";

import { loadLogoImage } from "@/utils/thumbnail/assets";
import { suggestSideColors } from "@/utils/thumbnail/logoPalette";

// Worked out once per logo.
const known = new Map<string, [string, string][]>();

// Pairs of side colors that go with a logo; empty until it has loaded, and
// for a logo with no colors of its own.
export const useLogoColors = (logoSrc: string | null): [string, string][] => {
  const [, setVersion] = useState(0);

  useEffect(() => {
    if (!logoSrc || known.has(logoSrc)) return;
    let cancelled = false;
    void loadLogoImage(logoSrc).then((image) => {
      known.set(logoSrc, image ? suggestSideColors(image) : []);
      if (!cancelled) setVersion((version) => version + 1);
    });
    return () => {
      cancelled = true;
    };
  }, [logoSrc]);

  return (logoSrc && known.get(logoSrc)) || [];
};
