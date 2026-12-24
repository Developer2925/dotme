/** Geometry and drawing for the layer the hero water refracts: a tonal オム and a coral disc behind the avatar. */

type Box = { left: number; top: number; width: number; height: number };
export type SceneLayout = { cx: number; cy: number; r: number };
export type SceneColors = { background: string; kana: string; kanaAlpha: number; ink: string; inkAlpha: number; disc: string; ring: string };

const FACE_Y = 0.36; // disc centre as a fraction of the avatar box: behind head and shoulders
const DISC = 0.4; // disc radius as a fraction of the avatar box width

/** Disc centre and radius in canvas pixels, measured from the hero and avatar boxes (both in viewport coordinates). */
export function sceneLayout(hero: Box, avatar: Box, dpr: number): SceneLayout {
  if (!avatar.width) {
    const w = hero.width / 2;
    return { cx: (hero.width * 3) / 4 * dpr, cy: (hero.height / 2) * dpr, r: w * DISC * dpr };
  }
  return {
    cx: (avatar.left - hero.left + avatar.width / 2) * dpr,
    cy: (avatar.top - hero.top + avatar.height * FACE_Y) * dpr,
    r: avatar.width * DISC * dpr,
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
  c.font = `600 ${l.r * 2.1}px ${serif}`;
  c.fillText("オム", l.cx, l.cy - l.r * 0.15);
  // across the disc the same strokes go darker, like sumi brushed over the sun
  c.save();
  c.beginPath();
  c.arc(l.cx, l.cy, l.r, 0, Math.PI * 2);
  c.clip();
  c.globalAlpha = col.inkAlpha;
  c.fillStyle = col.ink;
  c.fillText("オム", l.cx, l.cy - l.r * 0.15);
  c.restore();
  c.globalAlpha = 1;
}
