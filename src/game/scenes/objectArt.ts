import Phaser from "phaser";
import type { ObjectId } from "../../core/mansion";
import { DRESSING, DRESS_COLORS, FX, FX_COLORS } from "../presentation";

type G = Phaser.GameObjects.Graphics;
type Pt = [number, number];

const v = (pts: Pt[], ox: number, oy: number) => pts.map(([px, py]) => new Phaser.Math.Vector2(ox + px, oy + py));

/**
 * Procedural furniture-style art for the four scare objects. `prog` is the scare effect progress
 * (null when idle) and drives the existing per-object animations.
 */
export function drawObjectArt(g: G, id: ObjectId, x: number, y: number, prog: number | null, flicker: number, possessed: boolean): void {
  if (possessed) {
    g.fillStyle(DRESS_COLORS.gold, DRESSING.possessHaloAlpha).fillCircle(x, y, DRESSING.possessHaloRadius);
    g.lineStyle(2, DRESS_COLORS.gold, 0.9).strokeCircle(x, y, DRESSING.possessHaloRadius);
  }
  switch (id) {
    case "chandelier":
      return chandelier(g, x, y, prog, flicker);
    case "piano":
      return piano(g, x, y, prog);
    case "mirror":
      return mirror(g, x, y, prog);
    case "painting":
      return painting(g, x, y, prog);
  }
}

function chandelier(g: G, x: number, y: number, prog: number | null, flicker: number): void {
  const L = 50;
  const swing = prog === null ? 0 : Math.sin(prog * FX.scareSeconds * FX.chandelierSwingHz * Math.PI * 2) * FX.chandelierSwingRad * (1 - prog);
  const hx = x + Math.sin(swing) * L;
  const hy = y - L + Math.cos(swing) * L;
  g.lineStyle(2, FX_COLORS.pendulum).lineBetween(x, y - L, hx, hy - 8);
  g.fillStyle(DRESS_COLORS.gold).fillCircle(hx, hy - 6, 4).fillCircle(hx, hy, 5);
  // Curved arms: a shallow arc each side, ending in a cup and candle.
  const ends: Pt[] = [[-30, 6], [-16, 12], [0, 14], [16, 12], [30, 6]];
  const arc: Pt[] = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    const px = -30 + t * 60;
    arc.push([px, 14 - 8 * (px / 30) ** 2]);
  }
  g.lineStyle(2, DRESS_COLORS.gold).strokePoints(v(arc, hx, hy), false);
  g.lineStyle(2, DRESS_COLORS.goldDark).lineBetween(hx, hy + 2, hx - 18, hy + 11).lineBetween(hx, hy + 2, hx + 18, hy + 11);
  const flame = FX.flameRadius * 1.3 * (prog === null ? flicker : FX.gutterMin + (1 - FX.gutterMin) * prog);
  for (const [cx, cy] of ends) {
    const px = hx + cx;
    const py = hy + cy - 6;
    g.fillStyle(DRESS_COLORS.gold).fillRect(px - 2.5, py, 5, 3);
    g.fillStyle(DRESS_COLORS.tableCloth).fillRect(px - 1.5, py - 6, 3, 6);
    g.fillStyle(FX_COLORS.candle, 0.35).fillCircle(px, py - 9, flame * 2.2);
    g.fillStyle(FX_COLORS.candle).fillCircle(px, py - 9, flame);
  }
  // Hanging crystals.
  const n = DRESSING.crystalCount;
  for (let i = 0; i < n; i++) {
    const cx = hx - 27 + (54 * i) / (n - 1);
    const cy = hy + 14 - 8 * ((cx - hx) / 30) ** 2;
    const len = 8 + ((i * 5) % 3) * 3;
    g.lineStyle(1, DRESS_COLORS.crystal, 0.6).lineBetween(cx, cy, cx, cy + 4);
    g.fillStyle(DRESS_COLORS.crystal, 0.9).fillPoints(v([[0, 4], [3, 4 + len / 2], [0, 4 + len], [-3, 4 + len / 2]], cx, cy), true);
  }
}

