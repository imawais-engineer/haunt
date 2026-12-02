# HUD buttons: Pause, Take over, End

UI only. `src/core/` and `balance.ts` are untouched.

## Decisions

**(a) Pause during a demo.** Clicking Pause hands control to the user and pauses, the same as P or Esc. The canvas capture listener (`onCanvasPress`) hands over on any press, and the button handler pauses. The label reads `Resume (P)` while paused, and clicking it resumes. The bot stays off afterwards.

**(b) Take over.** It hands control to the user and does not pause. It then disappears (`setEnabled(false)`). Pause and End stay. Take over exists only in the demo.
- User mode: **5** buttons (Mute, Scare, Release, Pause, End).
- Demo mode: **6** buttons (Mute, Scare, Release, Pause, Take over, End).
- `visibleButtons(demoActive)` in `src/game/sideControls.ts` encodes this and is unit tested.

**(c) End** (`End night`) quits to the Title scene. It stops the bot, silences the hum, resets pause state and records no win or lose. It does not show the End screen. The scene's shutdown handlers remove the keyboard, canvas and pointer listeners. After Play again there is exactly one `keydown-P` handler (checked in the browser). There is no confirm step, so a mis-click quits the night. End (x 972-1080, y 584-620) is not far from Release (x 980-1080, y 674-706): the two are in the same right-hand column, with a 54 logical px vertical gap (674 - 620). The mitigation for now is that gap plus End's red-tinted style. Whether End needs a confirm step is left to the human playtest.

## Layout

The mansion fills the full 960 px width, so there was no free void to the right. The logical canvas is now 1092x740. `SIDE_PANEL` (132 px wide) in `presentation.ts` is a column to the right of the rooms. It holds Pause (top), Take over (below it) and End (bottom). Mute, Scare and Release, the Fled counter and the Dawn clock keep their HUD row, now right-aligned to the wider canvas. Clicks in the panel are ignored by the ghost-move handler (`isPlayfieldPoint`). The computer badge and banner stay centred on the mansion (x = 480), clear of the panel. Pause, Take over and End use the shared `createButton` (normal, hover and pressed states). Side buttons sit above the pause dim, so Pause/Resume and End stay usable while paused.

The wider canvas scales slightly smaller under Scale.FIT. At 700x1000 buttons are about 21 px tall on screen.

## Results

- `npm test`: 225 passing in 24 files (was 214 in 23). The new `tests/game/sideControls.test.ts` checks the layout of all buttons, clock and Fled (no overlap or clipping), 5 vs 6 visible buttons, and the Pause and Take over decisions.
- `npm run build`: clean.
- `scripts/final-touches-verify.mjs` now covers 1280x720, 1600x900, 1920x1080 and 700x1000. In both modes it checks on-screen bounding boxes (inside the viewport, no overlap), and with real mouse clicks checks Take over, Pause, Resume and End. It also covers End during a live demo, and no page or console errors. All checks pass.
- Playtest scripts (`playtest.mjs`, `playtest-computer.mjs`) were updated for the 1092-wide canvas.
- Screenshots: `docs/hud-buttons/{1280x720,1600x900}-{user,demo}.png`, `{1280x720,1600x900}-{user,demo}-paused-hud.png` (paused, Resume (P)), plus `700x1000-user.png`. Check results are in `verify-summary.json`.
- Playtests rerun on the dev server: `playtest.mjs win` (win then second night), `playtest.mjs lose` (lose then second night) and `playtest-computer.mjs` (demo wins, badge kept to the end, no errors) all pass. Tracked playtest evidence was restored afterwards.
