import { describe, expect, it } from "vitest";
import { audioGain, canPause, initialPause, resumePause, togglePause } from "../../src/game/pause";
import { shouldHandOver } from "../../src/game/computer";
import { masterGain } from "../../src/game/effects";

describe("pause state machine", () => {
  it("toggles on and off", () => {
    const p = togglePause(initialPause, { ended: false });
    expect(p.paused).toBe(true);
    expect(togglePause(p, { ended: false }).paused).toBe(false);
  });
  it("cannot pause after the night ended, but can still resume", () => {
    expect(canPause({ ended: true })).toBe(false);
    expect(togglePause(initialPause, { ended: true })).toBe(initialPause);
    expect(togglePause({ paused: true }, { ended: true }).paused).toBe(false);
  });
  it("resume is idempotent", () => {
    expect(resumePause({ paused: true }).paused).toBe(false);
    expect(resumePause(initialPause)).toBe(initialPause);
  });
});

describe("audio while paused", () => {
  it("is silent while paused, muted or not, and restores on resume", () => {
    expect(audioGain(false, true)).toBe(0);
    expect(audioGain(true, true)).toBe(0);
    expect(audioGain(false, false)).toBe(masterGain(false));
    expect(audioGain(true, false)).toBe(masterGain(true));
  });
});

describe("Computer Demo and pause", () => {
  const started = 1000;
  it("P or Esc after the demo started both hands over and pauses", () => {
    const press = { time: 1500 };
    expect(shouldHandOver(press, started)).toBe(true);
    expect(togglePause(initialPause, { ended: false }).paused).toBe(true);
  });
  it("the press that started the demo neither hands over nor counts", () => {
    expect(shouldHandOver({ time: 900 }, started)).toBe(false);
    expect(shouldHandOver({ time: 1000 }, started)).toBe(false);
  });
  it("key auto-repeat does not hand over", () => {
    expect(shouldHandOver({ time: 1500, repeat: true }, started)).toBe(false);
  });
});