function piano(g: G, x: number, y: number, prog: number | null): void {
  const slam = prog !== null && prog >= FX.pianoSlamAt;
  const angle = slam ? 0 : -FX.pianoLidOpenRad * (prog === null ? 1 : 1 - prog / FX.pianoSlamAt);
  g.fillStyle(0x000000, 0.35).fillEllipse(x + 4, y + 30, 92, 12);
  // Legs.
  g.fillStyle(DRESS_COLORS.pianoBody).fillRect(x - 40, y + 22, 5, 11).fillRect(x + 28, y + 20, 5, 12).fillRect(x - 6, y + 24, 5, 9);
  // Curved grand body.
  const body: Pt[] = [[-42, -20], [8, -22], [28, -16], [40, -2], [38, 12], [24, 22], [-4, 24], [-42, 24]];
  g.fillStyle(DRESS_COLORS.pianoBody).fillPoints(v(body, x, y), true);
  g.lineStyle(1, DRESS_COLORS.pianoSheen).strokePoints(v(body, x, y), true);
  // Keys along the left edge: white keys with black keys.
  g.fillStyle(DRESS_COLORS.keyWhite).fillRect(x - 42, y - 14, 14, 36);
  for (let i = 0; i < 7; i++) g.lineStyle(1, 0x777066).lineBetween(x - 42, y - 14 + i * 5.1, x - 28, y - 14 + i * 5.1);
  g.fillStyle(DRESS_COLORS.keyBlack);
  for (const k of [0, 1, 3, 4, 5]) g.fillRect(x - 42, y - 12 + k * 5.1, 8, 3);
  // Propped lid, hinged along the top edge. Slams flat on the scare.
  const hx = x - 24;
  const hy = y - 20;
  const len = 66;
  const dx = Math.cos(angle) * len;
  const dy = Math.sin(angle) * len;
  const th = slam || angle === 0 ? 3 : 8;
  g.fillStyle(DRESS_COLORS.pianoSheen).fillPoints(
    [new Phaser.Math.Vector2(hx, hy), new Phaser.Math.Vector2(hx + dx, hy + dy), new Phaser.Math.Vector2(hx + dx, hy + dy + th), new Phaser.Math.Vector2(hx, hy + th)],
    true,
  );
  g.lineStyle(1, DRESS_COLORS.keyWhite, 0.6).lineBetween(hx, hy, hx + dx, hy + dy);
  if (!slam) g.lineStyle(2, DRESS_COLORS.goldDark).lineBetween(hx + dx * 0.7, hy + dy * 0.7 + th, hx + 22, hy + 3);
}

function mirror(g: G, x: number, y: number, prog: number | null): void {
  g.fillStyle(0x000000, 0.3).fillEllipse(x + 3, y + 4, 50, 68);
  g.fillStyle(DRESS_COLORS.goldDark).fillEllipse(x, y, 52, 68);
  g.fillStyle(DRESS_COLORS.gold).fillEllipse(x, y, 48, 64);
  g.fillStyle(DRESS_COLORS.goldDark).fillEllipse(x, y, 38, 54);
  g.fillStyle(DRESS_COLORS.mirrorGlass).fillEllipse(x, y, 34, 50);
  // Ornaments: crown jewel on top, gems at the sides, scroll at the foot.
  g.fillStyle(DRESS_COLORS.gold).fillCircle(x, y - 35, 5).fillCircle(x - 9, y - 33, 3).fillCircle(x + 9, y - 33, 3).fillCircle(x, y + 35, 4);
  g.fillStyle(0xb8362f).fillCircle(x, y - 35, 2).fillCircle(x - 25, y, 2).fillCircle(x + 25, y, 2);
  g.lineStyle(3, DRESS_COLORS.mirrorHighlight, 0.7).lineBetween(x - 9, y - 14, x - 3, y - 22);
  g.lineStyle(2, DRESS_COLORS.mirrorHighlight, 0.5).lineBetween(x - 12, y - 6, x - 10, y - 10);
  if (prog !== null && prog >= FX.mirrorCrackAt) {
    g.lineStyle(1.5, FX_COLORS.crack).lineBetween(x - 14, y - 20, x - 3, y - 4).lineBetween(x - 3, y - 4, x + 12, y + 2).lineBetween(x + 12, y + 2, x + 8, y + 20).lineBetween(x - 3, y - 4, x - 8, y + 18);
  }
}

function painting(g: G, x: number, y: number, prog: number | null): void {
  const tilt = prog === null ? 0 : Math.min(1, prog / FX.paintingDropAt) * FX.paintingTiltRad;
  const drop = prog !== null && prog >= FX.paintingDropAt ? ((prog - FX.paintingDropAt) / (1 - FX.paintingDropAt)) * FX.paintingDropPx : 0;
  const c = Math.cos(tilt);
  const s = Math.sin(tilt);
  const poly = (color: number, pts: Pt[], alpha = 1) =>
    g.fillStyle(color, alpha).fillPoints(
      pts.map(([px, py]) => new Phaser.Math.Vector2(x + px * c - py * s, y + drop + px * s + py * c)),
      true,
    );
  const rect = (color: number, x0: number, y0: number, x1: number, y1: number) => poly(color, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
  rect(0x000000, -30, -22, 38, 30); // shadow
  rect(DRESS_COLORS.goldDark, -36, -28, 36, 28);
  rect(DRESS_COLORS.gold, -34, -26, 34, 26);
  rect(DRESS_COLORS.goldDark, -29, -21, 29, 21);
  rect(DRESS_COLORS.paintingSky, -27, -19, 27, 19);
  poly(DRESS_COLORS.paintingMoon, [[12, -14], [17, -14], [20, -10], [17, -6], [12, -6], [9, -10]]);
  poly(DRESS_COLORS.paintingHill, [[-27, 19], [-27, 6], [-14, 0], [0, 8], [14, 2], [27, 8], [27, 19]]);
  poly(DRESS_COLORS.paintingHouse, [[-12, 14], [-12, 4], [-6, -3], [0, 4], [0, 14]]);
  rect(DRESS_COLORS.paintingWindow, -8, 6, -4, 10);
}
