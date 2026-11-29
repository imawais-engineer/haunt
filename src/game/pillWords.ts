// Pure mapping from core behaviour actions to the one plain word shown on an investigator's pill.

import type { InvestigatorKind } from "../core/balance";
import type { Action } from "../core/investigator";
import type { InvestigatorState } from "../core/sanity";
import { PILL_WORDS } from "./presentation";

/** One plain word per core action. Patrol, walk-to-scare and pause are the "investigating" actions, worded per kind. */
export function pillWord(kind: InvestigatorKind, action: Action): string {
  switch (action) {
    case "patrol":
    case "walk-to-scare":
    case "pause":
      return PILL_WORDS.investigating[kind];
    case "freeze":
      return PILL_WORDS.freeze;
    case "back-away":
      return PILL_WORDS["back-away"];
    case "run-to-door":
      return PILL_WORDS["run-to-door"];
    case "gone":
      return PILL_WORDS.gone;
  }
}

/** The same plain words for the HUD label, keyed by core state. */
export function stateWord(kind: InvestigatorKind, state: InvestigatorState): string {
  switch (state) {
    case "investigate":
      return PILL_WORDS.investigating[kind];
    case "rattled":
      return PILL_WORDS.freeze;
    case "panicked":
      return PILL_WORDS["back-away"];
    case "fleeing":
      return PILL_WORDS["run-to-door"];
    case "gone":
      return PILL_WORDS.gone;
  }
}
