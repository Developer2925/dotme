import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/content/get-content", () => ({
  getPublishedContent: async () => ({ projects: { items: [{ slug: "portfolio" }, { slug: "clinic" }] } }),
}));

import robots from "./robots";
import sitemap from "./sitemap";

describe("sitemap", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("lists both home pages and every published project per locale, with hreflang alternates", async () => {
    vi.stubEnv("SITE_URL", "https://example.app");
    const entries = await sitemap();
    expect(entries.map((e) => e.url)).toEqual([
      "https://example.app/en",
      "https://example.app/ja",
      "https://example.app/en/projects/portfolio",
      "https://example.app/ja/projects/portfolio",
      "https://example.app/en/projects/clinic",
      "https://example.app/ja/projects/clinic",
    ]);
    expect(entries[2].alternates?.languages).toEqual({
      en: "https://example.app/en/projects/portfolio",
      ja: "https://example.app/ja/projects/portfolio",
    });
  });

  it("robots.txt points to it", () => {
    vi.stubEnv("SITE_URL", "https://example.app");
    expect(robots().sitemap).toBe("https://example.app/sitemap.xml");
  });
});
