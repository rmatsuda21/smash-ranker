import { pngDataUrl, webpToPng } from "./rasterImage.js";

// satori cannot read WebP (Hivee's icons are), so those become PNG first.
export async function toSatoriImage(
  dataUrl: string | null,
): Promise<string | null> {
  const prefix = "data:image/webp;base64,";
  if (!dataUrl?.startsWith(prefix)) return dataUrl;
  try {
    const webp = Buffer.from(dataUrl.slice(prefix.length), "base64");
    return pngDataUrl(await webpToPng(webp));
  } catch {
    return null;
  }
}
