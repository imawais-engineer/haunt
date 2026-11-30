// Computer Mode controller. Pure and Phaser-free.
//
// It sees only what a human sees on screen: object and investigator positions, the sanity numbers and
// state words in the HUD, its own ectoplasm readout, whether it is possessing, and the object it last clicked
// (a player knows what they clicked). It never sees the Medium's or Photographer's timers, cooldown
// clocks, or anything else the UI does not show. Scare cooldowns come from the published object table
// (rule numbers), tracked against the bot's own scares, like a player counting seconds.
//
// It returns the same commands the human issues: click an object, press Scare, press Release. The scene
// routes each one through its normal handlers, so range, cost and cooldown rules are enforced there.
import { GHOST, OBJECT_POSITIONS, SCARE_OBJECTS } from "../core/balance";
import type { Point } from "../core/investigator";
import { distance, objectById, type ObjectId } from "../core/mansion";
import type { InvestigatorState } from "../core/sanity";
import { BOT } from "./computerConstants";

export interface VisibleInvestigator {
  readonly pos: Point;
  /** Number shown on the HUD bar. */
  readonly sanity: number;
  /** State word shown on the HUD and pill. */
  readonly state: InvestigatorState;
}

export interface ComputerView {
  /** Seconds on the scene clock (the dawn clock counts the same time down). */
  readonly now: number;
  readonly ghost: {
    /** Whole number shown on the ectoplasm bar. */
    readonly ectoplasm: number;
    readonly possessed: ObjectId | null;
    /** The object the bot last clicked, while the ghost is still flying to it. */
    readonly heading: ObjectId | null;
  };
  readonly investigators: readonly VisibleInvestigator[];
}

export type ComputerCommand =
  | { readonly type: "click"; readonly point: Point }
  | { readonly type: "scare" }
  | { readonly type: "release" };

export interface ComputerMemory {
  readonly nextDecisionAt: number;
  /** Scene time each object's cooldown ends, from the bot's own scares. */
  readonly readyAt: Readonly<Partial<Record<ObjectId, number>>>;
}

export const initialMemory: ComputerMemory = { nextDecisionAt: 0, readyAt: {} };

const OBJECT_IDS = SCARE_OBJECTS.map((o) => o.id);

function nearestObject(pos: Point): ObjectId {
  return [...OBJECT_IDS].sort((a, b) => distance(pos, OBJECT_POSITIONS[a]) - distance(pos, OBJECT_POSITIONS[b]))[0]!;
}

/** The weakest investigator still in the house and not already running out. Ties keep HUD order. */
function weakest(view: ComputerView): VisibleInvestigator | undefined {
  return view.investigators
    .filter((i) => i.state !== "gone" && i.state !== "fleeing")
    .sort((a, b) => a.sanity - b.sanity)[0];
}

/**
 * One decision step. Policy (the scripted 'perfect' profile of scripts/simulate-balance.ts):
 * target the weakest investigator's nearest object; leave an object once its scare is unaffordable;
 * fly to the target when the possess cost plus its scare cost is affordable; scare whenever ready.
 */
export function decide(view: ComputerView, memory: ComputerMemory): { commands: ComputerCommand[]; memory: ComputerMemory } {
  if (view.now < memory.nextDecisionAt) return { commands: [], memory };
  const next: ComputerMemory = { ...memory, nextDecisionAt: view.now + BOT.decisionSeconds };
  const commands: ComputerCommand[] = [];
  const { ghost } = view;
  const target = weakest(view);

  if (target) {
    const want = nearestObject(target.pos);
    const need = objectById(want).cost + GHOST.possessCost;
    if (ghost.possessed && ghost.ectoplasm < objectById(ghost.possessed).cost) {
      commands.push({ type: "release" });
      return { commands, memory: next };
    }
    if (ghost.possessed !== want && ghost.heading !== want && ghost.ectoplasm >= need) {
      // Clicking another object releases first, then flies there (same as the human click).
      commands.push({ type: "click", point: OBJECT_POSITIONS[want] });
      return { commands, memory: next };
    }
  }

  const held = ghost.possessed;
  if (held) {
    const obj = objectById(held);
    const ready = view.now >= (memory.readyAt[held] ?? 0);
    if (ready && ghost.ectoplasm >= obj.cost) {
      commands.push({ type: "scare" });
      return { commands, memory: { ...next, readyAt: { ...next.readyAt, [held]: view.now + obj.cooldownSeconds } } };
    }
  }
  return { commands, memory: next };
}

// --- Hand-over ---------------------------------------------------------------------------------------

export interface PressInfo {
  /** DOM timestamp of the press, same clock as `startedAt`. */
  readonly time: number;
  readonly repeat?: boolean;
}

/**
 * True when a press should hand control to the user. The press that started the demo (same or earlier
 * timestamp) and held-key auto-repeats do not count.
 */
export function shouldHandOver(press: PressInfo, startedAt: number): boolean {
  if (BOT.ignoreKeyRepeat && press.repeat) return false;
  return press.time > startedAt;
}
