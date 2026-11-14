import type { NextConfig } from "next";
import { networkInterfaces } from "node:os";

const isDev = process.env.NODE_ENV !== "production";

// 'unsafe-inline' scripts: Next's inline bootstrap needs it until nonce-based CSP is added.
// 'unsafe-eval' only in dev (React Refresh).
const csp = (formAction = "'self'") =>
  [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    `connect-src 'self'${isDev ? " ws:" : ""}`,
    "object-src 'none'",
    "base-uri 'self'",
    `form-action ${formAction}`,
    "frame-ancestors 'none'",
    // not in dev: a phone opening the dev server over http://<lan ip> would have every asset upgraded to https and fail
    ...(isDev ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");

// dev only: let a phone on the same network load the dev server's scripts (the navbar QR points it at this address)
const lanAddresses = isDev
  ? Object.values(networkInterfaces())
      .flat()
      .filter((a) => a && a.family === "IPv4" && !a.internal)
      .map((a) => a!.address)
  : [];

// admin: sign-in forms redirect to the OAuth providers; never cached, never indexed
const adminHeaders = [
  { key: "Content-Security-Policy", value: csp("'self' https://accounts.google.com https://github.com") },
  { key: "Cache-Control", value: "private, no-store" },
  { key: "X-Robots-Tag", value: "noindex, nofollow" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  allowedDevOrigins: lanAddresses,
  // content/icon-catalog.ts reads these by a run-time path that file tracing can't follow; without this, deployed
  // functions have no catalog and every catalog icon is "unknown". Next matches these keys with `contains`, so any key
  // applies to every route: one key, all routes (~51 MB of text per function, far under Vercel's 250 MB).
  outputFileTracingIncludes: { "/**/*": ["./node_modules/@thesvg/icons/dist/*.cjs"] },
  // Search Console verification file (served by app/api/site-verification; only the configured name answers)
  async rewrites() {
    return [{ source: "/:file(google[0-9a-z]+\\.html)", destination: "/api/site-verification/:file" }];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp() },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
        ],
      },
      // later entries win for the same header key
      { source: "/admin", headers: adminHeaders },
      { source: "/admin/:path*", headers: adminHeaders },
      { source: "/api/auth/:path*", headers: adminHeaders },
    ];
  },
};

export default nextConfig;
