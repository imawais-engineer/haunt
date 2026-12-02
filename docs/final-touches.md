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
