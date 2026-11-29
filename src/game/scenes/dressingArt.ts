import Phaser from "phaser";
import { MANSION, type RoomId } from "../../core/balance";
import { furnitureOf, plankRows, type Box } from "../dressing";
import { COLORS, DRESSING, DRESS_COLORS, SIZES } from "../presentation";

const ROOM_IDS = Object.keys(MANSION.rooms) as RoomId[];
type G = Phaser.GameObjects.Graphics;

/** Draws all static room dressing once. Call on a dedicated Graphics, never per frame. */
export function drawStaticDressing(g: G): void {
  g.fillStyle(DRESS_COLORS.outside).fillRect(0, 0, MANSION.width, MANSION.height);
  // Outside-room floor: faint flagstone seams so it is not a flat fill.
  g.lineStyle(1, COLORS.floor, 0.9);
  for (let x = 0; x <= MANSION.width; x += 48) g.lineBetween(x, 0, x, MANSION.height);
  for (let y = 0; y <= MANSION.height; y += 48) g.lineBetween(0, y, MANSION.width, y);

  for (const id of ROOM_IDS) {
    const r = MANSION.rooms[id];
    if (id === "entrance") drawTiles(g, r);
    else drawPlanks(g, r, id === "dining");
    drawWalls(g, r);
  }
  drawBed(g, furnitureOf("bed").box);
  drawDesk(g, furnitureOf("desk").box);
  drawBookshelf(g, furnitureOf("bookshelf").box);
  drawRug(g, furnitureOf("rug").box);
  drawDiningTable(g, furnitureOf("diningTable").box);
  drawSideboard(g, furnitureOf("sideboard").box);
  drawDoor(g);
}

type Rc = { x: number; y: number; width: number; height: number };

function drawPlanks(g: G, r: Rc, dining: boolean): void {
  const a = dining ? DRESS_COLORS.plankDining : DRESS_COLORS.plankA;
  const b = dining ? DRESS_COLORS.plankDiningB : DRESS_COLORS.plankB;
  for (const row of plankRows(r, DRESSING.plankHeight, DRESSING.plankWidth)) {
    g.fillStyle(row.tone === 0 ? a : b).fillRect(r.x, row.y, r.width, row.h);
    g.lineStyle(1, DRESS_COLORS.plankSeam, 0.9).lineBetween(r.x, row.y, r.x + r.width, row.y);
    for (const sx of row.seams) g.lineBetween(sx, row.y, sx, row.y + row.h);
  }
}

function drawTiles(g: G, r: Rc): void {
  const t = 40;
  for (let ty = 0; ty < r.height / t; ty++) {
    for (let tx = 0; tx < r.width / t; tx++) {
      g.fillStyle((tx + ty) % 2 === 0 ? 0x2d2836 : 0x25202e).fillRect(r.x + tx * t, r.y + ty * t, t, t);
    }
  }
}

/** Darker wall band along the top edge, wood trim beneath it, baseboard at the bottom and the room outline. */
function drawWalls(g: G, r: Rc): void {
  g.fillStyle(DRESS_COLORS.wallBand, 0.92).fillRect(r.x, r.y, r.width, DRESSING.wallBandHeight);
  g.fillStyle(DRESS_COLORS.trim).fillRect(r.x, r.y + DRESSING.wallBandHeight, r.width, 3);
  g.fillStyle(DRESS_COLORS.trimLight, 0.7).fillRect(r.x, r.y + DRESSING.wallBandHeight, r.width, 1);
  g.fillStyle(DRESS_COLORS.trim).fillRect(r.x, r.y + r.height - 4, r.width, 4);
  g.lineStyle(SIZES.roomLineWidth, COLORS.roomLine).strokeRect(r.x, r.y, r.width, r.height);
}

