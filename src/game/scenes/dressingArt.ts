import Phaser from "phaser";
import { MANSION, OBJECT_POSITIONS, SCARE_OBJECTS, type RoomId } from "../../core/balance";
import { FURNITURE, furnitureOf, plankRows, type Box } from "../dressing";
import { computeDoorways, porchRect, type Doorway } from "../doorways";
import { COLORS, DOORWAY, DOORWAY_COLORS, DRESSING, DRESS_COLORS, SIZES, WALLPAPER } from "../presentation";

const ROOM_IDS = Object.keys(MANSION.rooms) as RoomId[];
type G = Phaser.GameObjects.Graphics;

/** Draws all static room dressing once. Call on a dedicated Graphics, never per frame. */
export function drawStaticDressing(g: G): void {
  drawWallpaper(g);
  drawPorch(g);

  for (const id of ROOM_IDS) {
    const r = MANSION.rooms[id];
    if (id === "entrance") drawTiles(g, r);
    else drawPlanks(g, r, id === "dining");
    drawWalls(g, r);
  }
  drawShadows(g);
  drawBed(g, furnitureOf("bed").box);
  drawDesk(g, furnitureOf("desk").box);
  drawBookshelf(g, furnitureOf("bookshelf").box);
  drawRug(g, furnitureOf("rug").box);
  drawDiningTable(g, furnitureOf("diningTable").box);
  drawSideboard(g, furnitureOf("sideboard").box);
  for (const d of computeDoorways()) drawDoorway(g, d);
  const hall = MANSION.rooms.entrance;
  drawDoorway(g, { a: "entrance", b: "entrance", axis: "h", x: MANSION.door.x, y: hall.y + hall.height, length: DOORWAY.porchWidth });
  drawDoor(g);
  // Ambient darkness baked into the static layer so the glow pools read, at no per-frame cost.
  g.fillStyle(0x000000, DRESSING.ambientAlpha).fillRect(0, 0, MANSION.width, MANSION.height);
}

