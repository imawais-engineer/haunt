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
