export type TagState = { tags: string[]; draft: string };

/** Adds trimmed, non-empty tags that are not already there (case-insensitive). */
function add(tags: string[], parts: string[]): string[] {
  const next = [...tags];
  for (const raw of parts) {
    const t = raw.trim();
    if (t && !next.some((x) => x.toLowerCase() === t.toLowerCase())) next.push(t);
  }
  return next;
}

/** Typing or pasting: everything before the last comma becomes tags, the rest stays as the draft. */
export function typeDraft(tags: string[], text: string): TagState {
  const cut = text.lastIndexOf(",");
  if (cut < 0) return { tags, draft: text };
  return { tags: add(tags, text.slice(0, cut).split(",")), draft: text.slice(cut + 1).trimStart() };
}

/** Enter or blur: the draft becomes a tag. */
export function commitDraft(tags: string[], draft: string): TagState {
  return { tags: add(tags, [draft]), draft: "" };
}

export const removeLast = (tags: string[]) => tags.slice(0, -1);
