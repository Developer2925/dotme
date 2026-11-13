/** n evenly spaced positions from 0 to 1. */
export const evenTicks = (n: number) => Array.from({ length: n }, (_, i) => (n > 1 ? i / (n - 1) : 0));

/**
 * Section start offsets (page y) → offsets usable as a piecewise range: clamped to the scrollable
 * height and non-decreasing, so mapping between ticks never runs backwards.
 */
export function chapterOffsets(starts: number[], maxScroll: number): number[] {
  let prev = 0;
  return starts.map((s) => (prev = Math.max(prev, Math.min(Math.max(0, s), Math.max(0, maxScroll)))));
}

/** Dock-style magnification: 1 at the pointer, easing (cosine) to 0 at `radius` lines away. */
export function falloff(distance: number, radius: number): number {
  const d = Math.abs(distance);
  return d >= radius ? 0 : (Math.cos((Math.PI * d) / radius) + 1) / 2;
}
