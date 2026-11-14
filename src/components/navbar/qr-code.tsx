import { useMemo } from "react";
import { qrShapes } from "./qr";

/**
 * Rounded-dot QR code with a logo in the middle. Always dark on white: inverted codes (light on dark) fail in some
 * scanner apps, so the code does not follow the site theme.
 */
export function QrCode({ text, logo, label }: { text: string; logo: string; label: string }) {
  const s = useMemo(() => qrShapes(text), [text]);
  const ink = "#141414";
  return (
    <svg viewBox={`0 0 ${s.size} ${s.size}`} role="img" aria-label={label} className="block size-full">
      <rect width={s.size} height={s.size} rx={2} fill="#fff" />
      {s.dots.map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={0.42} fill={ink} />
      ))}
      {s.finders.map(([x, y]) => (
        <g key={`${x}-${y}`}>
          <rect x={x + 0.5} y={y + 0.5} width={6} height={6} rx={2} fill="none" stroke={ink} strokeWidth={1} />
          <rect x={x + 2} y={y + 2} width={3} height={3} rx={1} fill={ink} />
        </g>
      ))}
      {s.aligns.map(([x, y]) => (
        <g key={`a${x}-${y}`}>
          <rect x={x + 0.5} y={y + 0.5} width={4} height={4} rx={1.4} fill="none" stroke={ink} strokeWidth={1} />
          <circle cx={x + 2.5} cy={y + 2.5} r={0.5} fill={ink} />
        </g>
      ))}
      <rect x={s.logo.x} y={s.logo.x} width={s.logo.size} height={s.logo.size} rx={s.logo.size * 0.28} fill="#fff" />
      <image
        href={logo}
        x={s.logo.x + s.logo.size * 0.12}
        y={s.logo.x + s.logo.size * 0.12}
        width={s.logo.size * 0.76}
        height={s.logo.size * 0.76}
        style={{ clipPath: "circle(50%)" }}
      />
    </svg>
  );
}
