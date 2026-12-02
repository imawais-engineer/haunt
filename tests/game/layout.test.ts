import { describe, expect, it } from "vitest";
import {
  buttonState,
  CANVAS_RECT,
  endLayout,
  estimateTextWidth,
  HUD_BOUNDS,
  hudLayouts,
  labelFits,
  layoutProblems,
  pauseLayout,
  rectInside,
  rectsOverlap,
  titleLayout,
} from "../../src/game/layout";
import { TITLE_BUTTONS } from "../../src/game/presentation";
import { titleButtonRects } from "../../src/game/title";
import { CANVAS } from "../../src/game/presentation";

describe("layout helpers", () => {
  it("detects overlap and containment", () => {
    expect(rectsOverlap({ x: 0, y: 0, w: 10, h: 10 }, { x: 9, y: 9, w: 5, h: 5 })).toBe(true);
    expect(rectsOverlap({ x: 0, y: 0, w: 10, h: 10 }, { x: 10, y: 0, w: 5, h: 5 })).toBe(false);
    expect(rectInside({ x: 1, y: 1, w: 5, h: 5 }, { x: 0, y: 0, w: 6, h: 6 })).toBe(true);
    expect(rectInside({ x: 1, y: 1, w: 6, h: 5 }, { x: 0, y: 0, w: 6, h: 6 })).toBe(false);
  });
  it("label fit uses the estimated width plus padding", () => {
    expect(estimateTextWidth("abcd", 10)).toBeGreaterThan(0);
    expect(labelFits({ x: 0, y: 0, w: 200, h: 30 }, "Hi", 12)).toBe(true);
    expect(labelFits({ x: 0, y: 0, w: 20, h: 30 }, "A very long label", 12)).toBe(false);
  });
  it("reports problems for bad layouts", () => {
    const bad = [
      { name: "a", rect: { x: 0, y: 0, w: 50, h: 20 }, label: "Too long a label", fontPx: 12 },
      { name: "b", rect: { x: 40, y: 0, w: 50, h: 20 } },
      { name: "c", rect: { x: CANVAS.width - 10, y: 0, w: 50, h: 20 } },
    ];
    const p = layoutProblems(bad, CANVAS_RECT);
    expect(p).toContain("a label does not fit");
    expect(p).toContain("a overlaps b");
    expect(p).toContain("c is outside the canvas");
  });
});

describe("screen layouts have no problems", () => {
  it("HUD buttons, clock and Fled counter, for both Mute and Unmute labels", () => {
    for (const items of hudLayouts()) expect(layoutProblems(items, HUD_BOUNDS)).toEqual([]);
  });
  it("title", () => {
    expect(layoutProblems(titleLayout(), CANVAS_RECT)).toEqual([]);
  });
  it("title buttons are small and on the canvas", () => {
    const r = titleButtonRects(CANVAS.width / 2);
    for (const b of [r.play, r.demo]) {
      expect(b.w).toBeLessThanOrEqual(160);
      expect(b.h).toBeLessThanOrEqual(36);
      expect(rectInside(b, CANVAS_RECT)).toBe(true);
    }
    expect(TITLE_BUTTONS.width).toBeLessThanOrEqual(160);
  });
  it("pause overlay", () => {
    expect(layoutProblems(pauseLayout(), CANVAS_RECT)).toEqual([]);
  });
  it("end screen", () => {
    expect(layoutProblems(endLayout(), CANVAS_RECT)).toEqual([]);
  });
});

describe("button paint state", () => {
  it("normal, hover, down; leaving or releasing resets", () => {
    expect(buttonState(false, false)).toBe("normal");
    expect(buttonState(true, false)).toBe("hover");
    expect(buttonState(true, true)).toBe("down");
    expect(buttonState(false, true)).toBe("normal");
  });
});
