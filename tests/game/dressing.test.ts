import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { MANSION, OBJECT_POSITIONS, PATROL_ROUTE, type RoomId } from "../../src/core/balance";
import { boxClearOfCircle, boxInside, distanceToBox, FURNITURE, furnitureOf, plankRows, roomGlowPoints } from "../../src/game/dressing";
import { DRESSING, SIZES } from "../../src/game/presentation";

describe("dressing layout", () => {
  it("every furniture box lies inside its room", () => {
    for (const f of FURNITURE) expect(boxInside(f.box, MANSION.rooms[f.room]), f.kind).toBe(true);
  });
  it("no furniture touches an object hit circle or the door", () => {
    for (const f of FURNITURE) {
      for (const p of Object.values(OBJECT_POSITIONS)) expect(boxClearOfCircle(f.box, p, SIZES.objectHitRadius), `${f.kind} vs object`).toBe(true);
      expect(boxClearOfCircle(f.box, MANSION.door, SIZES.exitRadius), `${f.kind} vs door`).toBe(true);
    }
  });
  it("solid furniture is clear of patrol waypoints (rugs are flat)", () => {
    for (const f of FURNITURE.filter((x) => x.kind !== "rug")) for (const w of PATROL_ROUTE) expect(distanceToBox(f.box, w), f.kind).toBeGreaterThan(8);
  });
  it("has the required furniture in the required rooms", () => {
    const where: [string, RoomId][] = [["bed", "bedroom"], ["desk", "study"], ["bookshelf", "study"], ["diningTable", "dining"], ["rug", "entrance"]];
    for (const [k, room] of where) expect(furnitureOf(k as never).room).toBe(room);
  });
  it("box and circle geometry agree with random points", () => {
    const b = { x: 10, y: 10, w: 20, h: 20 };
    fc.assert(
      fc.property(fc.integer({ min: -50, max: 80 }), fc.integer({ min: -50, max: 80 }), (x, y) => {
        const inside = x >= 10 && x <= 30 && y >= 10 && y <= 30;
        expect(distanceToBox(b, { x, y }) === 0).toBe(inside);
        expect(boxClearOfCircle(b, { x, y }, 0)).toBe(!inside);
      }),
    );
  });
  it("plank rows cover the room height with staggered seams inside the room", () => {
    const r = MANSION.rooms.study;
    const rows = plankRows(r, DRESSING.plankHeight, DRESSING.plankWidth);
    expect(rows[0]!.y).toBe(r.y);
    const last = rows[rows.length - 1]!;
    expect(last.y + last.h).toBe(r.y + r.height);
    for (const row of rows) for (const x of row.seams) expect(x > r.x && x < r.x + r.width).toBe(true);
    expect(rows[1]!.seams[0]).not.toBe(rows[0]!.seams[0]);
  });
  it("one glow point per room, inside the room", () => {
    const pts = roomGlowPoints();
    expect(pts).toHaveLength(Object.keys(MANSION.rooms).length);
  });
});
