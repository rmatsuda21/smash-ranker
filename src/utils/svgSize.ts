// An SVG whose root has a `viewBox` but no width and height has a ratio and
// no size. Firefox draws such an image onto a canvas in the default 300×150
// frame, whatever its ratio, so it comes out stretched. Giving the root the
// viewBox's own size fixes it everywhere and changes nothing about how the
// file looks.

const ROOT_TAG = /<svg\b[^>]*>/;
const SVG_TYPE = "image/svg+xml";

const readAttribute = (tag: string, name: string): string | undefined => {
  // The space in front keeps `stroke-width` from reading as `width`.
  const match = tag.match(
    new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)')`),
  );
  return match ? (match[2] ?? match[3]) : undefined;
};

const removeAttribute = (tag: string, name: string): string =>
  tag.replace(new RegExp(`\\s${name}\\s*=\\s*("[^"]*"|'[^']*')`), "");

// A percentage is a share of whatever holds the image: not a size either.
const isSize = (value: string | undefined): boolean =>
  value !== undefined && value.trim() !== "" && !value.trim().endsWith("%");

/** The SVG with its viewBox's size on the root, or null when it already has
 *  a size of its own or no viewBox to take one from. */
export const withSvgSize = (svg: string): string | null => {
  const root = svg.match(ROOT_TAG);
  if (!root) return null;
  const tag = root[0];

  if (
    isSize(readAttribute(tag, "width")) &&
    isSize(readAttribute(tag, "height"))
  )
    return null;

  const box = readAttribute(tag, "viewBox")
    ?.trim()
    .split(/[\s,]+/)
    .map(Number);
  if (!box || box.length !== 4 || box.some((value) => !Number.isFinite(value)))
    return null;
  const [, , width, height] = box;
  if (width <= 0 || height <= 0) return null;

  const sized = removeAttribute(
    removeAttribute(tag, "width"),
    "height",
  ).replace(/^<svg/, `<svg width="${width}" height="${height}"`);
  return svg.slice(0, root.index) + sized + svg.slice(root.index! + tag.length);
};

export const isSvgBlob = (blob: Blob): boolean =>
  blob.type.startsWith(SVG_TYPE);

/** The same image with a size on its root when it is an SVG without one;
 *  any other blob, and an SVG that cannot be read, comes back as it is. */
export const withSvgBlobSize = async (blob: Blob): Promise<Blob> => {
  if (!isSvgBlob(blob)) return blob;
  try {
    const sized = withSvgSize(await blob.text());
    return sized === null ? blob : new Blob([sized], { type: blob.type });
  } catch {
    return blob;
  }
};
