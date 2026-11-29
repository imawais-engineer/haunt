// Pure, Phaser-free layout for the static room dressing: furniture rectangles, plank rows and
// clearance tests. Room rects, object positions and the door come from core (read only).

import { MANSION, OBJECT_POSITIONS, PATROL_ROUTE, type RoomId } from "../core/balance";

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type FurnitureKind = "bed" | "desk" | "bookshelf" | "diningTable" | "sideboard" | "rug";

export interface Furniture {
  readonly kind: FurnitureKind;
  readonly room: RoomId;
  /** Full footprint, including chairs and fringe. */
  readonly box: Box;
}

/** Furniture footprints in world coordinates. Kept clear of objects, the door and patrol waypoints. */
export const FURNITURE: readonly Furniture[] = [
  { kind: "bed", room: "bedroom", box: { x: 262, y: 28, w: 150, h: 108 } },
  { kind: "desk", room: "study", box: { x: 18, y: 188, w: 118, h: 66 } },
  { kind: "bookshelf", room: "study", box: { x: 262, y: 166, w: 122, h: 34 } },
  { kind: "rug", room: "entrance", box: { x: 450, y: 292, w: 310, h: 58 } },
  { kind: "diningTable", room: "dining", box: { x: 40, y: 414, w: 176, h: 112 } },
  { kind: "sideboard", room: "dining", box: { x: 380, y: 368, w: 160, h: 32 } },
];

export function furnitureOf(kind: FurnitureKind): Furniture {
  const f = FURNITURE.find((x) => x.kind === kind);
  if (!f) throw new Error(`no furniture ${kind}`);
  return f;
}

export function boxInside(b: Box, outer: { x: number; y: number; width: number; height: number }): boolean {
  return b.x >= outer.x && b.y >= outer.y && b.x + b.w <= outer.x + outer.width && b.y + b.h <= outer.y + outer.height;
}

/** Distance from point p to the nearest point of box b (0 when inside). */
export function distanceToBox(b: Box, p: { x: number; y: number }): number {
  const dx = Math.max(b.x - p.x, 0, p.x - (b.x + b.w));
  const dy = Math.max(b.y - p.y, 0, p.y - (b.y + b.h));
  return Math.hypot(dx, dy);
}

/** True when the box does not touch the circle. */
export function boxClearOfCircle(b: Box, c: { x: number; y: number }, radius: number): boolean {
  return distanceToBox(b, c) > radius;
}

export interface PlankRow {
  y: number;
  h: number;
  /** x positions of the vertical seams in this row, staggered per row. */
  seams: number[];
  /** Alternates 0/1 for plank tone. */
  tone: 0 | 1;
}

/** Horizontal plank rows with staggered end seams, covering the rect. */
export function plankRows(r: { x: number; y: number; width: number; height: number }, plankH: number, plankW: number): PlankRow[] {
  const rows: PlankRow[] = [];
  const n = Math.ceil(r.height / plankH);
  for (let i = 0; i < n; i++) {
    const y = r.y + i * plankH;
    const h = Math.min(plankH, r.y + r.height - y);
    const offset = (i * plankW * 0.37) % plankW;
    const seams: number[] = [];
    for (let x = r.x + offset; x < r.x + r.width; x += plankW) if (x > r.x) seams.push(x);
    rows.push({ y, h, seams, tone: (i % 2) as 0 | 1 });
  }
  return rows;
}

/** Candle/sconce light pools per room, on the wall side so they do not sit on furniture. */
export function roomGlowPoints(): { x: number; y: number }[] {
  return (Object.keys(MANSION.rooms) as RoomId[]).map((id) => {
    const r = MANSION.rooms[id];
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  });
}

/** All points furniture must stay clear of besides object hit circles: the door and patrol waypoints. */
export function keepClearPoints(): { x: number; y: number }[] {
  return [MANSION.door, ...PATROL_ROUTE, ...Object.values(OBJECT_POSITIONS)];
}
