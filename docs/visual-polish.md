# Day 8 visual polish

Procedural art only, no external assets. `src/core/` and balance numbers are untouched.
Screenshots come from `node scripts/visual-shots.mjs <dir> 1280x720 1920x1080 700x1000`.

## Changes

1. **Label overlap.** Investigator state labels have a dark pill backing and sit above the investigator. Labels are nudged apart, and an object label is hidden while it would collide or while the object is possessed.
2. **Room dressing.** Floorboards, wall trim and per-room furniture: bed (Bedroom), desk and bookshelf (Study), dining table with chairs and a sideboard (Dining room), rug on a checkered floor (Entrance Hall). Warm candle glow pools add depth.
3. **Object readability.** Chandelier with crystals and glow, grand piano, ornate oval mirror, framed painting.
4. **Canvas fit.** The game scales to fill the window at the original aspect ratio, centered, with a dark wallpaper frame instead of black bars.
5. **Ghost visibility.** Larger glow and a short fading trail.
6. **HUD polish.** Bordered bars with readable text, a labelled possess-cost tick on the ectoplasm bar, a visible low-ectoplasm state, and button hover states.

Final tweak in this pass: the additive glow on a possessed object was lowered (`possessGlowAlpha` 0.35 to 0.24, `objectGlowAlpha` 0.32 to 0.22 in `src/game/presentation.ts`) so the chandelier art stays readable. In the final shots the Piano label no longer sits under an investigator pill at 700x1000.

## Before / after

| Viewport | Screen | Before | After |
|---|---|---|---|
| 1280x720 | title | [before](visual-polish/before/1280x720-title.png) | [after](visual-polish/after/1280x720-title.png) |
| 1280x720 | mid | [before](visual-polish/before/1280x720-mid.png) | [after](visual-polish/after/1280x720-mid.png) |
| 1280x720 | end-win | [before](visual-polish/before/1280x720-end-win.png) | [after](visual-polish/after/1280x720-end-win.png) |
| 1280x720 | end-lose | [before](visual-polish/before/1280x720-end-lose.png) | [after](visual-polish/after/1280x720-end-lose.png) |
| 1920x1080 | title | [before](visual-polish/before/1920x1080-title.png) | [after](visual-polish/after/1920x1080-title.png) |
| 1920x1080 | mid | [before](visual-polish/before/1920x1080-mid.png) | [after](visual-polish/after/1920x1080-mid.png) |
| 1920x1080 | end-win | [before](visual-polish/before/1920x1080-end-win.png) | [after](visual-polish/after/1920x1080-end-win.png) |
| 1920x1080 | end-lose | [before](visual-polish/before/1920x1080-end-lose.png) | [after](visual-polish/after/1920x1080-end-lose.png) |
| 700x1000 | title | [before](visual-polish/before/700x1000-title.png) | [after](visual-polish/after/700x1000-title.png) |
| 700x1000 | mid | [before](visual-polish/before/700x1000-mid.png) | [after](visual-polish/after/700x1000-mid.png) |
| 700x1000 | end-win | [before](visual-polish/before/700x1000-end-win.png) | [after](visual-polish/after/700x1000-end-win.png) |
| 700x1000 | end-lose | [before](visual-polish/before/700x1000-end-lose.png) | [after](visual-polish/after/700x1000-end-lose.png) |

## Verification

- `npm test`: 135 passed (118 original plus new tests).
- `npm run build`: passes.
- `node scripts/playtest.mjs win`: exit 0, no page errors (only Chromium WebGL "GPU stall due to ReadPixels" warnings from screenshot reads).
- `node scripts/playtest.mjs lose`: exit 0, no page errors (same warnings only).
- Production playtest (`npm run playtest:prod`): not run. The sandbox could not keep `vite preview` alive in the background, so the script could not connect to `http://localhost:4173/haunt/`.
- `git diff main --stat -- src/core` is empty.

## Known limitations

- The tracked playtest evidence in `docs/day4-playtest` was restored after the runs and is from before this pass.
- Label separation is a nudge, so three investigators clustered at one spot still stack their pills closely.

## Follow-up fixes (day8/visual-fixes)

Rendering only, no core or balance changes. Screenshots: `docs/visual-polish/fixes/` (1280x720 and 700x1000).

1. Debug grid removed. The void is filled with the page-frame wallpaper (stripes and gold dots) under a dark shade.
2. The floating door is now the front door at the end of a porch corridor attached to the Entrance Hall bottom wall (`porchRect` in `src/game/doorways.ts`). The door position is unchanged.
3. Doorways (open gap, door-frame posts, threshold) join every pair of rooms that share a wall (`computeDoorways`), kept clear of furniture, objects and patrol waypoints. The bookshelf, sideboard and rug footprints in `src/game/dressing.ts` moved slightly to make room.
4. HUD sanity and ectoplasm numbers sit on a dark pill.
5. Investigators are larger (18x26) with a skin-tone head ringed in the state colour: Photographer camera and strap, Medium shawl, Skeptic notebook and pencil.
6. Pills use plain words via `pillWord` (`src/game/pillWords.ts`): searching (Skeptic), sensing (Medium), watching (Photographer), frozen, retreating, fleeing.

Verification: `npm test` (144 pass), `npm run build`, headless `playtest.mjs win` and `lose` with no page errors.
