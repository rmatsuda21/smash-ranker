// Colors for a thumbnail's two sides, taken from the event's logo.

const SAMPLE_SIZE = 48;
const HUE_BINS = 24;
// Grey, near-black and near-white pixels say nothing about a logo's colors.
const MIN_SATURATION = 0.25;
const MIN_LIGHTNESS = 0.12;
const MAX_LIGHTNESS = 0.9;
// A hue has to cover this share of the colored pixels to count, and two
// picks have to be this far apart on the wheel to be different colors.
const MIN_SHARE = 0.04;
const MIN_HUE_GAP = 40;
// A side's color sits behind art and white lettering: not too pale or dark.
const SIDE_LIGHTNESS: [number, number] = [0.3, 0.6];

type Hsl = { h: number; s: number; l: number };

const rgbToHsl = (r: number, g: number, b: number): Hsl => {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h =
    max === rn
      ? ((gn - bn) / d + (gn < bn ? 6 : 0)) * 60
      : max === gn
        ? ((bn - rn) / d + 2) * 60
        : ((rn - gn) / d + 4) * 60;
  return { h, s, l };
};

const hslToHex = ({ h, s, l }: Hsl): string => {
  const a = s * Math.min(l, 1 - l);
  const channel = (n: number) => {
    const k = (n + h / 30) % 12;
    const value = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(value * 255)
      .toString(16)
      .padStart(2, "0");
  };
  return `#${channel(0)}${channel(8)}${channel(4)}`;
};

const hueGap = (a: number, b: number) => {
  const gap = Math.abs(a - b) % 360;
  return gap > 180 ? 360 - gap : gap;
};

const clamp = (value: number, [low, high]: [number, number]) =>
  Math.min(high, Math.max(low, value));

// The logo's main colors, most used first, as HSL. Empty for a logo in
// black, white and grey, or one the canvas may not read.
const mainColors = (image: HTMLImageElement, max: number): Hsl[] => {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SAMPLE_SIZE;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return [];
  let pixels: Uint8ClampedArray;
  try {
    ctx.drawImage(image, 0, 0, SAMPLE_SIZE, SAMPLE_SIZE);
    pixels = ctx.getImageData(0, 0, SAMPLE_SIZE, SAMPLE_SIZE).data;
  } catch {
    return [];
  }

  // Hues are averaged as vectors: 359 and 1 are neighbours.
  const bins = Array.from({ length: HUE_BINS }, () => ({
    x: 0,
    y: 0,
    s: 0,
    l: 0,
    weight: 0,
  }));
  let total = 0;
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] < 200) continue;
    const hsl = rgbToHsl(pixels[i], pixels[i + 1], pixels[i + 2]);
    if (
      hsl.s < MIN_SATURATION ||
      hsl.l < MIN_LIGHTNESS ||
      hsl.l > MAX_LIGHTNESS
    ) {
      continue;
    }
    const bin = bins[Math.min(HUE_BINS - 1, Math.floor(hsl.h / 15))];
    const angle = (hsl.h * Math.PI) / 180;
    bin.x += Math.cos(angle) * hsl.s;
    bin.y += Math.sin(angle) * hsl.s;
    bin.s += hsl.s * hsl.s;
    bin.l += hsl.l * hsl.s;
    bin.weight += hsl.s;
    total += hsl.s;
  }
  if (total === 0) return [];

  const picked: Hsl[] = [];
  for (const bin of [...bins].sort((a, b) => b.weight - a.weight)) {
    if (picked.length >= max || bin.weight / total < MIN_SHARE) break;
    const h = ((Math.atan2(bin.y, bin.x) * 180) / Math.PI + 360) % 360;
    if (picked.some((color) => hueGap(color.h, h) < MIN_HUE_GAP)) continue;
    picked.push({ h, s: bin.s / bin.weight, l: bin.l / bin.weight });
  }
  return picked;
};

const sideColor = (color: Hsl): string =>
  hslToHex({ ...color, l: clamp(color.l, SIDE_LIGHTNESS) });

// Pairs of side colors that go with the logo, best first: its own colors
// against each other, and, for a logo with one color, that color against
// its opposite and against a darker shade of itself.
export const suggestSideColors = (
  image: HTMLImageElement,
): [string, string][] => {
  const colors = mainColors(image, 3);
  if (colors.length === 0) return [];
  const [first, second, third] = colors;
  const pairs: [Hsl, Hsl][] = [];
  if (second) pairs.push([first, second]);
  if (third) pairs.push([first, third], [second, third]);
  pairs.push([first, { ...first, h: (first.h + 180) % 360 }]);
  if (!third) {
    pairs.push([
      { ...first, l: Math.max(first.l, 0.5) },
      { ...first, l: 0.3, s: first.s * 0.8 },
    ]);
  }
  const seen = new Set<string>();
  return pairs
    .map(([a, b]): [string, string] => [sideColor(a), sideColor(b)])
    .filter(([a, b]) => {
      const key = `${a}${b}`;
      if (a === b || seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 4);
};
