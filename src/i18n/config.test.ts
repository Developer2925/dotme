import { describe, expect, it } from "vitest";
import { isLocale, pickLocale } from "./config";

describe("pickLocale", () => {
  it("defaults to en with no header", () => expect(pickLocale(null)).toBe("en"));
  it("picks ja when preferred", () => expect(pickLocale("ja,en;q=0.8")).toBe("ja"));
  it("matches region variants", () => expect(pickLocale("ja-JP")).toBe("ja"));
  it("respects q order", () => expect(pickLocale("ja;q=0.3,en;q=0.9")).toBe("en"));
  it("falls back on unsupported", () => expect(pickLocale("fr-FR,de")).toBe("en"));
  it("ignores garbage", () => expect(pickLocale(";;,q=abc")).toBe("en"));
});

describe("isLocale", () => {
  it("accepts known", () => expect(isLocale("ja")).toBe(true));
  it("rejects unknown", () => expect(isLocale("fr")).toBe(false));
  it("rejects prototype keys", () => expect(isLocale("toString")).toBe(false));
});
