# Computer Mode

Title screen: **Play** (default; Enter or any click outside the demo button) and **Computer Demo** (button, or key C).

- Controller: `src/game/computer.ts` (pure). Each 0.8 s (`src/game/computerConstants.ts`) it reads what a player sees (positions, HUD sanity numbers and state words, the ectoplasm number, whether it is possessing, the object it last clicked) and returns human commands: click an object, Scare, Release. `MansionScene` routes them through the same `onClick`/`doScare`/`doRelease` handlers, so range, possess cost, scare cost and cooldowns are enforced by `src/core` exactly as for a human. It never reads the Medium's or Photographer's timers or cooldown clocks.
- Policy: the scripted `perfect` profile of `scripts/simulate-balance.ts` (weakest visible investigator, nearest object, leave when the scare is unaffordable, scare when ready).
- Badge: "COMPUTER PLAYING" (constants in `COMPUTER`, `src/game/presentation.ts`). Any key press or click after the one that started the demo hands control to the user and removes the badge. Held-key auto-repeat is ignored.
- Restart from the End screen always starts a normal user-mode night.
- Evidence: `npm run simulate:computer` (core loop, jittered frame times) and `node scripts/playtest-computer.mjs` (headless Chromium, real input; output in `docs/computer-mode/`).
