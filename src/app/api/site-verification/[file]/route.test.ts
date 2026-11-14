import { afterEach, describe, expect, it, vi } from "vitest";
import { GET } from "./route";

const call = (file: string) => GET(new Request("http://x"), { params: Promise.resolve({ file }) });

describe("site verification file", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("serves the configured file with the content Search Console expects", async () => {
    vi.stubEnv("GOOGLE_SITE_VERIFICATION_FILE", "google1234abcd.html");
    const res = await call("google1234abcd.html");
    expect(res.status).toBe(200);
    expect(await res.text()).toBe("google-site-verification: google1234abcd.html");
  });

  it("404s any other name, and everything when unset", async () => {
    vi.stubEnv("GOOGLE_SITE_VERIFICATION_FILE", "google1234abcd.html");
    expect((await call("google9999.html")).status).toBe(404);
    vi.stubEnv("GOOGLE_SITE_VERIFICATION_FILE", "");
    expect((await call("google1234abcd.html")).status).toBe(404);
  });
});
