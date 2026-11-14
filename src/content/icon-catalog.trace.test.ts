import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";
import nextConfig from "../../next.config";

const require = createRequire(import.meta.url);
// the same matcher and route names Next's build uses (next/dist/build/collect-build-traces.js)
const picomatch: (glob: string, o: object) => (s: string) => boolean = require("next/dist/compiled/picomatch");
const { normalizeAppPath }: { normalizeAppPath: (p: string) => string } = require("next/dist/shared/lib/router/utils/app-paths");

// The catalog is read from node_modules by a path built at run time, which Next's file tracing can't see: without
// an explicit include, deployed functions (Vercel) have no icon files and every catalog icon is "unknown".
describe("icon catalog in deployed functions", () => {
  it("is traced into the admin routes and the home page", () => {
    const includes = nextConfig.outputFileTracingIncludes ?? {};
    const filesFor = (entry: string) =>
      Object.entries(includes).flatMap(([glob, files]) =>
        picomatch(glob, { dot: true, contains: true })(normalizeAppPath(entry)) ? files : [],
      );
    for (const entry of ["app/admin/(app)/page", "app/admin/(app)/settings/page", "app/[locale]/page"]) {
      expect(filesFor(entry), entry).toContain("./node_modules/@thesvg/icons/dist/*.cjs");
    }
  });
});
