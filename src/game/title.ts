// Phaser-free title screen wiring: which action a click or key means.
import { TITLE_BUTTONS } from "./presentation";

export type TitleChoice = "play" | "demo";

export interface ButtonRect {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

/** Left-to-right button rectangles, centred on `centerX`. */
export function titleButtonRects(centerX: number): Record<TitleChoice, ButtonRect> {
  const { width: w, height: h, gap, y } = TITLE_BUTTONS;
  const left = centerX - w - gap / 2;
  return { play: { x: left, y, w, h }, demo: { x: left + w + gap, y, w, h } };
}

function inside(r: ButtonRect, x: number, y: number): boolean {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

/** A click on the demo button starts the demo. Any other click is Play, as before the buttons existed. */
export function titleChoiceAt(centerX: number, x: number, y: number): TitleChoice {
  return inside(titleButtonRects(centerX).demo, x, y) ? "demo" : "play";
}

export interface KeyMods {
  readonly ctrlKey?: boolean;
  readonly metaKey?: boolean;
  readonly altKey?: boolean;
}

/** Enter plays, C starts the demo. Other keys, and any key chorded with Ctrl, Cmd or Alt, do nothing. */
export function titleChoiceForKey(key: string, mods: KeyMods = {}): TitleChoice | null {
  if (mods.ctrlKey || mods.metaKey || mods.altKey) return null;
  const k = key.toUpperCase();
  if (k === "ENTER") return "play";
  if (k === "C") return "demo";
  return null;
}
