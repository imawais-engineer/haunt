import { describe, expect, it } from "vitest";
import { MANSION } from "../../src/core/balance";
import { createMotes, moteTwinkle, updateMotes } from "../../src/game/motes";
import { MOTES } from "../../src/game/presentation";

const inside = (m: ReturnType<typeof createMotes>[number]) => {
  const r = MANSION.rooms[m.room];
  return m.x >= r.x && m.x < r.x + r.width && m.y >= r.y && m.y < r.y + r.height;
};

describe("motes", () => {
  it("creates exactly the configured count, all inside their rooms", () => {
    const m = createMotes();
    expect(m.length).toBe(MOTES.count);
    expect(m.every(inside)).toBe(true);
  });

  it("stays inside bounds and keeps the count after a long run", () => {
    const m = createMotes();
    for (let i = 0; i < 5000; i++) updateMotes(m, 0.1);
    expect(m.length).toBe(MOTES.count);
    expect(m.every(inside)).toBe(true);
  });

  it("wraps a mote that crosses a room edge", () => {
    const m = createMotes();
    const mote = m[0]!;
    const r = MANSION.rooms[mote.room];
    mote.x = r.x + r.width - 0.1;
    mote.vx = 10;
    mote.vy = 0;
    updateMotes(m, 1);
    expect(inside(mote)).toBe(true);
    expect(mote.x).toBeLessThan(r.x + 20);
  });

  it("is deterministic and twinkle stays in 0..1", () => {
    expect(createMotes()).toEqual(createMotes());
    for (const mo of createMotes()) {
      const t = moteTwinkle(mo, 3.7);
      expect(t).toBeGreaterThanOrEqual(0);
      expect(t).toBeLessThanOrEqual(1);
    }
  });
});
