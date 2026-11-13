export type Change = { path: string; before: string; after: string };

const leaf = (v: unknown) => (v === undefined ? "" : typeof v === "string" ? v : JSON.stringify(v));
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object";

/** Changed leaf paths between two JSON values (objects and arrays walked by key/index). */
export function diffPaths(a: unknown, b: unknown, path = ""): Change[] {
  if (isObj(a) && isObj(b) && Array.isArray(a) === Array.isArray(b)) {
    const keys = [...new Set([...Object.keys(a), ...Object.keys(b)])];
    return keys.flatMap((k) => diffPaths(a[k], b[k], path ? `${path}.${k}` : k));
  }
  return leaf(a) === leaf(b) ? [] : [{ path, before: leaf(a), after: leaf(b) }];
}
