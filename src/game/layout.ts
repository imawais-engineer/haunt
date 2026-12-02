// Phaser-free layout checks: buttons stay on the canvas, do not overlap, and their labels fit.
import { CANVAS, END, HUD, HUD_HEIGHT, LAYOUT, PAUSE, SIDE_PANEL, SCREEN, TEXT, TITLE_BUTTONS, FONT } from "./presentation";
import { MANSION } from "../core/balance";
import { titleButtonRects } from "./title";
import type { Rect } from "./labels";
import { SIDE_PANEL_RECT, sideButtonRects } from "./sideControls";

export interface LayoutItem {
  readonly name: string;
  readonly rect: Rect;
  /** Set for buttons: the label must fit inside the rect. */
  readonly label?: string;
  readonly fontPx?: number;
}

export function pxOf(font: string): number {
  return parseFloat(font);
}

export function estimateTextWidth(text: string, fontPx: number): number {
  return text.length * fontPx * LAYOUT.charWidth;
}

export function labelFits(rect: Rect, label: string, fontPx: number): boolean {
  return estimateTextWidth(label, fontPx) + LAYOUT.labelPad * 2 <= rect.w && fontPx * LAYOUT.lineHeight <= rect.h;
}

export function rectInside(r: Rect, bounds: Rect): boolean {
  return r.x >= bounds.x && r.y >= bounds.y && r.x + r.w <= bounds.x + bounds.w && r.y + r.h <= bounds.y + bounds.h;
}

export function rectsOverlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

/** Human-readable problems: items off the bounds, overlapping pairs, labels too wide for their button. */
export function layoutProblems(items: readonly LayoutItem[], bounds: Rect): string[] {
  const out: string[] = [];
  for (const it of items) {
    if (!rectInside(it.rect, bounds)) out.push(`${it.name} is outside the canvas`);
    if (it.label !== undefined && it.fontPx !== undefined && !labelFits(it.rect, it.label, it.fontPx)) out.push(`${it.name} label does not fit`);
  }
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      if (rectsOverlap(items[i]!.rect, items[j]!.rect)) out.push(`${items[i]!.name} overlaps ${items[j]!.name}`);
    }
  }
  return out;
}

export const CANVAS_RECT: Rect = { x: 0, y: 0, w: CANVAS.width, h: CANVAS.height };

/** Estimated box of centred text, wrapped at `wrap` px when given. */
export function textBlock(cx: number, cy: number, text: string, fontPx: number, wrap?: number): Rect {
  const lines = text.split("\n").map((l) => estimateTextWidth(l, fontPx));
  const w = Math.min(wrap ?? Infinity, Math.max(...lines));
  const rows = lines.reduce((n, lw) => n + (wrap ? Math.max(1, Math.ceil(lw / wrap)) : 1), 0);
  const h = rows * fontPx * LAYOUT.lineHeight;
  return { x: cx - w / 2, y: cy - h / 2, w, h };
}

// --- HUD -----------------------------------------------------------------------------------------------

export type HudButtonName = "mute" | "scare" | "release";

/** Right-aligned row of HUD buttons: Mute, Scare, Release. */
export function hudButtonRects(): Record<HudButtonName, Rect> {
  const y = MANSION.height + HUD.rowButtons;
  const h = HUD.buttonHeight;
  const release: Rect = { x: CANVAS.width - HUD.pad - HUD.buttonWidth, y, w: HUD.buttonWidth, h };
  const scare: Rect = { x: release.x - HUD.buttonGap - HUD.buttonWidth, y, w: HUD.buttonWidth, h };
  const mute: Rect = { x: scare.x - HUD.buttonGap - HUD.muteButtonWidth, y, w: HUD.muteButtonWidth, h };
  return { mute, scare, release };
}

export const HUD_LABELS: Record<HudButtonName, string[]> = {
  mute: ["Mute (M)", "Unmute (M)"],
  scare: ["Scare (Space)"],
  release: ["Release (R)"],
};

export function clockRect(): Rect {
  return { x: CANVAS.width - HUD.pad - HUD.clockWidth, y: MANSION.height + HUD.rowClock, w: HUD.clockWidth, h: HUD.clockHeight };
}

export function fledRect(): Rect {
  const c = clockRect();
  return { x: c.x - HUD.fledGap - HUD.fledWidth, y: MANSION.height + HUD.fledRow, w: HUD.fledWidth, h: HUD.fledHeight };
}

/** One layout per label variant so every Mute/Unmute text is checked. */
export function hudLayouts(): LayoutItem[][] {
  const r = hudButtonRects();
  const fontPx = pxOf(HUD.buttonFontPx);
  return HUD_LABELS.mute.map((mute) => [
    { name: "mute", rect: r.mute, label: mute, fontPx },
    { name: "scare", rect: r.scare, label: HUD_LABELS.scare[0]!, fontPx },
    { name: "release", rect: r.release, label: HUD_LABELS.release[0]!, fontPx },
    { name: "clock", rect: clockRect(), label: "Dawn 5:00", fontPx: pxOf(HUD.clockFontPx) },
    { name: "fled", rect: fledRect(), label: "Fled: 3 / 3", fontPx: pxOf(HUD.fledFontPx) },
  ]);
}

