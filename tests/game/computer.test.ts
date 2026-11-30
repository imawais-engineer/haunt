import { describe, expect, it } from "vitest";
import { GHOST, OBJECT_POSITIONS, SCARE_OBJECTS } from "../../src/core/balance";
import { BOT } from "../../src/game/computerConstants";
import { decide, initialMemory, shouldHandOver, type ComputerView, type VisibleInvestigator } from "../../src/game/computer";
import { resolveClick } from "../../src/game/clicks";
import { createGhost, headFor } from "../../src/core/possession";
import { runComputerNight } from "../../scripts/simulate-computer-run";

const inv = (x: number, y: number, sanity = 100, state: VisibleInvestigator["state"] = "investigate"): VisibleInvestigator => ({ pos: { x, y }, sanity, state });
const view = (over: Omit<Partial<ComputerView>, "ghost"> & { ghost?: Partial<ComputerView["ghost"]> } = {}): ComputerView => ({
  now: 1,
  investigators: [inv(OBJECT_POSITIONS.piano.x, OBJECT_POSITIONS.piano.y, 50), inv(600, 300, 90), inv(280, 480, 80)],
  ...over,
  ghost: { ectoplasm: 100, possessed: null, heading: null, ...over.ghost },
});

describe("decide", () => {
  it("clicks the object nearest the weakest visible investigator", () => {
    const r = decide(view(), initialMemory);
    expect(r.commands).toEqual([{ type: "click", point: OBJECT_POSITIONS.piano }]);
  });

  it("ignores gone and fleeing investigators when choosing a target", () => {
    const v = view({ investigators: [inv(200, 260, 5, "gone"), inv(200, 260, 1, "fleeing"), inv(280, 480, 60)] });
    expect(decide(v, initialMemory).commands).toEqual([{ type: "click", point: OBJECT_POSITIONS.painting }]);
  });

  it("does not leave for a new object it cannot afford (possess cost plus scare cost)", () => {
    const need = SCARE_OBJECTS.find((o) => o.id === "piano")!.cost + GHOST.possessCost;
    expect(decide(view({ ghost: { ectoplasm: need - 1 } }), initialMemory).commands).toEqual([]);
    expect(decide(view({ ghost: { ectoplasm: need } }), initialMemory).commands).toHaveLength(1);
  });

  it("does not re-click an object it is already flying to", () => {
    expect(decide(view({ ghost: { heading: "piano" } }), initialMemory).commands).toEqual([]);
  });

  it("scares when possessing, affordable and off cooldown, then waits out the cooldown", () => {
    const v = view({ investigators: [inv(OBJECT_POSITIONS.mirror.x, OBJECT_POSITIONS.mirror.y, 40)], ghost: { possessed: "mirror", ectoplasm: 50 } });
    const first = decide(v, initialMemory);
    expect(first.commands).toEqual([{ type: "scare" }]);
    const cd = SCARE_OBJECTS.find((o) => o.id === "mirror")!.cooldownSeconds;
    const early = decide({ ...v, now: v.now + BOT.decisionSeconds }, first.memory);
    expect(cd).toBeGreaterThan(BOT.decisionSeconds);
    expect(early.commands).toEqual([]);
    expect(decide({ ...v, now: v.now + cd + 0.01 }, first.memory).commands).toEqual([{ type: "scare" }]);
  });

  it("releases an object whose scare it can no longer afford", () => {
    const v = view({ investigators: [inv(OBJECT_POSITIONS.chandelier.x, OBJECT_POSITIONS.chandelier.y, 40)], ghost: { possessed: "chandelier", ectoplasm: 19 } });
    expect(decide(v, initialMemory).commands).toEqual([{ type: "release" }]);
  });

  it("decides only once per cadence interval", () => {
    const a = decide(view(), initialMemory);
    expect(decide(view({ now: 1 + BOT.decisionSeconds / 2 }), a.memory).commands).toEqual([]);
    expect(decide(view({ now: 1 + BOT.decisionSeconds }), a.memory).commands).toHaveLength(1);
  });

  it("only emits human commands: object clicks at object positions, scare, release", () => {
    for (const c of decide(view(), initialMemory).commands) {
      expect(["click", "scare", "release"]).toContain(c.type);
      if (c.type === "click") expect(SCARE_OBJECTS.map((o) => OBJECT_POSITIONS[o.id])).toContainEqual(c.point);
    }
  });
});

describe("a bot click goes through the human click resolver", () => {
  it("starts a flight to the object, and a click on the possessed object means scare", () => {
    const r = resolveClick(createGhost(100), OBJECT_POSITIONS.piano);
    expect(r.ghost.heading).toBe("piano");
    const held = { ...headFor(createGhost(100), "piano"), possessed: "piano" as const };
    expect(resolveClick(held, OBJECT_POSITIONS.piano).scare).toBe(true);
  });
});

describe("hand-over", () => {
  it("ignores the press that started the demo and key auto-repeat", () => {
    expect(shouldHandOver({ time: 100 }, 100)).toBe(false);
    expect(shouldHandOver({ time: 90 }, 100)).toBe(false);
    expect(shouldHandOver({ time: 500, repeat: true }, 100)).toBe(false);
  });
  it("hands over on any later press", () => {
    expect(shouldHandOver({ time: 101 }, 100)).toBe(true);
    expect(shouldHandOver({ time: 500, repeat: false }, 100)).toBe(true);
  });
});

describe("full night against the core loop", () => {
  it("wins several seeded nights with time to spare and never issues a refused scare", () => {
    for (const seed of [1, 2, 3]) {
      const r = runComputerNight(seed);
      expect(r.outcome).toBe("win");
      expect(r.timeLeft).toBeGreaterThan(30);
      expect(r.blockedScares).toBe(0);
    }
  });
});
