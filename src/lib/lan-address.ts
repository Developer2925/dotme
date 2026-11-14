import { networkInterfaces, type NetworkInterfaceInfo } from "node:os";

const PRIVATE = /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/;

/** First private (RFC 1918) IPv4 address of this machine, or null. A phone on the same Wi-Fi can reach it. */
export function pickLanAddress(ifaces: NodeJS.Dict<NetworkInterfaceInfo[]>): string | null {
  for (const list of Object.values(ifaces)) for (const a of list ?? []) if (a.family === "IPv4" && !a.internal && PRIVATE.test(a.address)) return a.address;
  return null;
}

/** Development only: `http://<lan ip>:<port>`, so a QR code opens this dev server on a phone. Null in production. */
export function devLanOrigin(): string | null {
  if (process.env.NODE_ENV !== "development") return null;
  const ip = pickLanAddress(networkInterfaces());
  return ip ? `http://${ip}:${process.env.PORT ?? "3000"}` : null;
}
