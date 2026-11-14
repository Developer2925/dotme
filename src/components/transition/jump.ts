const WINDOW_MS = 700; // longer than a Reveal fade (0.6 s + delay), so nothing is left mid-fade when the flag clears

let lastJump = -Infinity;
let clear: ReturnType<typeof setTimeout> | undefined;

/**
 * Marks an instant section jump. For a moment `html[data-jumping]` forces every [data-reveal] element visible (CSS), so
 * the first frame after the jump already shows the content instead of fading it in from nothing.
 */
export function markJump() {
  lastJump = performance.now();
  const root = document.documentElement;
  root.dataset.jumping = "";
  clearTimeout(clear);
  clear = setTimeout(() => delete root.dataset.jumping, WINDOW_MS);
}

/** True right after a jump: a Reveal entering view now should appear at once, not fade in. */
export const jumpedRecently = () => performance.now() - lastJump < WINDOW_MS;