function drawRug(g: G, b: Box): void {
  const f = DRESSING.rugFringe;
  g.lineStyle(1, DRESS_COLORS.rugFringe, 0.9);
  for (let y = b.y + 3; y < b.y + b.h - 2; y += DRESSING.fringeGap / 2) {
    g.lineBetween(b.x - f, y, b.x, y).lineBetween(b.x + b.w, y, b.x + b.w + f, y);
  }
  g.fillStyle(DRESS_COLORS.rugBorder).fillRect(b.x, b.y, b.w, b.h);
  g.fillStyle(DRESS_COLORS.rugBase).fillRect(b.x + 4, b.y + 4, b.w - 8, b.h - 8);
  g.lineStyle(1, DRESS_COLORS.rugBorder, 0.8).strokeRect(b.x + 9, b.y + 9, b.w - 18, b.h - 18);
  g.fillStyle(DRESS_COLORS.rugInner).fillRect(b.x + 10, b.y + 10, b.w - 20, b.h - 20);
  const n = Math.floor((b.w - 40) / 40);
  for (let i = 0; i < n; i++) {
    const cx = b.x + 20 + 20 + i * 40 + (b.w - 40 - n * 40) / 2;
    const cy = b.y + b.h / 2;
    g.fillStyle(DRESS_COLORS.rugDiamond).fillPoints([new Phaser.Math.Vector2(cx, cy - 14), new Phaser.Math.Vector2(cx + 14, cy), new Phaser.Math.Vector2(cx, cy + 14), new Phaser.Math.Vector2(cx - 14, cy)], true);
    g.fillStyle(DRESS_COLORS.rugBorder).fillCircle(cx, cy, 3);
  }
}

function drawBed(g: G, b: Box): void {
  g.fillStyle(0x000000, 0.35).fillRect(b.x + 4, b.y + 6, b.w, b.h);
  g.fillStyle(DRESS_COLORS.bedWood).fillRect(b.x, b.y, 14, b.h); // headboard on the left
  g.fillStyle(DRESS_COLORS.trimLight, 0.5).fillRect(b.x, b.y, 14, 2);
  g.fillStyle(DRESS_COLORS.bedWood).fillRect(b.x + 14, b.y + 6, b.w - 14, b.h - 12);
  g.fillStyle(DRESS_COLORS.bedBlanketDark).fillRect(b.x + 18, b.y + 10, b.w - 22, b.h - 20);
  g.fillStyle(DRESS_COLORS.bedBlanket).fillRect(b.x + 56, b.y + 10, b.w - 60, b.h - 20);
  g.lineStyle(1, DRESS_COLORS.pillow, 0.35).lineBetween(b.x + 56, b.y + 10, b.x + 56, b.y + b.h - 10);
  g.fillStyle(DRESS_COLORS.pillow).fillRoundedRect(b.x + 20, b.y + 14, 28, 34, 6).fillRoundedRect(b.x + 20, b.y + b.h - 48, 28, 34, 6);
  g.fillStyle(DRESS_COLORS.bedWood).fillRect(b.x + b.w - 8, b.y + 2, 8, b.h - 4);
}

function drawDesk(g: G, b: Box): void {
  g.fillStyle(0x000000, 0.35).fillRect(b.x + 3, b.y + 5, b.w, b.h - 20);
  g.fillStyle(DRESS_COLORS.deskWood).fillRect(b.x, b.y, b.w, b.h - 22);
  g.fillStyle(DRESS_COLORS.deskTop).fillRect(b.x + 3, b.y + 3, b.w - 6, b.h - 28);
  g.fillStyle(DRESS_COLORS.tableCloth, 0.85).fillRect(b.x + 12, b.y + 8, 22, 16); // papers
  g.fillStyle(DRESS_COLORS.candleGlow).fillCircle(b.x + b.w - 18, b.y + 14, 3);
  g.fillStyle(0x000000, 0.4).fillRect(b.x + b.w - 20, b.y + 18, 4, 3);
  g.fillStyle(DRESS_COLORS.chair).fillRoundedRect(b.x + b.w / 2 - 16, b.y + b.h - 20, 32, 18, 5); // chair
}

function drawBookshelf(g: G, b: Box): void {
  g.fillStyle(DRESS_COLORS.shelfWood).fillRect(b.x, b.y, b.w, b.h);
  g.fillStyle(DRESS_COLORS.shelfBack).fillRect(b.x + 3, b.y + 3, b.w - 6, b.h - 6);
  const rowH = (b.h - 6) / 2;
  for (let row = 0; row < 2; row++) {
    let x = b.x + 4;
    let i = row * 3;
    while (x < b.x + b.w - 8) {
      const w = 4 + ((i * 7) % 4);
      const h = rowH - 3 - ((i * 5) % 4);
      g.fillStyle(DRESS_COLORS.books[i % DRESS_COLORS.books.length]!).fillRect(x, b.y + 3 + row * rowH + (rowH - 1 - h), w, h);
      x += w + 1;
      i++;
    }
    g.fillStyle(DRESS_COLORS.shelfWood).fillRect(b.x + 3, b.y + 3 + (row + 1) * rowH - 1, b.w - 6, 2);
  }
}

