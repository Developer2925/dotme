import { imageRef } from "./schema";
import { diffPaths } from "./diff";

export type Described = {
  /** Breadcrumb, e.g. ["Projects", "Kyoten map", "Summary", "EN"]. */
  trail: string[];
  kind: "added" | "removed" | "changed";
  before: string;
  after: string;
  /** Set when the change is an image: ids (or null) before and after. */
  image?: { before: string | null; after: string | null };
};

const SECTION: Record<string, string> = {
  hero: "Hero",
  about: "About",
  projects: "Projects",
  skills: "Skills",
  experience: "Experience",
  education: "Education",
  contact: "Contact",
};
/** Array keys whose entries have no name of their own. */
const ITEM: Record<string, string> = { gallery: "Image", points: "Point", stack: "Item", lines: "Line", match: "Match" };
/** Container keys that only add noise to a breadcrumb. */
const SKIP = new Set(["items", "groups"]);

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object";
const humanize = (k: string) => {
  const s = k.replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase();
  return s[0].toUpperCase() + s.slice(1);
};
const str = (v: unknown) => (typeof v === "string" && v.trim() ? v : isObj(v) && typeof v.en === "string" && v.en.trim() ? v.en : undefined);
/** The label an owner would recognise an item by. */
const nameOf = (v: unknown) => (isObj(v) ? (str(v.title) ?? str(v.company) ?? str(v.school) ?? str(v.label) ?? str(v.name) ?? str(v.slug)) : undefined);
const at = (doc: unknown, segs: string[]) => segs.reduce<unknown>((n, s) => (isObj(n) ? n[s] : undefined), doc);
const parse = (s: string): unknown => {
  try {
    return JSON.parse(s);
  } catch {
    return undefined;
  }
};
const imageId = (v: unknown) => {
  const r = imageRef.safeParse(v);
  return r.success ? r.data.id : undefined;
};

function trailFor(segs: string[], published: unknown, draft: unknown): string[] {
  const out: string[] = [];
  let d = draft;
  let p = published;
  let prev = "";
  for (const [i, seg] of segs.entries()) {
    const parent = d ?? p;
    const nd = isObj(d) ? d[seg] : undefined;
    const np = isObj(p) ? p[seg] : undefined;
    if (i === 0) out.push(SECTION[seg] ?? humanize(seg));
    else if (Array.isArray(parent)) out.push(nameOf(nd ?? np) ?? `${ITEM[prev] ?? humanize(prev)} ${Number(seg) + 1}`);
    else if (seg === "en" || seg === "ja") out.push(seg.toUpperCase());
    else if (seg === "custom") out.push("Custom fields");
    else if (!SKIP.has(seg)) out.push(humanize(seg));
    d = nd;
    p = np;
    prev = seg;
  }
  return out;
}

/** Changes between two content documents, labelled for people: names instead of array indexes, images as ids not JSON. */
export function describeChanges(published: unknown, draft: unknown): Described[] {
  const out: Described[] = [];
  for (const ch of diffPaths(published, draft)) {
    const segs = ch.path.split(".");
    const key = segs[segs.length - 1];
    const parentSegs = segs.slice(0, -1);
    // an image's id, w and h move together: report the image once, on its id
    if ((key === "id" || key === "w" || key === "h") && imageId(at(draft, parentSegs) ?? at(published, parentSegs))) {
      if (key === "id") {
        const b = imageId(at(published, parentSegs)) ?? null;
        const a = imageId(at(draft, parentSegs)) ?? null;
        out.push({ trail: trailFor(parentSegs, published, draft), kind: "changed", before: "", after: "", image: { before: b, after: a } });
      }
      continue;
    }
    const text = (s: string) => (s === "null" ? "" : s);
    const bv = parse(ch.before);
    const av = parse(ch.after);
    const wholeObject = isObj(bv) || isObj(av);
    const bi = imageId(bv);
    const ai = imageId(av);
    const kind = ch.before === "" || ch.before === "null" ? "added" : ch.after === "" || ch.after === "null" ? "removed" : "changed";
    const entry: Described = {
      trail: trailFor(segs, published, draft),
      kind,
      before: wholeObject ? "" : text(ch.before),
      after: wholeObject ? "" : text(ch.after),
    };
    if (bi || ai) entry.image = { before: bi ?? null, after: ai ?? null };
    out.push(entry);
  }
  return out;
}
