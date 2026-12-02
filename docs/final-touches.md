# Final touches notes

## Baseline (main, 35e15db)

- `npm test`: 162 tests passing, 17 files.
- `npm run build`: clean (only the Vite chunk-size warning).

## Perf probe

`node scripts/perf-probe.mjs --label <name>` starts the dev server, clicks Play in headless
Chromium (SwiftShader software GL, 1280x800 viewport), waits 2 s, then samples
`requestAnimationFrame` deltas for 20 s in the Mansion. `readPixels`, `toDataURL` and `toBlob`
are wrapped via `addInitScript`; no screenshots are taken during sampling. Output goes to
`docs/final-touches/perf-<label>.json`.

### Before (unmodified code)

| Metric | Value |
| --- | --- |
| Frames sampled | 309 in 20 s |
| avg frame | 64.88 ms |
| p95 | 66.7 ms |
| p99 | 83.3 ms |
| max | 83.4 ms |
| Frames over 50 ms | 280 |
| readPixels / toDataURL / toBlob calls | 0 / 0 / 0 |

Frame times are for software rendering (about 15 fps), so use them for before/after comparison
only, not as real GPU numbers.

### Source scan

`grep -rE "readPixels|snapshot|generateTexture|toDataURL" src` finds no per-frame callers. The
only hits are a comment in `src/core/possession.ts` and the `window.__haunt` handle in
`src/main.ts`. The "GPU stall due to ReadPixels" warnings in headless runs come from
`page.screenshot`, not the game.

## FEAT-002: UI pass

- Title buttons are 150x34 (16px label) with hover and pressed paint. Enter and C ignore Ctrl, Cmd and Alt chords. Any click that is not on the demo button still plays.
- All buttons (HUD, title, pause Resume, end "Haunt again") share `src/ui/button.ts`: distinct normal, hover and pressed paint, pressed resets on pointerup and pointerout.
- `src/game/layout.ts` checks buttons are on the canvas, do not overlap and labels fit (estimated width). HUD buttons moved up (row 34) so the 22px Dawn clock (row 68) and the `Fled: X / 3` counter sit below them.
- Banners: `Dawn in 60s` once at 60 s left (clock turns orange), `<Kind> panicked!`, `<Kind> fled! N of 3 gone`. Queue max 4, identical keys deduplicated.
- Pause: P or Esc toggles (key auto-repeat ignored). While paused `update()` advances nothing (night clock, bot, world), the master gain is 0 (unmuting while paused stays silent), HUD and mansion clicks and Space/E/R are ignored, M still toggles mute, camera FX are reset.
- Computer Demo decision: P or Esc during a demo counts as "any key", so it hands control to the user AND pauses. The bot never pauses and is not stepped while paused. The starting C press does not hand over (timestamp rule unchanged).
- End screen: stats line `Night: m:ss | Fled: X / 3 | Scares: N` (game layer only), dark opaque pill behind the prompt (contrast >= 4.5 on all four gradient colours, tested), "Haunt again" button, ghost and candle motif. Restart still passes `{computer: false}`.

## FEAT-003: Graphics and smoothness pass

### Perf (same probe, headless SwiftShader, 20 s)

| Run | avg ms | p95 ms | p99 ms | frames > 50 ms | readPixels / toDataURL / toBlob |
| --- | --- | --- | --- | --- | --- |
| before | 64.88 | 66.7 | 83.3 | 280 | 0 / 0 / 0 |
| after | 59.67 | 66.7 | 66.8 | 221 | 0 / 0 / 0 |

Noise: repeated runs of the same code differ by about 1 ms avg, and p95 snaps between 66.7 and 83.3 ms (4 or 5 vsync intervals). Three later runs of the final code gave avg 58.6 to 58.8 ms, p95 66.7. An intermediate build that left fog and vignette as per-frame Graphics (plus the new effects) measured 67 to 68 ms, which showed that the static Graphics were the cost.

What changed for speed:
- Static dressing, fog and vignette are baked once into textures at scene creation (`Graphics.generateTexture`, cached across restarts). A Graphics is re-triangulated every frame, so the old dressing, fog (~20 rects) and vignette (~32 rects) were rebuilt each frame. Fog drift is now an image alpha.
- HUD sky colour is blended numerically (no `Color` objects per frame); clock and ecto label colours are set only when they change (`setText` already skips unchanged text).
- Audio noise: one shared noise buffer is filled once and sliced per stinger, instead of filling a new buffer per call.
- Camera shake and flash constants were left as they were; dt is clamped (`SIZES.maxFrameSeconds`) for all motion.

### Effects
- Lighting: stronger glow alpha and scale, a hot core layer in the glow texture, per-light flicker rate, ambient darkness baked into the floors so pools read.
- Soft layered shadows under furniture and the four scare objects (static, once).
- Wisps: `src/game/wisps.ts`, pool of 24 (`WISPS`), burst of 12 on a successful scare, halved when the smoothed frame time exceeds 40 ms. Headless SwiftShader is always above that, so screenshots there show the reduced pool.
- Motes: `src/game/motes.ts`, 30 motes confined to room rects with wraparound (`MOTES`).
- All effects draw in the shared Graphics or fixed images at depth below labels (3 to 6) and inside the 960x640 mansion area, so the HUD strip is untouched.

### Checks
- `scene.children.length` is 58 at start, after 10 s, and after a scare plus 8 s. Wisp pool length stays 24.
- readPixels: none in `src`; the probe counted 0 calls. The four "GPU stall due to ReadPixels" console warnings appear during page boot, before the Title scene is idle, on both the old and new code. In `scripts/final-touches-shots.mjs` no further warnings appeared during the Mansion, including after three `page.screenshot` calls, so in this run they are not caused by the game's rendering loop or by screenshots (they match Chromium's canvas readback warning at startup). The game itself makes no readback calls.
- Screenshots (1280x720) in `docs/final-touches/`: idle, scare (wisps and flash), later. Room and object labels, pills, HUD and banner area stay legible.
- M key and the HUD Mute button code paths were not changed; mute while paused is unchanged from FEAT-002.
