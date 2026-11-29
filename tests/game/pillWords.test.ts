import { describe, expect, it } from "vitest";
import type { Action } from "../../src/core/investigator";
import type { InvestigatorKind } from "../../src/core/balance";
import { pillWord } from "../../src/game/pillWords";

const KINDS: InvestigatorKind[] = ["skeptic", "medium", "photographer"];
const ACTIONS: Action[] = ["patrol", "walk-to-scare", "pause", "freeze", "back-away", "run-to-door", "gone"];

describe("pillWord", () => {
  it("words investigating per investigator", () => {
    for (const a of ["patrol", "walk-to-scare", "pause"] as const) {
      expect(pillWord("skeptic", a)).toBe("searching");
      expect(pillWord("medium", a)).toBe("sensing");
      expect(pillWord("photographer", a)).toBe("watching");
    }
  });
  it("words frightened states plainly", () => {
    expect(pillWord("skeptic", "freeze")).toBe("frozen");
    expect(pillWord("medium", "back-away")).toBe("retreating");
    expect(pillWord("photographer", "run-to-door")).toBe("fleeing");
  });
  it("gives one lowercase word with no internal names for every kind and action", () => {
    for (const k of KINDS) for (const a of ACTIONS.filter((x) => x !== "gone")) {
      const w = pillWord(k, a);
      expect(w).toMatch(/^[a-z]+$/);
      expect(w).not.toBe(a);
    }
  });
});
