import { describe, expect, it } from "vitest";
import { WISPS } from "../../src/game/presentation";
import { activeCount, budgetLimit, createWispPool, smoothFrameMs, spawnBurst, updateWisps, wispFade } from "../../src/game/wisps";

describe("wisps", () => {
  it("never exceeds the pool size, however many bursts fire", () => {
    const p = createWispPool();
    for (let i = 0; i < 10; i++) spawnBurst(p, 100, 100);
    expect(activeCount(p)).toBeLessThanOrEqual(WISPS.pool);
    expect(p.wisps.length).toBe(WISPS.pool);
  });

  it("respects a lowered limit", () => {
    const p = createWispPool();
    p.limit = 5;
    expect(spawnBurst(p, 0, 0, 20)).toBe(5);
    expect(activeCount(p)).toBe(5);
  });

  it("recycles expired wisps so the pool can be reused", () => {
    const p = createWispPool();
    spawnBurst(p, 50, 50);
    expect(activeCount(p)).toBe(WISPS.burst);
    for (let i = 0; i < 100; i++) updateWisps(p, 0.05);
    expect(activeCount(p)).toBe(0);
    expect(spawnBurst(p, 50, 50)).toBe(WISPS.burst);
  });

  it("rises and fades over its life", () => {
    const p = createWispPool();
    spawnBurst(p, 50, 200, 1);
    const w = p.wisps.find((x) => x.active)!;
    const y0 = w.y;
    expect(wispFade(w)).toBe(1);
    updateWisps(p, 0.2);
    expect(w.y).toBeLessThan(y0);
    expect(wispFade(w)).toBeLessThan(1);
  });

  it("is deterministic", () => {
    const run = () => {
      const p = createWispPool();
      spawnBurst(p, 10, 20);
      for (let i = 0; i < 10; i++) updateWisps(p, 0.05);
      return p.wisps.map((w) => [w.active, w.x, w.y, w.age]);
    };
    expect(run()).toEqual(run());
  });

  it("shrinks a live pool when the limit drops", () => {
    const p = createWispPool();
    spawnBurst(p, 0, 0, 24);
    p.limit = 12;
    updateWisps(p, 0.01);
    expect(activeCount(p)).toBeLessThanOrEqual(12);
  });

  it("halves the limit only when frames are slow", () => {
    expect(budgetLimit(16)).toBe(WISPS.pool);
    expect(budgetLimit(WISPS.budgetMs + 1)).toBe(WISPS.pool / 2);
  });

  it("smooths frame time toward the sample", () => {
    const v = smoothFrameMs(16, 100);
    expect(v).toBeGreaterThan(16);
    expect(v).toBeLessThan(100);
  });
});
