/** Geometry and drawing for the layer the hero water refracts: a tonal オム and a coral disc behind the avatar. */

type Box = { left: number; top: number; width: number; height: number };
export type SceneLayout = { cx: number; cy: number; r: number; kanaSize: number; kanaDy: number };
export type SceneColors = { background: string; kana: string; kanaAlpha: number; ink: string; inkAlpha: number; disc: string; ring: string };

// measured off the Figma hero (5:41 desktop, 21:98 mobile): disc behind the head, オム set higher and larger on desktop
const FACE_Y = 0.26; // disc centre as a fraction of the avatar box height
const DISC = 0.366; // disc radius as a fraction of the avatar box width
const KANA = { wide: { size: 1.92, dy: -0.44 }, narrow: { size: 1.72, dy: -0.13 } }; // in disc radii

/** Disc centre and radius in canvas pixels, measured from the hero and avatar boxes (both in viewport coordinates). */
export function sceneLayout(hero: Box, avatar: Box, dpr: number): SceneLayout {
  const k = hero.width < 1024 ? KANA.narrow : KANA.wide;
  if (!avatar.width) {
    const w = hero.width / 2;
    return { cx: (hero.width * 3) / 4 * dpr, cy: (hero.height / 2) * dpr, r: w * DISC * dpr, kanaSize: k.size, kanaDy: k.dy };
  }
  return {
    cx: (avatar.left - hero.left + avatar.width / 2) * dpr,
    cy: (avatar.top - hero.top + avatar.height * FACE_Y) * dpr,
    r: avatar.width * DISC * dpr,
    kanaSize: k.size,
    kanaDy: k.dy,
  };
}

/** Water grid width: fine enough for clean rings, smaller on phones to keep the GPU cool. */
export const simWidth = (cssWidth: number) => (cssWidth < 800 ? 384 : 512);

export function drawScene(c: CanvasRenderingContext2D, w: number, h: number, l: SceneLayout, col: SceneColors, serif: string) {
  c.fillStyle = col.background;
  c.fillRect(0, 0, w, h);
  c.strokeStyle = col.ring;
  c.lineWidth = Math.max(1, l.r / 250);
  c.setLineDash([l.r / 120, l.r / 40]);
  c.beginPath();
  c.arc(l.cx, l.cy, l.r * 1.16, 0, Math.PI * 2);
  c.stroke();
  c.setLineDash([]);
  c.fillStyle = col.disc;
  c.beginPath();
  c.arc(l.cx, l.cy, l.r, 0, Math.PI * 2);
  c.fill();
  // kana in front of the disc as a thin ink wash: tonal on the background, a darker stroke across the coral
  c.globalAlpha = col.kanaAlpha;
  c.fillStyle = col.kana;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.font = `600 ${l.r * l.kanaSize}px ${serif}`;
  c.fillText("オム", l.cx, l.cy + l.r * l.kanaDy);
  // across the disc the same strokes go darker, like sumi brushed over the sun
  c.save();
  c.beginPath();
  c.arc(l.cx, l.cy, l.r, 0, Math.PI * 2);
  c.clip();
  c.globalAlpha = col.inkAlpha;
  c.fillStyle = col.ink;
  c.fillText("オム", l.cx, l.cy + l.r * l.kanaDy);
  c.restore();
  c.globalAlpha = 1;
}
