import { describe, expect, it } from "vitest";
import { CANVAS } from "../../src/game/presentation";
import { titleButtonRects, titleChoiceAt, titleChoiceForKey } from "../../src/game/title";

const cx = CANVAS.width / 2;

describe("title buttons", () => {
  const r = titleButtonRects(cx);
  it("puts Play left of Computer Demo without overlap", () => {
    expect(r.play.x + r.play.w).toBeLessThan(r.demo.x);
  });
  it("clicking the demo button starts the demo; the Play button and anywhere else play", () => {
    expect(titleChoiceAt(cx, r.demo.x + 5, r.demo.y + 5)).toBe("demo");
    expect(titleChoiceAt(cx, r.play.x + 5, r.play.y + 5)).toBe("play");
    expect(titleChoiceAt(cx, 10, 10)).toBe("play");
  });
  it("Enter plays, C starts the demo, other keys do nothing", () => {
    expect(titleChoiceForKey("Enter")).toBe("play");
    expect(titleChoiceForKey("c")).toBe("demo");
    expect(titleChoiceForKey("x")).toBeNull();
  });
});
