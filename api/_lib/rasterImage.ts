import { readFileSync } from "fs";
import { deflateSync } from "zlib";
import { Resvg } from "@resvg/resvg-js";
import decodeWebp, { init as initWebp } from "@jsquash/webp/decode.js";

// satori reads PNG reliably, and neither WebP (character icons, Hivee's
// tournament icons) nor every SVG (the flags). Both become PNG here, without
// sharp: its native library was 16 MB of the function's bundle, stored again
// with every deployment. SVG goes through resvg, which the image function has
// anyway; WebP through libwebp's decoder as WebAssembly (140 KB) and the PNG
// writer below.

// The decoder hands its pixels to `new ImageData(...)`, which only browsers
// have.
type Pixels = { data: Uint8ClampedArray; width: number; height: number };
const scope = globalThis as { ImageData?: unknown };
scope.ImageData ??= class {
  data: Uint8ClampedArray;
  width: number;
  height: number;
  constructor(data: Uint8ClampedArray, width: number, height: number) {
    this.data = data;
    this.width = width;
    this.height = height;
  }
};

// The path is a `new URL(..., import.meta.url)` literal on purpose, as in
// `fonts.ts`: Vercel's file tracer follows it and packs the file.
let webpReady: Promise<void> | null = null;
const loadWebp = () => {
  webpReady ??= (async () => {
    const wasm = readFileSync(
      new URL(
        "../../node_modules/@jsquash/webp/codec/dec/webp_dec.wasm",
        import.meta.url,
      ),
    );
    await initWebp(await WebAssembly.compile(wasm));
  })();
  return webpReady;
};

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

const crc32 = (bytes: Uint8Array) => {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
};

const pngChunk = (type: string, body: Uint8Array) => {
  const chunk = Buffer.alloc(body.length + 12);
  chunk.writeUInt32BE(body.length, 0);
  chunk.write(type, 4, "latin1");
  chunk.set(body, 8);
  chunk.writeUInt32BE(
    crc32(chunk.subarray(4, body.length + 8)),
    body.length + 8,
  );
  return chunk;
};

const PNG_SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

// 8-bit RGBA, no row filter: these are icons, and they live in memory as data
// URLs, never on the wire.
const encodePng = ({ data, width, height }: Pixels) => {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8; // bit depth
  header[9] = 6; // RGBA

  const stride = width * 4;
  const rows = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    rows.set(data.subarray(y * stride, (y + 1) * stride), y * (stride + 1) + 1);
  }

  return Buffer.concat([
    PNG_SIGNATURE,
    pngChunk("IHDR", header),
    pngChunk("IDAT", deflateSync(rows)),
    pngChunk("IEND", new Uint8Array(0)),
  ]);
};

// Bigger than any icon; a decoded image is four bytes a pixel in memory.
const MAX_PIXELS = 16_000_000;

export const webpToPng = async (webp: Uint8Array): Promise<Buffer> => {
  await loadWebp();
  const bytes = new Uint8Array(webp);
  const pixels = (await decodeWebp(bytes.buffer)) as Pixels;
  if (pixels.width * pixels.height > MAX_PIXELS) {
    throw new Error("WebP image too large");
  }
  return encodePng(pixels);
};

// How many times finer than the result an SVG is drawn before it is averaged
// down. Drawn straight at a flag's 24 × 16, details under a pixel (the stars
// of the US flag) vanish instead of blending in.
const SUPERSAMPLE = 8;

// resvg leaves out a shape with neither fill nor stroke, and its markers with
// it: the stars of the US flag are markers along such a path. A stroke nobody
// can see keeps them.
const MARKER_ONLY_SHAPE =
  /<(path|polyline|line|polygon)\b(?![^>]*\sstroke=)(?=[^>]*\smarker-(?:start|mid|end)=)/g;
const keepMarkers = (svg: Uint8Array) =>
  Buffer.from(
    Buffer.from(svg)
      .toString("utf8")
      .replace(MARKER_ONLY_SHAPE, '<$1 stroke="#000" stroke-opacity="0"'),
  );

// An SVG drawn to fill `width` × `height`, cut evenly on both sides where its
// proportions differ (a 4:3 flag in a 3:2 box).
export const svgToPng = (
  svg: Uint8Array,
  width: number,
  height: number,
): Buffer => {
  const markup = keepMarkers(svg);
  const source = new Resvg(markup);
  const zoom =
    Math.max(width / source.width, height / source.height) * SUPERSAMPLE;
  const drawn = new Resvg(markup, {
    fitTo: { mode: "zoom", value: zoom },
  }).render();
  // resvg's pixels are premultiplied RGBA, which is what averaging needs.
  const from = drawn.pixels;
  const left = Math.max(0, (drawn.width - width * SUPERSAMPLE) >> 1);
  const top = Math.max(0, (drawn.height - height * SUPERSAMPLE) >> 1);

  const data = new Uint8ClampedArray(width * height * 4);
  const sum = [0, 0, 0, 0];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      sum.fill(0);
      let count = 0;
      for (let sy = 0; sy < SUPERSAMPLE; sy++) {
        const row = top + y * SUPERSAMPLE + sy;
        if (row >= drawn.height) continue;
        for (let sx = 0; sx < SUPERSAMPLE; sx++) {
          const column = left + x * SUPERSAMPLE + sx;
          if (column >= drawn.width) continue;
          const at = (row * drawn.width + column) * 4;
          for (let c = 0; c < 4; c++) sum[c] += from[at + c];
          count++;
        }
      }
      const alpha = count ? sum[3] / count : 0;
      const to = (y * width + x) * 4;
      for (let c = 0; c < 3; c++) {
        data[to + c] = alpha ? (sum[c] / count / alpha) * 255 : 0;
      }
      data[to + 3] = alpha;
    }
  }
  return encodePng({ data, width, height });
};

export const pngDataUrl = (png: Buffer) =>
  `data:image/png;base64,${png.toString("base64")}`;
