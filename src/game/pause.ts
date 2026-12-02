// Phaser-free pause state machine and the audio gain rule while paused.
import { masterGain } from "./effects";

export interface PauseState {
  readonly paused: boolean;
}

export const initialPause: PauseState = { paused: false };

/** Pausing is only possible while the night is running. Resuming is always possible. */
export function canPause(s: { ended: boolean }): boolean {
  return !s.ended;
}

export function togglePause(state: PauseState, ctx: { ended: boolean }): PauseState {
  if (state.paused) return initialPause;
  return canPause(ctx) ? { paused: true } : state;
}

export function resumePause(state: PauseState): PauseState {
  return state.paused ? initialPause : state;
}

/** Master gain: silent while paused. Unmuting while paused must stay silent until resume. */
export function audioGain(muted: boolean, paused: boolean): number {
  return paused ? 0 : masterGain(muted);
}
