import { WISPS } from "./presentation";

/** One pooled ectoplasm wisp. Objects are preallocated and recycled, never created per frame. */
export interface Wisp {
  active: boolean;
  x: number;
  y: number;
  age: number;
  life: number;
  phase: number;
  /** Horizontal drift speed in px/s. */
  drift: number;
}

export interface WispPool {
  readonly wisps: Wisp[];
  /** Hard cap on live wisps. Never above wisps.length. */
  limit: number;
  /** Deterministic spawn sequence state. */
  seq: number;
}

export function createWispPool(size: number = WISPS.pool): WispPool {
  const wisps: Wisp[] = [];
  for (let i = 0; i < size; i++) wisps.push({ active: false, x: 0, y: 0, age: 0, life: 1, phase: 0, drift: 0 });
  return { wisps, limit: size, seq: 0 };
}

export function activeCount(pool: WispPool): number {
  let n = 0;
  for (const w of pool.wisps) if (w.active) n++;
  return n;
}

/** Deterministic 0..1 value from an integer, so bursts look varied but tests are exact. */
export function unit(n: number): number {
  const s = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return s - Math.floor(s);
}

/** Spawns up to `count` wisps at a point. Returns how many were spawned (fewer when the pool is at its limit). */
export function spawnBurst(pool: WispPool, x: number, y: number, count: number = WISPS.burst): number {
  let live = activeCount(pool);
  let spawned = 0;
  for (const w of pool.wisps) {
    if (spawned >= count || live >= pool.limit) break;
    if (w.active) continue;
    const r = unit(pool.seq++);
    w.active = true;
    w.x = x + (unit(pool.seq++) - 0.5) * WISPS.spread;
    w.y = y + (unit(pool.seq++) - 0.5) * WISPS.spread * 0.5;
    w.age = 0;
    w.life = WISPS.life * (0.7 + 0.6 * r);
    w.phase = r * Math.PI * 2;
    w.drift = (unit(pool.seq++) - 0.5) * WISPS.driftSpeed;
    live++;
    spawned++;
  }
  return spawned;
}

/** Rise, curl sideways, age and recycle. Wisps above a lowered limit expire early so the cap shrinks cleanly. */
export function updateWisps(pool: WispPool, dt: number): void {
  let live = 0;
  for (const w of pool.wisps) {
    if (!w.active) continue;
    w.age += dt;
    if (w.age >= w.life) {
      w.active = false;
      continue;
    }
    w.y -= WISPS.riseSpeed * dt;
    w.x += (w.drift + Math.cos(w.age * WISPS.curlHz * Math.PI * 2 + w.phase) * WISPS.curlSpeed) * dt;
    live++;
    if (live > pool.limit) w.active = false;
  }
}

/** 1 at spawn, easing to 0 at end of life. */
export function wispFade(w: Wisp): number {
  const t = Math.min(1, Math.max(0, w.age / w.life));
  return (1 - t) * (1 - t);
}

/** Pool limit for a measured average frame time: halved when slower than the budget. */
export function budgetLimit(avgFrameMs: number, size: number = WISPS.pool): number {
  return avgFrameMs > WISPS.budgetMs ? Math.floor(size / 2) : size;
}

/** Exponential moving average of the frame time in ms. */
export function smoothFrameMs(prev: number, frameMs: number): number {
  return prev + (frameMs - prev) * WISPS.budgetSmoothing;
}
