export type NavState = { y: number; hidden: boolean; compact: boolean };

export const initialNavState: NavState = { y: 0, hidden: false, compact: false };

const JITTER = 8; // px of movement ignored, so trackpad noise doesn't flicker the bar
const COMPACT_AT = 120;
const HIDE_AFTER = 160;

/** Pure scroll → navbar state. `prev.y` is the last y that caused a decision. */
export function nextNavState(prev: NavState, y: number): NavState {
  const compact = y > COMPACT_AT;
  if (y <= HIDE_AFTER) return { y, hidden: false, compact };
  const delta = y - prev.y;
  if (Math.abs(delta) < JITTER) return { ...prev, compact };
  return { y, hidden: delta > 0, compact };
}
