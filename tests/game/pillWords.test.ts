import { describe, expect, it } from "vitest";
import type { Action } from "../../src/core/investigator";
import type { InvestigatorKind } from "../../src/core/balance";
import { pillWord, stateWord } from "../../src/game/pillWords";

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

describe("stateWord", () => {
  it("words the calm state per investigator", () => {
    expect(stateWord("skeptic", "investigate")).toBe("searching");
    expect(stateWord("medium", "investigate")).toBe("sensing");
    expect(stateWord("photographer", "investigate")).toBe("watching");
  });
  it("words frightened states like the pills", () => {
    for (const k of KINDS) {
      expect(stateWord(k, "rattled")).toBe("frozen");
      expect(stateWord(k, "panicked")).toBe("retreating");
      expect(stateWord(k, "fleeing")).toBe("fleeing");
      expect(stateWord(k, "gone")).toBe("gone");
    }
  });
  it("agrees with the pill word for the matching action", () => {
    for (const k of KINDS) {
      expect(stateWord(k, "investigate")).toBe(pillWord(k, "patrol"));
      expect(stateWord(k, "rattled")).toBe(pillWord(k, "freeze"));
      expect(stateWord(k, "panicked")).toBe(pillWord(k, "back-away"));
      expect(stateWord(k, "fleeing")).toBe(pillWord(k, "run-to-door"));
      expect(stateWord(k, "gone")).toBe(pillWord(k, "gone"));
    }
  });
});
