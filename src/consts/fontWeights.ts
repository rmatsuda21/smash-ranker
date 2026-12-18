import { msg } from "@lingui/core/macro";
import type { MessageDescriptor } from "@lingui/core";

/** The usual names of font weights. A few fonts ship weights between these,
 *  which have no name: show the number. The context keeps "Black" and "Light"
 *  apart from the color and the theme. */
export const FONT_WEIGHT_LABELS: Record<number, MessageDescriptor> = {
  100: msg({ context: "font weight", message: "Thin" }),
  200: msg({ context: "font weight", message: "Extra Light" }),
  300: msg({ context: "font weight", message: "Light" }),
  400: msg({ context: "font weight", message: "Regular" }),
  500: msg({ context: "font weight", message: "Medium" }),
  600: msg({ context: "font weight", message: "Semi-Bold" }),
  700: msg({ context: "font weight", message: "Bold" }),
  800: msg({ context: "font weight", message: "Extra Bold" }),
  900: msg({ context: "font weight", message: "Black" }),
};
