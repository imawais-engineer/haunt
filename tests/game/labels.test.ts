import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { clampRect, pillRect, rectsOverlap, resolveLabels, type Rect } from "../../src/game/labels";

const BOUNDS: Rect = { x: 0, y: 0, w: 960, h: 640 };

describe("label helpers", () => {
  it("rectsOverlap ignores touching edges and respects gap", () => {
    expect(rectsOverlap({ x: 0, y: 0, w: 10, h: 10 }, { x: 10, y: 0, w: 10, h: 10 })).toBe(false);
    expect(rectsOverlap({ x: 0, y: 0, w: 10, h: 10 }, { x: 9, y: 0, w: 10, h: 10 })).toBe(true);
    expect(rectsOverlap({ x: 0, y: 0, w: 10, h: 10 }, { x: 11, y: 0, w: 10, h: 10 }, 2)).toBe(true);
  });
  it("pillRect is centred with its bottom at the given y", () => {
    const r = pillRect(100, 50, 40, 10, 5, 2);
    expect(r).toEqual({ x: 75, y: 36, w: 50, h: 14 });
  });
  it("clampRect keeps a rect inside bounds", () => {
    expect(clampRect({ x: -20, y: 700, w: 50, h: 20 }, BOUNDS)).toEqual({ x: 0, y: 620, w: 50, h: 20 });
  });
  it("separates two identical investigator labels", () => {
    const r: Rect = { x: 400, y: 300, w: 120, h: 18 };
    const out = resolveLabels([r, r], [], [], [], BOUNDS);
    expect(rectsOverlap(out.investigators[0]!, out.investigators[1]!)).toBe(false);
  });
  it("hides object labels that collide with an investigator label or body, or are possessed", () => {
    const inv: Rect = { x: 100, y: 100, w: 100, h: 18 };
    const objs: Rect[] = [
      { x: 120, y: 105, w: 60, h: 14 },
      { x: 500, y: 500, w: 60, h: 14 },
      { x: 600, y: 100, w: 60, h: 14 },
      { x: 700, y: 500, w: 60, h: 14 },
    ];
    const body: Rect = { x: 595, y: 95, w: 14, h: 20 };
    const out = resolveLabels([inv], objs, [body], [false, false, false, true], BOUNDS);
    expect(out.hiddenObjects).toEqual([true, false, true, true]);
  });
  it("property: resolved investigator labels never overlap pairwise and stay in bounds", () => {
    const rect = fc.record({ x: fc.integer({ min: -50, max: 1000 }), y: fc.integer({ min: -50, max: 700 }), w: fc.integer({ min: 60, max: 180 }), h: fc.integer({ min: 14, max: 30 }) });
    fc.assert(
      fc.property(fc.array(rect, { minLength: 1, maxLength: 3 }), (rects) => {
        const out = resolveLabels(rects, [], [], [], BOUNDS).investigators;
        for (let i = 0; i < out.length; i++) {
          expect(out[i]!.x).toBeGreaterThanOrEqual(0);
          expect(out[i]!.y).toBeGreaterThanOrEqual(0);
          expect(out[i]!.x + out[i]!.w).toBeLessThanOrEqual(960);
          expect(out[i]!.y + out[i]!.h).toBeLessThanOrEqual(640);
          for (let j = i + 1; j < out.length; j++) expect(rectsOverlap(out[i]!, out[j]!)).toBe(false);
        }
      }),
    );
  });
});
