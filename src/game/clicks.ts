// Phaser-free resolution of a click in the mansion, shared by the human's mouse and the Computer Mode bot.
import { release, headFor, type Ghost } from "../core/possession";
import { distance, type ObjectId } from "../core/mansion";
import { MANSION, OBJECT_POSITIONS, SCARE_OBJECTS, GHOST } from "../core/balance";
import type { Point } from "../core/investigator";
import { insufficientMessage } from "./effects";
import { SIZES } from "./presentation";

/** The object under a click, nearest within the hit radius, or null. */
export function objectAt(p: Point): ObjectId | null {
  let best: ObjectId | null = null;
  let bestD: number = SIZES.objectHitRadius;
  for (const o of SCARE_OBJECTS) {
    const d = distance(p, OBJECT_POSITIONS[o.id]);
    if (d <= bestD) {
      best = o.id;
      bestD = d;
    }
  }
  return best;
}

export interface ClickResult {
  readonly ghost: Ghost;
  readonly driftTarget: Point | null | undefined;
  readonly notice: string | null;
  /** True when the click hit the object already possessed, which means "scare". */
  readonly scare: boolean;
}

/**
 * What a click at `p` does. `driftTarget` is undefined when it should be left unchanged.
 * Clicking a different object while possessing releases first, then flies to the new one.
 */
export function resolveClick(ghost: Ghost, p: Point): ClickResult {
  if (p.y >= MANSION.height) return { ghost, driftTarget: undefined, notice: null, scare: false };
  const id = objectAt(p);
  if (id && ghost.possessed === id) return { ghost, driftTarget: undefined, notice: null, scare: true };
  if (id) {
    const g = ghost.possessed ? release(ghost) : ghost;
    return { ghost: headFor(g, id), driftTarget: null, notice: insufficientMessage(g.ectoplasm, GHOST.possessCost), scare: false };
  }
  return { ghost, driftTarget: ghost.possessed ? undefined : p, notice: null, scare: false };
}
