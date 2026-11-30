import { describe, expect, it } from "vitest";
import { MANSION, type RoomId } from "../../src/core/balance";
import { computeDoorways, doorwayZone, porchRect, sharedEdge, zoneIsClear } from "../../src/game/doorways";
import { DOORWAY } from "../../src/game/presentation";

const R = MANSION.rooms;

describe("doorways", () => {
  it("finds shared walls only between rooms that really touch", () => {
    expect(sharedEdge(R.bedroom, R.entrance)).toEqual({ axis: "h", at: 160, from: 400, to: 720 });
    expect(sharedEdge(R.study, R.entrance)).toEqual({ axis: "v", at: 400, from: 160, to: 360 });
    expect(sharedEdge(R.bedroom, R.dining)).toBeNull();
    expect(sharedEdge({ x: 0, y: 0, width: 10, height: 10 }, { x: 10, y: 10, width: 10, height: 10 })).toBeNull();
  });

  it("connects every pair of adjoining rooms and nothing else", () => {
    const pairs = computeDoorways().map((d) => [d.a, d.b].sort().join("-"));
    expect(pairs.sort()).toEqual(["bedroom-entrance", "bedroom-study", "dining-entrance", "dining-study", "entrance-study"]);
  });

  it("each gap lies on the shared wall of its two rooms", () => {
    for (const d of computeDoorways()) {
      const e = sharedEdge(R[d.a as RoomId], R[d.b as RoomId])!;
      expect(e.axis).toBe(d.axis);
      const along = d.axis === "h" ? d.x : d.y;
      expect(d.axis === "h" ? d.y : d.x).toBe(e.at);
      expect(along - d.length / 2).toBeGreaterThanOrEqual(e.from);
      expect(along + d.length / 2).toBeLessThanOrEqual(e.to);
    }
  });

  it("keeps every gap clear of furniture, objects and patrol waypoints", () => {
    for (const d of computeDoorways()) expect(zoneIsClear(doorwayZone(d)), `${d.a}-${d.b}`).toBe(true);
  });

  it("zoneIsClear rejects a zone on top of furniture", () => {
    expect(zoneIsClear({ x: 262, y: 28, w: 20, h: 20 })).toBe(false);
  });

  it("the porch attaches to the Entrance Hall bottom wall and reaches the door without touching other rooms", () => {
    const p = porchRect();
    const hall = R.entrance;
    expect(p.y).toBe(hall.y + hall.height);
    expect(p.x).toBeGreaterThanOrEqual(hall.x);
    expect(p.x + p.width).toBeLessThanOrEqual(hall.x + hall.width);
    expect(p.x + p.width / 2).toBe(MANSION.door.x);
    expect(p.y + p.height).toBeGreaterThan(MANSION.door.y);
    expect(p.y + p.height).toBeLessThanOrEqual(MANSION.height);
    expect(p.width).toBe(DOORWAY.porchWidth);
    expect(R.dining.x + R.dining.width).toBeLessThan(p.x);
  });
});
