import { describe, expect, it } from "vitest";
import { seed } from "@/content/seed";
import { pick, resolveFields, resolveSkills } from "./resolve";

describe("resolve", () => {
  it("pick falls back to EN when JA is empty", () => {
    expect(pick({ en: "Hi", ja: "" }, "ja")).toBe("Hi");
    expect(pick({ en: "Hi", ja: "やあ" }, "ja")).toBe("やあ");
  });
  it("resolves each custom field kind", () => {
    const out = resolveFields(
      [
        { id: "a-0001", label: { en: "Note", ja: "メモ" }, value: { kind: "text", text: { en: "t", ja: "" } } },
        { id: "a-0002", label: { en: "Repo", ja: "" }, value: { kind: "link", href: "https://x.dev", text: { en: "", ja: "" } } },
        { id: "a-0003", label: { en: "Tags", ja: "" }, value: { kind: "list", items: [{ en: "A", ja: "エー" }] } },
      ],
      "ja",
    );
    expect(out).toEqual([
      { id: "a-0001", label: "メモ", kind: "text", text: "t" },
      { id: "a-0002", label: "Repo", kind: "link", href: "https://x.dev", text: "https://x.dev" },
      { id: "a-0003", label: "Tags", kind: "list", items: ["エー"] },
    ]);
  });
  it("counts projects per skill and builds icons", () => {
    const react = resolveSkills(seed, "en").flatMap((g) => g.skills).find((s) => s.label === "React")!;
    expect(react.projects).toBeGreaterThan(0);
    expect(react.icon).toMatchObject({ color: false, url: expect.stringMatching(/^url\("data:image\/svg\+xml,/) });
  });
});
