import { describe, expect, it } from "vitest";
import { createMemoryProviderStore, isProvider, providerStatuses } from "./providers";

const env = { googleEmail: "a@b.c", githubId: "42" };
const none = { connected: [], disabled: [] };

describe("providerStatuses", () => {
  it("marks the session provider connected even before it is stored; it is the only one, so not removable", () => {
    expect(providerStatuses(none, "google", env)).toEqual([
      { provider: "google", connected: true, current: true, configured: true, removable: false },
      { provider: "github", connected: false, current: false, configured: true, removable: false },
    ]);
  });
  it("with two connected, each can be removed", () => {
    expect(providerStatuses({ connected: ["github"], disabled: [] }, "google", env).map((s) => [s.connected, s.removable])).toEqual([
      [true, true],
      [true, true],
    ]);
  });
  it("a disabled provider is not connected, even as the session provider", () => {
    const s = providerStatuses({ connected: ["github"], disabled: ["google"] }, "google", env);
    expect(s.map((x) => x.connected)).toEqual([false, true]);
    expect(s[1].removable).toBe(false);
  });
  it("never shows a provider without allowlist config as connected, nor counts it toward removable", () => {
    const s = providerStatuses({ connected: ["github"], disabled: [] }, "google", { googleEmail: "a@b.c" });
    expect(s[1]).toMatchObject({ connected: false, configured: false });
    expect(s[0].removable).toBe(false);
  });
});

describe("provider store", () => {
  it("records once, in a stable order", async () => {
    const s = createMemoryProviderStore();
    await s.markConnected("github");
    await s.markConnected("google");
    await s.markConnected("github");
    expect((await s.state()).connected).toEqual(["google", "github"]);
  });
  it("disconnect blocks the provider until enable; connected again only after a sign-in", async () => {
    const s = createMemoryProviderStore();
    await s.markConnected("github");
    await s.disconnect("github");
    expect(await s.state()).toEqual({ connected: [], disabled: ["github"] });
    await s.enable("github");
    expect(await s.state()).toEqual({ connected: [], disabled: [] });
    await s.markConnected("github");
    expect((await s.state()).connected).toEqual(["github"]);
  });
  it("isProvider rejects anything else", () => {
    expect(isProvider("github")).toBe(true);
    expect(isProvider("gitlab")).toBe(false);
    expect(isProvider(undefined)).toBe(false);
  });
});
