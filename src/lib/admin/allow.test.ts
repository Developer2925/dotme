import { describe, expect, it } from "vitest";
import { identityFromProfile, isAllowed } from "./allow";

const env = { googleEmail: "Owner@Gmail.com", githubId: "123456" };

describe("isAllowed", () => {
  it("allows the verified owner gmail, case-insensitive", () => {
    expect(isAllowed({ provider: "google", id: "g1", email: "owner@gmail.com", emailVerified: true }, env)).toBe(true);
  });
  it("rejects unverified or different gmail", () => {
    expect(isAllowed({ provider: "google", id: "g1", email: "owner@gmail.com", emailVerified: false }, env)).toBe(false);
    expect(isAllowed({ provider: "google", id: "g1", email: "other@gmail.com", emailVerified: true }, env)).toBe(false);
  });
  it("allows github only by numeric id", () => {
    expect(isAllowed({ provider: "github", id: "123456" }, env)).toBe(true);
    expect(isAllowed({ provider: "github", id: "999", email: "owner@gmail.com", emailVerified: true }, env)).toBe(false);
  });
  it("rejects unknown providers, null and empty config", () => {
    expect(isAllowed({ provider: "twitter", id: "123456" }, env)).toBe(false);
    expect(isAllowed(null, env)).toBe(false);
    expect(isAllowed({ provider: "github", id: "123456" }, {})).toBe(false);
    expect(isAllowed({ provider: "google", id: "g", email: "", emailVerified: true }, { googleEmail: "" })).toBe(false);
  });
  it("rejects a non-numeric configured github id", () => {
    expect(isAllowed({ provider: "github", id: "Developer2925" }, { githubId: "Developer2925" })).toBe(false);
  });
});

describe("identityFromProfile", () => {
  it("maps google and github profiles", () => {
    expect(identityFromProfile("google", { sub: "abc", email: "a@b.co", email_verified: true })).toEqual({
      provider: "google",
      id: "abc",
      email: "a@b.co",
      emailVerified: true,
    });
    expect(identityFromProfile("github", { id: 42, login: "Developer2925", email: "x@y.z" })).toEqual({
      provider: "github",
      id: "42",
      email: null,
      emailVerified: false,
    });
  });
});
