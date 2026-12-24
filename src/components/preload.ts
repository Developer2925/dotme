/**
 * Waits for `tasks` to settle (a failed one counts as done), reporting progress after each, but gives up after `maxMs`
 * so a slow or broken asset can never hold the welcome screen open.
 */
export async function settleAll(tasks: Promise<unknown>[], onProgress: (done: number, total: number) => void, maxMs: number): Promise<void> {
  const total = tasks.length;
  let done = 0;
  onProgress(0, total);
  const all = Promise.all(
    tasks.map((t) =>
      Promise.resolve(t)
        .catch(() => {})
        .then(() => onProgress(++done, total)),
    ),
  );
  await Promise.race([all, new Promise<void>((r) => setTimeout(r, maxMs))]);
}

/** Resolves when the image has loaded and decoded (or failed). Lazy images are switched to eager so they load now, not on scroll. */
export function imageLoaded(img: HTMLImageElement): Promise<void> {
  if (img.loading === "lazy") img.loading = "eager";
  // decoded, not just fetched: the first frame swap (avatar turntable) then never flickers; a failed decode still settles
  const decode = () => (img.decode ? img.decode().catch(() => {}) : Promise.resolve());
  if (img.complete) return decode();
  return new Promise<void>((resolve) => {
    img.addEventListener("load", () => resolve(), { once: true });
    img.addEventListener("error", () => resolve(), { once: true });
  }).then(decode);
}

/** Fraction shown on the bar: a head start for discovery, then the share of tasks done. Never goes backwards. */
export const barValue = (done: number, total: number, previous = 0) => Math.max(previous, total ? 0.08 + 0.92 * (done / total) : 0.08);
