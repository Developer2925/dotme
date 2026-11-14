import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { ImageError, LIMITS, processImage } from "./process";

const solid = (width: number, height: number) => sharp({ create: { width, height, channels: 3, background: "#f26a4b" } });

describe("processImage", () => {
  it("re-encodes PNG, JPEG and WebP to bounded WebP", async () => {
    for (const fmt of ["png", "jpeg", "webp"] as const) {
      const input = await solid(3000, 2000)[fmt]().toBuffer();
      const out = await processImage(input);
      expect((await sharp(out.full).metadata()).format).toBe("webp");
      expect([out.w, out.h]).toEqual([1600, 1067]);
      const t = await sharp(out.thumb).metadata();
      expect([t.format, Math.max(t.width!, t.height!)]).toEqual(["webp", 480]);
    }
  });
  it("never enlarges small images", async () => {
    const out = await processImage(await solid(400, 300).png().toBuffer());
    expect([out.w, out.h]).toEqual([400, 300]);
  });
  it("strips metadata (EXIF incl. GPS)", async () => {
    const input = await solid(800, 600)
      .jpeg()
      .withExif({ IFD0: { Make: "PhoneCo" }, IFD3: { GPSLatitudeRef: "N", GPSLatitude: "35/1 10/1 0/1" } })
      .toBuffer();
    expect((await sharp(input).metadata()).exif).toBeDefined();
    const out = await processImage(input);
    expect((await sharp(out.full).metadata()).exif).toBeUndefined();
    expect((await sharp(out.thumb).metadata()).exif).toBeUndefined();
  });
  it("applies EXIF orientation", async () => {
    const input = await solid(800, 400).jpeg().withMetadata({ orientation: 6 }).toBuffer(); // rotate 90°
    const out = await processImage(input);
    expect([out.w, out.h]).toEqual([400, 800]);
  });
  it("rejects SVG, GIF, HTML and garbage", async () => {
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><script>alert(1)</script></svg>');
    const gif = await solid(10, 10).gif().toBuffer();
    for (const bad of [svg, gif, Buffer.from("<html><body>hi</body></html>"), Buffer.from([1, 2, 3, 4]), Buffer.alloc(0)])
      await expect(processImage(bad)).rejects.toBeInstanceOf(ImageError);
  });
  it("rejects a truncated image", async () => {
    const png = await solid(600, 400).png().toBuffer();
    await expect(processImage(png.subarray(0, Math.floor(png.length / 2)))).rejects.toBeInstanceOf(ImageError);
  });
  it("rejects images above the pixel cap", async () => {
    const big = await solid(8000, 6000).png({ compressionLevel: 1 }).toBuffer(); // 48 MP
    expect(8000 * 6000).toBeGreaterThan(LIMITS.pixels);
    await expect(processImage(big)).rejects.toBeInstanceOf(ImageError);
  }, 30_000);
});

describe("LIMITS.bytes", () => {
  it("keeps a full upload (file + multipart framing) under Vercel's 4.5 MB request body cap", () => {
    expect(LIMITS.bytes + 64 * 1024).toBeLessThan(4.5 * 1000 * 1000);
  });
});
