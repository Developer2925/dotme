export type GlassShape = {
  /** Corner radius of the rounded rectangle, px. */
  radius: number;
  /** Width of the curved rim where refraction is strongest, px. */
  bezel: number;
  /** Magnification of the content behind, as a factor (1 = none). */
  zoom: number;
};

/**
 * Displacement map for an SVG `feDisplacementMap`, so the glass bends and magnifies what is behind it.
 * Each pixel holds, in R and G, where to sample from: neutral 128, higher R = sample from the right, higher G = from below.
 * The offset points inward everywhere (towards the centre for the zoom, along the inward normal inside the rim),
 * so it never reads outside the element, which a backdrop filter cannot do.
 * `scale` is the value to give `feDisplacementMap`.
 */
export function displacementMap(w: number, h: number, { radius, bezel, zoom }: GlassShape): { data: Uint8ClampedArray<ArrayBuffer>; scale: number } {
  const cx = w / 2;
  const cy = h / 2;
  const hx = w / 2 - radius;
  const hy = h / 2 - radius;
  // signed distance to the rounded rectangle: negative inside
  const sdf = (x: number, y: number) => {
    const qx = Math.abs(x - cx) - hx;
    const qy = Math.abs(y - cy) - hy;
    return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - radius;
  };
  const pull = 1 - 1 / zoom;
  const ux = new Float32Array(w * h);
  const uy = new Float32Array(w * h);
  let max = 0.001;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const px = x + 0.5;
      const py = y + 0.5;
      const s = sdf(px, py);
      if (s > 0) continue; // outside the rounded corners: not drawn
      let vx = (cx - px) * pull;
      let vy = (cy - py) * pull;
      if (bezel > 0 && -s < bezel) {
        const t = 1 - -s / bezel; // 1 at the edge, 0 where the rim ends
        const mag = t * t * bezel * 0.8; // curved profile: steep at the very edge
        const gx = sdf(px + 1, py) - sdf(px - 1, py);
        const gy = sdf(px, py + 1) - sdf(px, py - 1);
        const len = Math.hypot(gx, gy) || 1;
        vx -= (gx / len) * mag; // inward normal
        vy -= (gy / len) * mag;
      }
      ux[y * w + x] = vx;
      uy[y * w + x] = vy;
      max = Math.max(max, Math.abs(vx), Math.abs(vy));
    }
  }
  const scale = max * 2; // channel range 0..1 maps to -scale/2..+scale/2
  const data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    data[i * 4] = Math.round((0.5 + ux[i] / scale) * 255);
    data[i * 4 + 1] = Math.round((0.5 + uy[i] / scale) * 255);
    data[i * 4 + 2] = 128;
    data[i * 4 + 3] = 255;
  }
  return { data, scale };
}