/** Every button at once (demo mode), plus the clock and Fled counter, on the whole canvas: no overlap, nothing clipped. */
export function allButtonsLayout(): LayoutItem[] {
  const h = hudButtonRects();
  const s = sideButtonRects();
  const fontPx = pxOf(HUD.buttonFontPx);
  const sideFont = pxOf(SIDE_PANEL.fontPx);
  const hud = [
    { name: "mute", rect: h.mute, label: "Unmute (M)", fontPx },
    { name: "scare", rect: h.scare, label: HUD_LABELS.scare[0]!, fontPx },
    { name: "release", rect: h.release, label: HUD_LABELS.release[0]!, fontPx },
  ];
  const side = [
    { name: "pause", rect: s.pause, label: SIDE_PANEL.resumeLabel, fontPx: sideFont },
    { name: "takeOver", rect: s.takeOver, label: SIDE_PANEL.takeOverLabel, fontPx: sideFont },
    { name: "end", rect: s.end, label: SIDE_PANEL.endLabel, fontPx: sideFont },
  ];
  return [...hud, ...side, { name: "clock", rect: clockRect(), label: "Dawn 5:00", fontPx: pxOf(HUD.clockFontPx) }, { name: "fled", rect: fledRect(), label: "Fled: 3 / 3", fontPx: pxOf(HUD.fledFontPx) }];
}

export const SIDE_BOUNDS: Rect = SIDE_PANEL_RECT;

export const HUD_BOUNDS: Rect = { x: 0, y: MANSION.height, w: CANVAS.width, h: HUD_HEIGHT };

// --- Title / pause / end -------------------------------------------------------------------------------

export function titleLayout(cx: number = CANVAS.width / 2): LayoutItem[] {
  const r = titleButtonRects(cx);
  const fontPx = pxOf(TITLE_BUTTONS.fontPx);
  return [
    { name: "title", rect: textBlock(cx, SCREEN.titleY, TEXT.title, pxOf(FONT.title)) },
    { name: "instructions", rect: textBlock(cx, SCREEN.subtitleY, TEXT.instructions, pxOf(FONT.medium), SCREEN.wrapWidth) },
    { name: "play", rect: r.play, label: TITLE_BUTTONS.playLabel, fontPx },
    { name: "demo", rect: r.demo, label: TITLE_BUTTONS.demoLabel, fontPx },
    { name: "hint", rect: textBlock(cx, SCREEN.hintY, TEXT.startHint + "\n" + TITLE_BUTTONS.hint, pxOf(FONT.medium)) },
  ];
}

export function pauseButtonRect(cx: number = CANVAS.width / 2): Rect {
  return { x: cx - PAUSE.buttonWidth / 2, y: PAUSE.buttonY, w: PAUSE.buttonWidth, h: PAUSE.buttonHeight };
}

export function pauseLayout(cx: number = CANVAS.width / 2): LayoutItem[] {
  return [
    { name: "paused", rect: textBlock(cx, PAUSE.titleY, PAUSE.title, pxOf(PAUSE.titleFontPx)) },
    { name: "resume", rect: pauseButtonRect(cx), label: PAUSE.resumeLabel, fontPx: pxOf(TITLE_BUTTONS.fontPx) },
    { name: "hint", rect: textBlock(cx, PAUSE.hintY, PAUSE.hint, pxOf(FONT.medium)) },
  ];
}

export function endButtonRect(cx: number = CANVAS.width / 2): Rect {
  return { x: cx - END.buttonWidth / 2, y: END.buttonY, w: END.buttonWidth, h: END.buttonHeight };
}

export function endLayout(cx: number = CANVAS.width / 2): LayoutItem[] {
  return [
    { name: "headline", rect: textBlock(cx, SCREEN.titleY, TEXT.win, pxOf(FONT.large)) },
    { name: "stats", rect: textBlock(cx, END.statsY, "Night: 5:00 | Fled: 3 / 3 | Scares: 99", pxOf(END.statsFontPx)) },
    { name: "restart", rect: endButtonRect(cx), label: END.buttonLabel, fontPx: pxOf(END.buttonFontPx) },
    { name: "prompt", rect: textBlock(cx, SCREEN.hintY, TEXT.restartHint, pxOf(FONT.medium)) },
  ];
}

// --- Button paint state --------------------------------------------------------------------------------

export type ButtonState = "normal" | "hover" | "down";

/** Pressed only while the pointer is over the button; leaving or releasing resets it. */
export function buttonState(over: boolean, down: boolean): ButtonState {
  if (!over) return "normal";
  return down ? "down" : "hover";
}
