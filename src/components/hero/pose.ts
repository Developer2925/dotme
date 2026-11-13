export const POSES = ["c", "n", "ne", "e", "se", "s", "sw", "w", "nw"] as const;
export type Pose = (typeof POSES)[number];

// counter-clockwise from screen-right, 45° sectors
const RING: Pose[] = ["e", "ne", "n", "nw", "w", "sw", "s", "se"];

/** Which way the avatar should look for a cursor offset (dx, dy) from its face. Screen y grows down. */
export function pickPose(dx: number, dy: number, deadZone: number): Pose {
  if (Math.hypot(dx, dy) < deadZone) return "c";
  const deg = (Math.atan2(-dy, dx) * 180) / Math.PI; // -180..180, 0 = right, 90 = up
  return RING[((Math.round(deg / 45) % 8) + 8) % 8];
}
