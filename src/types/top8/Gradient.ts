export interface GradientColorStop {
  /** Position along the gradient line (0–1) */
  position: number;
  /** Hex, rgba, or palette key */
  color: string;
}

interface EditableStops {
  /**
   * Key of the design's `gradientPalette` entry whose stops are drawn in
   * place of `colorStops`, which the user edits in the Design tab.
   * `colorStops` stay as what a design without that entry draws.
   */
  paletteId?: string;
}

/** A gradient's stops as the user can edit them (`Design.gradientPalette`).
 *  Kept in the order they were added, not by position, so a stop dragged
 *  past another is still the same stop: sort before drawing. */
export interface EditableGradient {
  name: string;
  group?: string;
  /** Literal colours only, no palette keys. */
  colorStops: GradientColorStop[];
}

export interface LinearGradientConfig extends EditableStops {
  type: "linear";
  /** CSS convention: 0° = bottom→top, 90° = left→right, 180° = top→bottom */
  angle: number;
  colorStops: GradientColorStop[];
}

export interface RadialGradientConfig extends EditableStops {
  type: "radial";
  /** Normalized center (0–1), defaults to { x: 0.5, y: 0.5 } */
  center?: { x: number; y: number };
  colorStops: GradientColorStop[];
}

export interface AngularGradientConfig extends EditableStops {
  type: "angular";
  /** Start angle in degrees (CSS convention), defaults to 0 */
  angle?: number;
  /** Normalized center (0–1), defaults to { x: 0.5, y: 0.5 } */
  center?: { x: number; y: number };
  colorStops: GradientColorStop[];
}

export type GradientConfig =
  LinearGradientConfig | RadialGradientConfig | AngularGradientConfig;
