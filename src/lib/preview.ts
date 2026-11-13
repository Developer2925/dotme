/**
 * Empty image-preview card for projects without a screenshot yet: window bar, dashed drop area and an image
 * icon, tinted with the project accent on a transparent background (reads in light and dark themes).
 * Returned as an SVG data URI so the carousel's <img> pipeline and orbit animation stay unchanged.
 */
export function preview(accent: string): string {
  if (!/^#[0-9a-fA-F]{6}$/.test(accent)) throw new Error(`preview: bad accent ${accent}`);
  const a = accent;
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 220">` +
    `<rect x="4" y="4" width="292" height="212" rx="22" fill="${a}" fill-opacity=".14" stroke="${a}" stroke-opacity=".55" stroke-width="2"/>` +
    `<path d="M4 46h292" stroke="${a}" stroke-opacity=".35" stroke-width="2"/>` +
    `<circle cx="28" cy="25" r="5" fill="${a}" fill-opacity=".9"/>` +
    `<circle cx="46" cy="25" r="5" fill="${a}" fill-opacity=".55"/>` +
    `<circle cx="64" cy="25" r="5" fill="${a}" fill-opacity=".3"/>` +
    `<rect x="22" y="62" width="256" height="136" rx="14" fill="none" stroke="${a}" stroke-opacity=".45" stroke-width="2" stroke-dasharray="7 7"/>` +
    // image icon: frame, sun, two hills
    `<g fill="none" stroke="${a}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" stroke-opacity=".85">` +
    `<rect x="122" y="104" width="56" height="44" rx="7"/>` +
    `<circle cx="138" cy="118" r="4.5"/>` +
    `<path d="M124 144l17-17 12 12 8-8 15 15"/>` +
    `</g></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
