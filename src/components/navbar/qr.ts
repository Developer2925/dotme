import qrcode from "qrcode-generator";

/** Share of the code's width kept clear for the centre logo. Level H recovers ~30% damage, so 22% leaves margin. */
export const LOGO_FRACTION = 0.22;

/** Dark/light modules of a QR code for `text`, at error correction H so the logo cannot break scanning. */
export function qrMatrix(text: string): boolean[][] {
  const q = qrcode(0, "H");
  q.addData(text, "Byte");
  q.make();
  const n = q.getModuleCount();
  return Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => q.isDark(r, c)));
}

/** The three 7×7 corner finder patterns; drawn as rounded squares instead of dots. */
export const inFinder = (r: number, c: number, n: number) => (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);

/**
 * Centre coordinates of the 5×5 alignment patterns for a code `n` modules wide (QR spec, ISO/IEC 18004 Annex E),
 * minus the three that would overlap a finder. Scanners use them to correct the grid, so they are drawn solid:
 * as round dots, a reader could not find them (verified with jsQR).
 */
export function alignmentCenters(n: number): [number, number][] {
  const version = (n - 17) / 4;
  if (version < 2) return [];
  const count = Math.floor(version / 7) + 2;
  const step = version === 32 ? 26 : Math.ceil((version * 4 + 4) / (count * 2 - 2)) * 2;
  const pos = [6];
  for (let p = n - 7; pos.length < count; p -= step) pos.splice(1, 0, p);
  const last = pos.length - 1;
  return pos
    .flatMap((r, i) => pos.map((c, j): [number, number, boolean] => [r, c, (i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0)]))
    .filter(([, , finder]) => !finder)
    .map(([r, c]) => [r, c]);
}

const inAlignment = (r: number, c: number, centers: [number, number][]) => centers.some(([ar, ac]) => Math.abs(r - ar) <= 2 && Math.abs(c - ac) <= 2);

/** Modules under the centre logo, left empty. */
export function inLogo(r: number, c: number, n: number) {
  const half = (n * LOGO_FRACTION) / 2;
  const mid = (n - 1) / 2;
  return Math.abs(r - mid) <= half && Math.abs(c - mid) <= half;
}

export type QrShapes = {
  size: number;
  dots: [number, number][];
  finders: [number, number][];
  aligns: [number, number][];
  logo: { x: number; size: number };
};

/**
 * Drawing plan in module units: one round dot per dark module (finder and logo zones excluded), the top-left corner of
 * each finder and alignment pattern, and the logo square. `size` includes a 2-module quiet zone on each side.
 */
export function qrShapes(text: string): QrShapes {
  const m = qrMatrix(text);
  const n = m.length;
  const q = 2;
  const centers = alignmentCenters(n).filter(([r, c]) => !inLogo(r, c, n));
  const dots: [number, number][] = [];
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++) if (m[r][c] && !inFinder(r, c, n) && !inLogo(r, c, n) && !inAlignment(r, c, centers)) dots.push([c + q + 0.5, r + q + 0.5]);
  const logoSize = n * LOGO_FRACTION;
  return {
    size: n + q * 2,
    dots,
    finders: [
      [q, q],
      [q + n - 7, q],
      [q, q + n - 7],
    ],
    aligns: centers.map(([r, c]) => [c + q - 2, r + q - 2]),
    logo: { x: q + (n - logoSize) / 2, size: logoSize },
  };
}
