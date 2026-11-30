// Headless check of the Computer Mode controller (src/game/computer.ts) against the core update loop.
// Uses the controller exactly as the scene does: a view of displayed values in, human commands out,
// executed through the shared click resolver and the core scare/release functions. Frame times are
// jittered per seed to mimic a real render loop (the scene clamps dt to SIZES.maxFrameSeconds).
//
//   npm run simulate:computer            # 200 seeded runs
//   npm run simulate:computer -- 500
import { ECTOPLASM } from "../src/core/balance";
import { agentState, createAgent, type InvestigatorKind } from "../src/core/investigator";
import { NightTimer, nightOutcome } from "../src/core/night";
import { createActor, createGhost, release, scare, updateWorld, type Actor } from "../src/core/possession";
import { resolveClick } from "../src/game/clicks";
import { decide, initialMemory, type ComputerView } from "../src/game/computer";
import { isReady } from "../src/core/ectoplasm";
import { SCARE_OBJECTS } from "../src/core/balance";

const kinds: InvestigatorKind[] = ["skeptic", "medium", "photographer"];

function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface ComputerRun {
  outcome: string;
  timeLeft: number;
  gone: number;
  /** Scares the bot asked for that the game refused (should be 0: same rules, no peeking). */
  blockedScares: number;
}

export function runComputerNight(seed: number): ComputerRun {
  const rand = rng(seed);
  let actors: Actor[] = kinds.map((k, i) => createActor(createAgent(k, 0), i));
  let ghost = createGhost(ECTOPLASM.start);
  const timer = new NightTimer();
  let memory = initialMemory;
  let now = 0;
  let blocked = 0;
  while (nightOutcome(actors.map((a) => a.agent.core), timer) === "ongoing") {
    const dt = 1 / 60 + (rand() - 0.5) * (1 / 120);
    now += dt;
    timer.tick(dt);
    const view: ComputerView = {
      now,
      ghost: { ectoplasm: Math.floor(ghost.ectoplasm), possessed: ghost.possessed, heading: ghost.heading },
      investigators: actors.map((a) => ({ pos: a.pos, sanity: Math.ceil(a.agent.core.sanity), state: agentState(a.agent) })),
    };
    const r = decide(view, memory);
    memory = r.memory;
    for (const c of r.commands) {
      if (c.type === "release") ghost = release(ghost);
      else if (c.type === "scare") {
        const obj = SCARE_OBJECTS.find((o) => o.id === ghost.possessed);
        if (!obj || !isReady(ghost.cooldowns, obj, now) || ghost.ectoplasm < obj.cost) blocked++;
        const o = scare(ghost, actors, now);
        ghost = o.ghost;
        actors = [...o.actors];
      } else {
        const res = resolveClick(ghost, c.point);
        if (res.scare) {
          const o = scare(ghost, actors, now);
          ghost = o.ghost;
          actors = [...o.actors];
        } else ghost = res.ghost;
      }
    }
    const w = updateWorld(ghost, actors, now, dt);
    ghost = w.ghost;
    actors = w.actors;
  }
  const outcome = nightOutcome(actors.map((a) => a.agent.core), timer);
  return { outcome, timeLeft: timer.timeLeft, gone: actors.filter((a) => agentState(a.agent) === "gone").length, blockedScares: blocked };
}

