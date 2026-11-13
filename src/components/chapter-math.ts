const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/** Pointer y → 0–1 along a rail starting at `top` with `height`. */
export const pointerFraction = (y: number, top: number, height: number) => (height > 0 ? clamp01((y - top) / height) : 0);

/** n evenly spaced tick positions from 0 to 1. */
export const evenTicks = (n: number) => Array.from({ length: n }, (_, i) => (n > 1 ? i / (n - 1) : 0));

/**
 * Section start offsets (page y) → offsets the rail can map: clamped to the scrollable range and made
 * non-decreasing, so piecewise mapping between ticks never runs backwards.
 */
export function chapterOffsets(starts: number[], maxScroll: number): number[] {
  let prev = 0;
  return starts.map((s) => (prev = Math.max(prev, Math.min(Math.max(0, s), Math.max(0, maxScroll)))));
}

/** Rail position (0–1) → page y. Each gap between evenly spaced ticks covers one chapter. */
export function railToScroll(f: number, offsets: number[]): number {
  const n = offsets.length;
  if (n === 0) return 0;
  if (n === 1) return offsets[0];
  const x = clamp01(f) * (n - 1);
  const i = Math.min(Math.floor(x), n - 2);
  return offsets[i] + (x - i) * (offsets[i + 1] - offsets[i]);
}
