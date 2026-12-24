import { describe, expect, it } from "vitest";
import { typeDraft, commitDraft, removeLast } from "./tags";

describe("tag input", () => {
  it("keeps a comma-free draft as typed, spaces included", () => {
    expect(typeDraft(["Next.js"], "Vertex AI ")).toEqual({ tags: ["Next.js"], draft: "Vertex AI " });
  });

  it("turns text before a comma into a tag and keeps the rest as draft", () => {
    expect(typeDraft([], "react,")).toEqual({ tags: ["react"], draft: "" });
    expect(typeDraft(["a"], "b, c, d")).toEqual({ tags: ["a", "b", "c"], draft: "d" });
  });

  it("drops empty and duplicate tags, case-insensitively", () => {
    expect(typeDraft(["React"], " , react, ,Vue,")).toEqual({ tags: ["React", "Vue"], draft: "" });
  });

  it("commits the draft on Enter or blur", () => {
    expect(commitDraft(["a"], "  b ")).toEqual({ tags: ["a", "b"], draft: "" });
    expect(commitDraft(["a"], "   ")).toEqual({ tags: ["a"], draft: "" });
  });

  it("removes the last tag", () => {
    expect(removeLast(["a", "b"])).toEqual(["a"]);
    expect(removeLast([])).toEqual([]);
  });
});
