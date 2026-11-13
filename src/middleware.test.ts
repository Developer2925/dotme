import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { describe, expect, it } from "vitest";
import { config } from "./middleware";

const matches = (url: string) => unstable_doesMiddlewareMatch({ config, url });

describe("middleware matcher", () => {
  it("handles public pages", () => {
    expect(matches("/")).toBe(true);
    expect(matches("/projects/x")).toBe(true);
    expect(matches("/administrator")).toBe(true);
  });
  it("skips admin, auth and api", () => {
    expect(matches("/admin")).toBe(false);
    expect(matches("/admin/repos")).toBe(false);
    expect(matches("/api/auth/signin")).toBe(false);
    expect(matches("/media/0123456789abcdef01234567")).toBe(false);
  });
});
