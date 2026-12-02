import { MANSION, type RoomId } from "../core/balance";
import { MOTES } from "./presentation";
import { unit } from "./wisps";

/** A dust mote confined to one room rectangle. */
export interface Mote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  room: RoomId;
  phase: number;
}

const ROOM_IDS = Object.keys(MANSION.rooms) as RoomId[];

/** Fixed number of motes spread over the rooms in proportion to area. Deterministic. */
export function createMotes(count: number = MOTES.count): Mote[] {
  const total = ROOM_IDS.reduce((s, id) => s + MANSION.rooms[id].width * MANSION.rooms[id].height, 0);
  const motes: Mote[] = [];
  let seq = 0;
  ROOM_IDS.forEach((id, ri) => {
    const r = MANSION.rooms[id];
    const share = ri === ROOM_IDS.length - 1 ? count - motes.length : Math.round((count * r.width * r.height) / total);
    for (let i = 0; i < share && motes.length < count; i++) {
      motes.push({
        x: r.x + unit(seq++) * r.width,
        y: r.y + unit(seq++) * r.height,
        vx: (unit(seq++) - 0.5) * 2 * MOTES.speed,
        vy: (unit(seq++) - 0.5) * 2 * MOTES.speed,
        room: id,
        phase: unit(seq++) * Math.PI * 2,
      });
    }
  });
  return motes;
}

/** Drifts every mote slowly and wraps it inside its own room. Mutates in place, no allocation. */
export function updateMotes(motes: Mote[], dt: number): void {
  for (const m of motes) {
    const r = MANSION.rooms[m.room];
    m.x += m.vx * dt;
    m.y += m.vy * dt;
    if (m.x < r.x) m.x += r.width;
    else if (m.x >= r.x + r.width) m.x -= r.width;
    if (m.y < r.y) m.y += r.height;
    else if (m.y >= r.y + r.height) m.y -= r.height;
  }
}

/** Gentle twinkle 0..1 so motes catch the light and fade. */
export function moteTwinkle(m: Mote, now: number): number {
  return 0.55 + 0.45 * Math.sin(now * MOTES.twinkleHz * Math.PI * 2 + m.phase);
}
