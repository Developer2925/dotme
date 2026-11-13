import { describe, expect, it, vi } from "vitest";
import { seed } from "@/content/seed";
import { usable } from "./get-content";

// keep Auth.js and Next's cache runtime out of the unit test
vi.mock("@/lib/admin/require-admin", () => ({ isAdmin: async () => false }));
vi.mock("next/cache", () => ({ unstable_cache: (f: unknown) => f }));

describe("usable", () => {
  it("returns valid content", () => expect(usable(seed)).toEqual(seed));
  it("is null for null, garbage or an unpublishable doc", () => {
    expect(usable(null)).toBeNull();
    expect(usable({ hero: 1 })).toBeNull();
    const bad = structuredClone(seed);
    bad.skills.groups[0].skills[0].match = ["Nonexistent"];
    bad.skills.groups[0].skills[0].label = "Nonexistent";
    expect(usable(bad)).toBeNull();
  });
});
