/** Turntable geometry from the motion spec: 8 frames 45° apart, 40px of drag turns one frame. */

export const FRAMES = ["000", "045", "090", "135", "180", "225", "270", "315"] as const;
export const STEP = 45;
export const PX_PER_STEP = 40;

const mod = (n: number, m: number) => ((n % m) + m) % m;

/**
 * Which frame shows for a turn angle. Turning right (dragging right, or →) brings the face round to the right,
 * which is the artwork's 315° view, so frame indexes run opposite to the angle.
 */
export const frameFor = (angle: number) => mod(-Math.round(angle / STEP), FRAMES.length);

/** The 0–315 reading for the slider and the label. */
export const degreesFor = (angle: number) => mod(Math.round(angle / STEP), FRAMES.length) * STEP;

export const snap = (angle: number) => Math.round(angle / STEP) * STEP;

export const dragAngle = (start: number, dx: number) => start + (dx / PX_PER_STEP) * STEP;

/**
 * Mid-turn, the two frames either side of the angle: `under` stays fully opaque, `over` sits on top at `mix`.
 * Smoothstep keeps the picture crisp near a frame and spends the blend in the middle of a step.
 */
export const blendFor = (angle: number) => {
  const pos = -angle / STEP;
  const base = Math.floor(pos);
  const f = pos - base;
  return { under: mod(base, FRAMES.length), over: mod(base + 1, FRAMES.length), mix: f * f * (3 - 2 * f) };
};
