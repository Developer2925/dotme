export const POSES = ["idle", "walk-1", "walk-2", "sit", "sleep", "point", "happy"] as const;
export type PetPose = (typeof POSES)[number];

export const IDLE_SIT_MS = 600;
export const IDLE_SLEEP_MS = 20_000;

export type PoseInput = { scrolling: boolean; idleMs: number; bubbleOpen: boolean; happy: boolean; frame: number };

export const walkFrame = (tick: number): 0 | 1 => (tick % 2 === 0 ? 0 : 1);

/** Priority: happy > walking > pointing (bubble) > sleeping > sitting > idle. */
export function pickPose({ scrolling, idleMs, bubbleOpen, happy, frame }: PoseInput): PetPose {
  if (happy) return "happy";
  if (scrolling) return walkFrame(frame) === 0 ? "walk-1" : "walk-2";
  if (bubbleOpen) return "point";
  if (idleMs >= IDLE_SLEEP_MS) return "sleep";
  if (idleMs >= IDLE_SIT_MS) return "sit";
  return "idle";
}

/** One bubble per section per visit, none once the visitor has closed one. */
export function shouldShowBubble(section: string, shown: ReadonlySet<string>, quiet: boolean): boolean {
  return !quiet && !shown.has(section);
}
