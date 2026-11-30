// Seeded batch of Computer Mode nights. See simulate-computer-run.ts.
//
//   npm run simulate:computer            # 200 seeded runs
//   npm run simulate:computer -- 500
import { NIGHT } from "../src/core/balance";
import { runComputerNight } from "./simulate-computer-run";

const arg = Number((globalThis as { process?: { argv: string[] } }).process?.argv[2]);
const runs = arg > 0 ? arg : 200;
const rs = Array.from({ length: runs }, (_, i) => runComputerNight(1 + i));
const wins = rs.filter((r) => r.outcome === "win");
const left = wins.map((r) => r.timeLeft).sort((a, b) => a - b);
const q = (p: number) => (left.length ? left[Math.min(left.length - 1, Math.floor(p * left.length))]!.toFixed(1) : "n/a");
console.log(
  `computer runs=${runs} win%=${((100 * wins.length) / runs).toFixed(1)} of ${NIGHT.durationSeconds}s night; ` +
    `timeLeft(win) min=${q(0)} p10=${q(0.1)} median=${q(0.5)} p90=${q(0.9)} max=${q(0.999)} mean=${left.length ? (left.reduce((s, x) => s + x, 0) / left.length).toFixed(1) : "n/a"}s; ` +
    `blockedScares=${rs.reduce((s, r) => s + r.blockedScares, 0)}`,
);
