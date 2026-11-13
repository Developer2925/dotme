/** 0 → 1 as y moves from start to end, clamped. */
export function progressBetween(y: number, start: number, end: number) {
  if (end <= start) return y >= start ? 1 : 0;
  return Math.min(1, Math.max(0, (y - start) / (end - start)));
}

/** Which of `count` equal steps a 0–1 progress falls in. */
export function activeStep(progress: number, count: number) {
  return Math.min(count - 1, Math.floor(progress * count));
}
