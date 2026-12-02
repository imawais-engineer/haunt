import { describe, expect, it } from "vitest";
import { blend, contrastRatio, parseHex } from "../../src/game/contrast";
import { COLORS, END, POLISH_COLORS } from "../../src/game/presentation";

describe("contrastRatio", () => {
  it("matches known WCAG values", () => {
    expect(contrastRatio(0x000000, 0xffffff)).toBeCloseTo(21, 5);
    expect(contrastRatio(0x777777, 0xffffff)).toBeCloseTo(4.48, 1);
    expect(contrastRatio(0xffffff, 0xffffff)).toBeCloseTo(1, 5);
  });
  it("is symmetric", () => {
    expect(contrastRatio(0x123456, 0xfedcba)).toBeCloseTo(contrastRatio(0xfedcba, 0x123456), 10);
  });
});

describe("end-screen prompt", () => {
  const backgrounds = [POLISH_COLORS.endWinTop, POLISH_COLORS.endWinBottom, POLISH_COLORS.endLoseTop, POLISH_COLORS.endLoseBottom];
  it("old grey prompt text failed on the orange win gradient", () => {
    expect(contrastRatio(parseHex(COLORS.roomLabel), POLISH_COLORS.endWinBottom)).toBeLessThan(4.5);
  });
  it("prompt text on its pill is at least 4.5 over every gradient colour", () => {
    for (const bg of backgrounds) {
      const seen = blend(END.pillFill, END.pillFillAlpha, bg);
      expect(contrastRatio(parseHex(END.pillText), seen)).toBeGreaterThanOrEqual(4.5);
    }
  });
  it("headline colours are legible over the part of the gradient they sit on", () => {
    expect(contrastRatio(parseHex(COLORS.lose), POLISH_COLORS.endLoseBottom)).toBeGreaterThanOrEqual(4.5);
  });
});
