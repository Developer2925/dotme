import type { Glyph } from "@/lib/content/icons";

const MONO = "bg-current [mask-position:center] [mask-repeat:no-repeat] [mask-size:contain]";
const COLOR = "bg-center bg-no-repeat bg-contain";

/** Decorative icon: drawn in the text colour through a mask, or in its own colours as a background image. */
export function IconGlyph({ icon, className }: { icon: Glyph; className: string }) {
  const style = icon.color ? { backgroundImage: icon.url } : { maskImage: icon.url, WebkitMaskImage: icon.url };
  return <span aria-hidden style={style} className={`shrink-0 ${icon.color ? COLOR : MONO} ${className}`} />;
}
