import { describe, expect, it, vi } from "vitest";
import type { NetworkInterfaceInfo } from "node:os";
import { devLanOrigin, pickLanAddress } from "./lan-address";

const a = (address: string, internal = false, family: "IPv4" | "IPv6" = "IPv4") =>
  ({ address, internal, family, netmask: "", mac: "", cidr: null, scopeid: 0 }) as NetworkInterfaceInfo;

describe("pickLanAddress", () => {
  it("skips loopback, IPv6 and public addresses, returns the private IPv4", () => {
    expect(pickLanAddress({ lo0: [a("127.0.0.1", true)], utun: [a("fe80::1", false, "IPv6")], vpn: [a("8.8.8.8")], en0: [a("192.168.1.23")] })).toBe("192.168.1.23");
  });
  it("accepts 10/8 and 172.16/12, rejects 172.32", () => {
    expect(pickLanAddress({ en0: [a("10.0.0.5")] })).toBe("10.0.0.5");
    expect(pickLanAddress({ en0: [a("172.20.1.2")] })).toBe("172.20.1.2");
    expect(pickLanAddress({ en0: [a("172.32.0.1")] })).toBeNull();
  });
  it("null when there is no network", () => {
    expect(pickLanAddress({})).toBeNull();
  });
});

describe("devLanOrigin", () => {
  it("never exposes the machine's address outside development", () => {
    vi.stubEnv("NODE_ENV", "production");
    expect(devLanOrigin()).toBeNull();
    vi.unstubAllEnvs();
  });
});
