import type { ComponentProps } from "react";
import { Text } from "react-konva";

import { useTextMetricsVersion } from "@/hooks/top8/useTextMetricsVersion";

/**
 * A Konva text node that is made again when a font finishes loading. Konva
 * measures a text once, when it is set, so a node made before its characters
 * had loaded would keep the fallback font's line breaks and widths.
 */
export const CanvasText = (props: ComponentProps<typeof Text>) => (
  <Text key={useTextMetricsVersion()} {...props} />
);
