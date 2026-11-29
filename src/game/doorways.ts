// Pure, Phaser-free layout of doorways between adjoining rooms and the front-door porch.
// Room rects, objects, patrol waypoints and the door come from core (read only).

import { MANSION, OBJECT_POSITIONS, PATROL_ROUTE, type RoomId } from "../core/balance";
import { distanceToBox, FURNITURE, type Box } from "./dressing";
import { DOORWAY, SIZES } from "./presentation";

export interface Doorway {
  readonly a: RoomId;
  readonly b: RoomId;
  /** "h": the shared wall is horizontal (rooms stacked); "v": vertical (rooms side by side). */
  readonly axis: "h" | "v";
  /** Centre of the gap, on the shared wall. */
  readonly x: number;
  readonly y: number;
  /** Gap length along the wall. */
  readonly length: number;
}

interface Shared {
  axis: "h" | "v";
  /** Wall coordinate (y for "h", x for "v"). */
  at: number;
  from: number;
  to: number;
}

/** The wall segment two rects share, or null when they only touch at a corner or not at all. */
export function sharedEdge(a: { x: number; y: number; width: number; height: number }, b: { x: number; y: number; width: number; height: number }): Shared | null {
  const overlap = (a0: number, a1: number, b0: number, b1: number): [number, number] | null => {
    const lo = Math.max(a0, b0);
    const hi = Math.min(a1, b1);
    return hi > lo ? [lo, hi] : null;
  };
  if (a.y + a.height === b.y || b.y + b.height === a.y) {
    const o = overlap(a.x, a.x + a.width, b.x, b.x + b.width);
    if (o) return { axis: "h", at: a.y + a.height === b.y ? b.y : a.y, from: o[0], to: o[1] };
  }
  if (a.x + a.width === b.x || b.x + b.width === a.x) {
    const o = overlap(a.y, a.y + a.height, b.y, b.y + b.height);
    if (o) return { axis: "v", at: a.x + a.width === b.x ? b.x : a.x, from: o[0], to: o[1] };
  }
  return null;
}

/** Zone around a doorway that must be free of furniture, objects and patrol waypoints. */
export function doorwayZone(d: Pick<Doorway, "axis" | "x" | "y" | "length">): Box {
  const half = d.length / 2;
  const depth = DOORWAY.clearDepth;
  return d.axis === "h" ? { x: d.x - half, y: d.y - depth, w: d.length, h: depth * 2 } : { x: d.x - depth, y: d.y - half, w: depth * 2, h: d.length };
}

/** True when nothing placed in the world intrudes on the doorway zone. */
export function zoneIsClear(z: Box): boolean {
  if (FURNITURE.some((f) => !(z.x + z.w <= f.box.x || f.box.x + f.box.w <= z.x || z.y + z.h <= f.box.y || f.box.y + f.box.h <= z.y))) return false;
  if (Object.values(OBJECT_POSITIONS).some((p) => distanceToBox(z, p) <= SIZES.objectHitRadius)) return false;
  return PATROL_ROUTE.every((p) => distanceToBox(z, p) > DOORWAY.pointMargin);
}

/**
 * One doorway per pair of rooms that share a wall, placed as near the middle of the shared wall
 * as the clearance rule allows. A pair with no clear spot gets no doorway.
 */
export function computeDoorways(): Doorway[] {
  const ids = Object.keys(MANSION.rooms) as RoomId[];
  const out: Doorway[] = [];
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      const a = ids[i]!;
      const b = ids[j]!;
      const e = sharedEdge(MANSION.rooms[a], MANSION.rooms[b]);
      if (!e) continue;
      const lo = e.from + DOORWAY.inset + DOORWAY.width / 2;
      const hi = e.to - DOORWAY.inset - DOORWAY.width / 2;
      if (hi < lo) continue;
      const mid = (e.from + e.to) / 2;
      let best: Doorway | null = null;
      for (let c = lo; c <= hi; c += DOORWAY.step) {
        const d: Doorway = { a, b, axis: e.axis, x: e.axis === "h" ? c : e.at, y: e.axis === "h" ? e.at : c, length: DOORWAY.width };
        if (!zoneIsClear(doorwayZone(d))) continue;
        if (!best || Math.abs(c - mid) < Math.abs((best.axis === "h" ? best.x : best.y) - mid)) best = d;
      }
      if (best) out.push(best);
    }
  }
  return out;
}

/** Corridor from the Entrance Hall's bottom wall down to just past the front door, centred on the door. */
export function porchRect(): { x: number; y: number; width: number; height: number } {
  const hall = MANSION.rooms.entrance;
  const bottom = hall.y + hall.height;
  return { x: MANSION.door.x - DOORWAY.porchWidth / 2, y: bottom, width: DOORWAY.porchWidth, height: MANSION.door.y + DOORWAY.porchOverrun - bottom };
}
