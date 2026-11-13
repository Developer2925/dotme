import sharp, { type Metadata } from "sharp";

export const LIMITS = { bytes: 8 * 1024 * 1024, pixels: 40_000_000, full: 1600, thumb: 480 } as const;
const FORMATS = new Set(["jpeg", "png", "webp"]);

export class ImageError extends Error {}
export type ProcessedImage = { full: Buffer; thumb: Buffer; w: number; h: number };

/**
 * Untrusted bytes → two clean WebP files. The browser's type and name are never trusted: the format comes from
 * decoding, anything but JPEG/PNG/WebP is refused, and re-encoding drops all metadata (EXIF, GPS, XMP).
 */
export async function processImage(input: Buffer): Promise<ProcessedImage> {
  if (input.byteLength === 0 || input.byteLength > LIMITS.bytes) throw new ImageError("size");
  let meta: Metadata;
  try {
    meta = await sharp(input, { limitInputPixels: LIMITS.pixels }).metadata();
  } catch {
    throw new ImageError("decode");
  }
  if (!meta.format || !FORMATS.has(meta.format)) throw new ImageError("format");
  if (!meta.width || !meta.height || meta.width * meta.height > LIMITS.pixels) throw new ImageError("pixels");
  try {
    const base = () => sharp(input, { limitInputPixels: LIMITS.pixels, failOn: "error" }).rotate();
    const box = (n: number) => ({ width: n, height: n, fit: "inside" as const, withoutEnlargement: true });
    const full = await base().resize(box(LIMITS.full)).webp({ quality: 82 }).toBuffer({ resolveWithObject: true });
    const thumb = await base().resize(box(LIMITS.thumb)).webp({ quality: 78 }).toBuffer();
    return { full: full.data, thumb, w: full.info.width, h: full.info.height };
  } catch {
    throw new ImageError("decode");
  }
}
