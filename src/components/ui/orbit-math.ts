// Pure helpers from the Dish Orbit Carousel (21st.dev), unchanged.

export function wrapIndex(i: number, n: number): number {
  if (n <= 0) return 0;
  return ((Math.round(i) % n) + n) % n;
}

/** Which way to swing when jumping from one item to another: the shorter way round. */
export function stepDirection(from: number, to: number, n: number): 1 | -1 {
  if (n <= 0) return 1;
  const fwd = (((to - from) % n) + n) % n;
  return fwd <= n - fwd ? 1 : -1;
}

/** Scroll stretches in the section: one per item change, plus one back round to the first when looping. */
export function scrollSteps(n: number, loop: boolean): number {
  return Math.max(0, loop ? n : n - 1);
}

/** The scroll stretch for item `i` nearest the current one (when looping, item 0 is also the last stretch). */
export function segmentFor(i: number, current: number, n: number, loop: boolean): number {
  return loop && i === 0 && current > n / 2 ? n : i;
}

/** First thumbnail shown in the strip window, keeping the current one in view. */
export function stripStart(index: number, n: number, visible: number): number {
  if (n <= visible) return 0;
  return Math.max(0, Math.min(index - 1, n - visible));
}

/** Title font size so a line of `chars` characters fits `width` px at `em` average glyph width. */
export function fitSize(chars: number, max: number, width: number, em: number): number {
  return Math.min(max, width / (Math.max(1, chars) * em));
}

/** Scroll (in stage heights) per item change. */
export const SCROLL_PER_ITEM = 0.7;

/** Height of the tall scroll track: one pinned stage plus a stretch of scroll per item change (no loop). */
export function trackHeight(n: number, stage = "100svh"): string {
  return `calc(${stage} * ${1 + scrollSteps(n, false) * SCROLL_PER_ITEM})`;
}
