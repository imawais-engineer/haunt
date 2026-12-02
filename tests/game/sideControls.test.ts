import { describe, expect, it } from "vitest";
import { allButtonsLayout, CANVAS_RECT, layoutProblems, rectInside, rectsOverlap, SIDE_BOUNDS } from "../../src/game/layout";
import { COMPUTER, SIDE_PANEL } from "../../src/game/presentation";
import { isPlayfieldPoint, pauseButtonClick, pauseButtonLabel, sideButtonRects, takeOverClick, visibleButtons } from "../../src/game/sideControls";
import { MANSION } from "../../src/core/balance";

describe("side controls layout", () => {
  it("all six buttons, the clock and the Fled counter fit the canvas with no overlap or clipped label", () => {
    expect(layoutProblems(allButtonsLayout(), CANVAS_RECT)).toEqual([]);
  });
  it("side buttons sit in the panel beside the mansion, never over a room", () => {
    for (const r of Object.values(sideButtonRects())) {
      expect(rectInside(r, SIDE_BOUNDS)).toBe(true);
      expect(r.x).toBeGreaterThanOrEqual(MANSION.width);
    }
  });
  it("End is well apart from Pause and Take over and from Release", () => {
    const r = sideButtonRects();
    expect(r.end.y - (r.takeOver.y + r.takeOver.h)).toBeGreaterThan(200);
    expect(rectsOverlap(r.end, r.pause)).toBe(false);
  });
  it("End has its own red palette and Take over its own amber one", () => {
    expect(SIDE_PANEL.endPalette.normal.fill).not.toBe(SIDE_PANEL.takeOverPalette.normal.fill);
    for (const p of [SIDE_PANEL.endPalette, SIDE_PANEL.takeOverPalette]) {
      expect(p.hover.fill).not.toBe(p.normal.fill);
      expect(p.down.fill).not.toBe(p.hover.fill);
    }
  });
  it("the computer badge (centred on the mansion) does not reach the side panel", () => {
    expect(COMPUTER.badgeX).toBe(MANSION.width / 2);
    expect(COMPUTER.badgeX + 200).toBeLessThan(MANSION.width);
  });
});

describe("which buttons are visible", () => {
  it("five in User mode, six in demo mode", () => {
    expect(visibleButtons(false)).toEqual(["mute", "scare", "release", "pause", "end"]);
    expect(visibleButtons(true)).toEqual(["mute", "scare", "release", "pause", "takeOver", "end"]);
  });
  it("Take over exists only in the demo; Pause and End are always there", () => {
    expect(visibleButtons(false)).not.toContain("takeOver");
    for (const demo of [true, false]) expect(visibleButtons(demo)).toEqual(expect.arrayContaining(["pause", "end"]));
  });
});

describe("button decisions", () => {
  it("Pause during a demo hands over and toggles pause; in user mode it only toggles", () => {
    expect(pauseButtonClick({ demoActive: true })).toEqual({ handOver: true, toggle: true });
    expect(pauseButtonClick({ demoActive: false })).toEqual({ handOver: false, toggle: true });
  });
  it("Take over hands over without pausing, and does nothing once the user is in control", () => {
    expect(takeOverClick({ demoActive: true })).toEqual({ handOver: true });
    expect(takeOverClick({ demoActive: false })).toEqual({ handOver: false });
    expect("toggle" in takeOverClick({ demoActive: true })).toBe(false);
  });
  it("pause label flips to Resume while paused", () => {
    expect(pauseButtonLabel(false)).toMatch(/^Pause/);
    expect(pauseButtonLabel(true)).toMatch(/^Resume/);
  });
  it("clicks on the side panel are not playfield clicks", () => {
    expect(isPlayfieldPoint({ x: 100, y: 100 })).toBe(true);
    expect(isPlayfieldPoint({ x: MANSION.width + 10, y: 100 })).toBe(false);
  });
});
