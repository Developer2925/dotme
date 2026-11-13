type SvgIcon = { svg: string; variants: { mono?: string } };

/** Brand SVG → CSS mask data URI, so the icon takes the text colour and no HTML is injected. Server-side use. */
export const iconMask = (icon: SvgIcon) =>
  `url("data:image/svg+xml,${encodeURIComponent(icon.variants.mono ?? icon.svg)}")`;