/** Layered soft ellipses under each piece of furniture and each scare object. Once, no per-frame cost. */
function drawShadows(g: G): void {
  const n = DRESSING.shadowLayers;
  const layer = (cx: number, cy: number, w: number, h: number) => {
    for (let i = 0; i < n; i++) {
      const k = 1 - i / (n + 1);
      g.fillStyle(0x000000, DRESSING.shadowAlpha).fillEllipse(cx, cy, w * k, h * k);
    }
  };
  for (const f of FURNITURE) {
    if (f.kind === "rug") continue;
    const b = f.box;
    layer(b.x + b.w / 2 + 3, b.y + b.h + 2, b.w * 1.15, 18);
  }
  for (const o of SCARE_OBJECTS) {
    const p = OBJECT_POSITIONS[o.id];
    layer(p.x, p.y + DRESSING.shadowObjectDrop, DRESSING.shadowObjectWidth, DRESSING.shadowObjectHeight);
  }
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

/** Dark striped wallpaper with faint gold dots, the same pattern as the page frame, under a shade so the mansion sits in darkness. */
function drawWallpaper(g: G): void {
  const W = WALLPAPER;
  for (let i = 0; i * W.stripe < MANSION.width; i++) g.fillStyle(i % 2 === 0 ? W.stripeA : W.stripeB).fillRect(i * W.stripe, 0, W.stripe, MANSION.height);
  g.fillStyle(W.dotColor, W.dotAlpha);
  for (let y = W.cellH / 2; y < MANSION.height + W.cellH; y += W.cellH) {
    for (let x = W.cellW / 2; x < MANSION.width + W.cellW; x += W.cellW) g.fillCircle(x, y, W.dotRadius).fillCircle(x + W.cellW / 2, y + W.cellH / 2, W.dotRadius);
  }
  g.fillStyle(0x000000, W.shadeAlpha).fillRect(0, 0, MANSION.width, MANSION.height);
}

/** Corridor from the Entrance Hall down to the front door: planks, side walls and an open gap where it meets the hall. */
function drawPorch(g: G): void {
  const p = porchRect();
  g.fillStyle(DOORWAY_COLORS.porchFloor).fillRect(p.x, p.y, p.width, p.height);
  for (let y = p.y + 14; y < p.y + p.height; y += 14) g.lineStyle(1, DOORWAY_COLORS.porchPlank, 0.9).lineBetween(p.x, y, p.x + p.width, y);
  g.fillStyle(DRESS_COLORS.trim).fillRect(p.x - 4, p.y, 4, p.height).fillRect(p.x + p.width, p.y, 4, p.height);
  g.lineStyle(SIZES.roomLineWidth, COLORS.roomLine).lineBetween(p.x - 4, p.y, p.x - 4, p.y + p.height).lineBetween(p.x + p.width + 4, p.y, p.x + p.width + 4, p.y + p.height);
}

/** An open gap in the shared wall with a door-frame post on each side and a threshold strip. */
function drawDoorway(g: G, d: Doorway): void {
  const half = d.length / 2;
  const j = DOORWAY.jamb;
  if (d.axis === "h") {
    g.fillStyle(DOORWAY_COLORS.floor).fillRect(d.x - half, d.y - 5, d.length, DRESSING.wallBandHeight + 8);
    g.fillStyle(DOORWAY_COLORS.threshold, 0.8).fillRect(d.x - half, d.y - 1, d.length, 2);
    for (const sx of [d.x - half - j, d.x + half]) {
      g.fillStyle(DOORWAY_COLORS.jamb).fillRect(sx, d.y - 6, j, 12);
      g.fillStyle(DOORWAY_COLORS.jambLight, 0.8).fillRect(sx, d.y - 6, j, 2);
    }
  } else {
    g.fillStyle(DOORWAY_COLORS.floor).fillRect(d.x - 5, d.y - half, 10, d.length);
    g.fillStyle(DOORWAY_COLORS.threshold, 0.8).fillRect(d.x - 1, d.y - half, 2, d.length);
    for (const sy of [d.y - half - j, d.y + half]) {
      g.fillStyle(DOORWAY_COLORS.jamb).fillRect(d.x - 6, sy, 12, j);
      g.fillStyle(DOORWAY_COLORS.jambLight, 0.8).fillRect(d.x - 6, sy, 12, 2);
    }
  }
}

/** Front door at the end of the porch: a door leaf across the corridor with a frame and knob. */
function drawDoor(g: G): void {
  const { x, y } = MANSION.door;
  g.lineStyle(SIZES.roomLineWidth, COLORS.exit, 0.6).strokeCircle(x, y, SIZES.exitRadius);
  const w = DOORWAY.doorLeafWidth;
  const h = DOORWAY.doorLeafHeight;
  g.fillStyle(DRESS_COLORS.doorFrame).fillRoundedRect(x - w / 2 - 5, y - h / 2 - 3, w + 10, h + 6, 3);
  g.fillStyle(DRESS_COLORS.doorFill).fillRect(x - w / 2, y - h / 2, w, h);
  g.lineStyle(1, DRESS_COLORS.doorFrame).lineBetween(x, y - h / 2, x, y + h / 2);
  g.fillStyle(DRESS_COLORS.doorKnob).fillCircle(x + w / 4, y, 2).fillCircle(x - w / 4, y, 2);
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
  // Second, tighter core layer so each light has a hot centre inside its wide pool.
  const core = ctx.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, (n / 2) * DRESSING.glowCoreRadius * 2);
  core.addColorStop(0, `rgba(255,255,255,${DRESSING.glowCoreAlpha})`);
  core.addColorStop(1, "rgba(255,255,255,0)");
  ctx.globalCompositeOperation = "lighter";
  ctx.fillStyle = core;
  ctx.fillRect(0, 0, n, n);
  ctx.globalCompositeOperation = "source-over";
  tex.refresh();
}
