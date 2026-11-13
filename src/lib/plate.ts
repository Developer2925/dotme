const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/**
 * Round placeholder "plate" for the project carousel: tinted disc + initials, as an SVG data URI.
 * shortcut: monogram stands in for a screenshot; swap for a round screenshot cut-out when assets arrive.
 */
export function plate(name: string, accent: string): string {
  if (!/^#[0-9a-fA-F]{6}$/.test(accent)) throw new Error(`plate: bad accent ${accent}`);
  const initials = esc([...name.replace(/\s+/g, "")].slice(0, 2).join("").toUpperCase());
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">` +
    `<defs><radialGradient id="g" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#F4EFE4"/><stop offset="1" stop-color="${accent}"/></radialGradient></defs>` +
    `<circle cx="100" cy="100" r="96" fill="url(#g)"/>` +
    `<circle cx="100" cy="100" r="74" fill="none" stroke="#1E1E1E" stroke-opacity=".12" stroke-width="1.5"/>` +
    `<text x="100" y="100" text-anchor="middle" dominant-baseline="central" font-family="Georgia, 'Times New Roman', serif" font-size="58" fill="#1E1E1E" fill-opacity=".85">${initials}</text>` +
    `</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
