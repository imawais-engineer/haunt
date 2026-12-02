// Phaser-free rules and layout for the side-panel buttons (Pause, Take over, End).
import { MANSION } from "../core/balance";
import { SIDE_PANEL } from "./presentation";
import type { Rect } from "./labels";

export type SideButtonName = "pause" | "takeOver" | "end";
export type HudButtonId = "mute" | "scare" | "release" | "pause" | "takeOver" | "end";

const x = MANSION.width + SIDE_PANEL.pad;

export function sideButtonRects(): Record<SideButtonName, Rect> {
  const w = SIDE_PANEL.buttonWidth;
  const h = SIDE_PANEL.buttonHeight;
  return {
    pause: { x, y: SIDE_PANEL.pauseY, w, h },
    takeOver: { x, y: SIDE_PANEL.takeOverY, w, h },
    end: { x, y: SIDE_PANEL.endY, w, h },
  };
}

/** The whole panel, outside the mansion's rooms. */
export const SIDE_PANEL_RECT: Rect = { x: MANSION.width, y: 0, w: SIDE_PANEL.width, h: MANSION.height };

/** Buttons the player can see: five in User mode, six while the Computer Demo is in control. */
export function visibleButtons(demoActive: boolean): HudButtonId[] {
  const base: HudButtonId[] = ["mute", "scare", "release", "pause"];
  return demoActive ? [...base, "takeOver", "end"] : [...base, "end"];
}

export function pauseButtonLabel(paused: boolean): string {
  return paused ? SIDE_PANEL.resumeLabel : SIDE_PANEL.pauseLabel;
}

export interface PauseClick {
  /** Hand the demo to the user first (same as any key or click during a demo). */
  readonly handOver: boolean;
  /** Pause when running, resume when paused. */
  readonly toggle: true;
}

/** Clicking Pause during a demo hands control to the user and pauses, like P or Esc. Clicking while paused resumes. */
export function pauseButtonClick(s: { demoActive: boolean }): PauseClick {
  return { handOver: s.demoActive, toggle: true };
}

/** Take over only hands control over. It never pauses. */
export function takeOverClick(s: { demoActive: boolean }): { handOver: boolean } {
  return { handOver: s.demoActive };
}

/** Clicks on the side panel are UI, not ghost movement. */
export function isPlayfieldPoint(p: { x: number; y: number }): boolean {
  return p.x >= 0 && p.x < MANSION.width;
}
