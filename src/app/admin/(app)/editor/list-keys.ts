/** Stable React keys for editor lists. Items are cloned on every edit, so identity can't be the key. */
export const newKey = () => crypto.randomUUID();

/** Match the key list to the item count (outside changes like a version restore). */
export function fitKeys(keys: string[], n: number): string[] {
  if (keys.length === n) return keys;
  if (keys.length > n) return keys.slice(0, n);
  return [...keys, ...Array.from({ length: n - keys.length }, newKey)];
}

/** Items in the order of `order`, where `keys[i]` belongs to `items[i]`. */
export const applyOrder = <T>(items: T[], keys: string[], order: string[]): T[] => order.map((k) => items[keys.indexOf(k)]);

export function moveKey<T>(list: T[], i: number, d: -1 | 1): T[] {
  const next = [...list];
  [next[i], next[i + d]] = [next[i + d], next[i]];
  return next;
}