function drawDiningTable(g: G, b: Box): void {
  const tx = b.x + 14;
  const ty = b.y + 24;
  const tw = b.w - 28;
  const th = b.h - 48;
  g.fillStyle(0x000000, 0.35).fillRect(tx + 4, ty + 5, tw, th);
  for (let i = 0; i < 3; i++) {
    const cx = tx + 22 + i * ((tw - 44) / 2);
    g.fillStyle(DRESS_COLORS.chair).fillRoundedRect(cx - 12, b.y + 2, 24, 20, 5).fillRoundedRect(cx - 12, b.y + b.h - 22, 24, 20, 5);
  }
  g.fillStyle(DRESS_COLORS.tableWood).fillRoundedRect(tx, ty, tw, th, 6);
  g.fillStyle(DRESS_COLORS.tableCloth, 0.9).fillRect(tx + 6, ty + 6, tw - 12, th - 12);
  for (let i = 0; i < 3; i++) {
    const cx = tx + 22 + i * ((tw - 44) / 2);
    g.fillStyle(DRESS_COLORS.plate).fillCircle(cx, ty + 12, 6).fillCircle(cx, ty + th - 12, 6);
    g.lineStyle(1, 0x999080).strokeCircle(cx, ty + 12, 6).strokeCircle(cx, ty + th - 12, 6);
  }
  g.fillStyle(DRESS_COLORS.candleGlow).fillCircle(tx + tw / 2, ty + th / 2, 3);
  g.fillStyle(DRESS_COLORS.trimLight).fillRect(tx + tw / 2 - 1, ty + th / 2 + 2, 2, 5);
}

function drawSideboard(g: G, b: Box): void {
  g.fillStyle(DRESS_COLORS.sideboard).fillRect(b.x, b.y, b.w, b.h);
  g.fillStyle(DRESS_COLORS.deskTop).fillRect(b.x + 2, b.y + 2, b.w - 4, 6);
  g.lineStyle(1, DRESS_COLORS.plankSeam).lineBetween(b.x + b.w / 3, b.y + 8, b.x + b.w / 3, b.y + b.h).lineBetween(b.x + (2 * b.w) / 3, b.y + 8, b.x + (2 * b.w) / 3, b.y + b.h);
  g.fillStyle(DRESS_COLORS.gold).fillCircle(b.x + b.w / 6, b.y + 20, 2).fillCircle(b.x + b.w / 2, b.y + 20, 2).fillCircle(b.x + (5 * b.w) / 6, b.y + 20, 2);
  g.fillStyle(DRESS_COLORS.crystal, 0.8).fillCircle(b.x + 28, b.y - 1, 4); // decanter
  g.fillStyle(DRESS_COLORS.gold).fillRect(b.x + b.w - 40, b.y - 3, 3, 8).fillRect(b.x + b.w - 26, b.y - 3, 3, 8);
}

function drawDoor(g: G): void {
  const { x, y } = MANSION.door;
  g.lineStyle(SIZES.roomLineWidth, COLORS.exit, 0.9).strokeCircle(x, y, SIZES.exitRadius);
  const w = DRESSING.doorWidth;
  const h = DRESSING.doorHeight;
  g.fillStyle(DRESS_COLORS.doorFrame).fillRoundedRect(x - w / 2 - 3, y - h / 2 - 3, w + 6, h + 6, 4);
  g.fillStyle(DRESS_COLORS.doorFill).fillRoundedRect(x - w / 2, y - h / 2, w, h, 3);
  g.lineStyle(1, DRESS_COLORS.doorFrame).strokeRect(x - w / 2 + 4, y - h / 2 + 5, w / 2 - 6, h / 2 - 8).strokeRect(x + 2, y - h / 2 + 5, w / 2 - 6, h / 2 - 8);
  g.fillStyle(DRESS_COLORS.doorKnob).fillCircle(x + w / 2 - 6, y + 2, 2);
}

/** Soft radial gradient used for every glow pool. Creates the texture once per game. */
export function ensureGlowTexture(scene: Phaser.Scene): void {
  if (scene.textures.exists(DRESSING.glowKey)) return;
  const n = DRESSING.glowTexture;
  const tex = scene.textures.createCanvas(DRESSING.glowKey, n, n);
  if (!tex) return;
  const ctx = tex.getContext();
  const grad = ctx.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.35, "rgba(255,255,255,0.45)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, n, n);
  tex.refresh();
}
