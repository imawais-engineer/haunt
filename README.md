# Haunt: You Are the Ghost

**Haunt is a free reverse-horror browser game where you are the ghost.** Haunt a candlelit mansion and drive three investigators out before dawn. No install, no login.

[**Play now**](https://imawais-engineer.github.io/haunt/) · Kiroween 2026 Costume Contest entry

![Haunt title screen](docs/final-touches/1280x720-title.png)

## How to play

- One night lasts **300 seconds**. Empty the house before dawn or you lose.
- Three investigators search the mansion: the **Skeptic**, the **Medium** and the **Photographer**.
- Possess one of four objects (**chandelier, piano, mirror, painting**) and scare the investigators near it.
- Scares lower **sanity**. An investigator is **Rattled** at 70 or below, **Panicked** at 35 or below, and **flees** at 0.
- Scares cost **ectoplasm**. It refills only while you are not possessing anything.
- Chain scares: a second scare on a recently rattled investigator hits harder.

| Key | Action |
| --- | --- |
| WASD / arrows | Drift |
| E | Possess |
| Space | Scare |
| R | Release (restart on the end screen) |
| M | Mute |
| P / Esc | Pause |
| C | Computer Demo (the game plays itself) |

You can also click an object to possess it and click again to scare.

![Haunt HUD during a night](docs/final-touches/1280x720-hud.png)

## The Halloween theme

A candlelit haunted mansion, a sheet-ghost, flickering candlelight, scares, nervous investigators and the dawn as a deadline. The whole game is built for Halloween.

## What was built and how

- **Spec-first with Kiro.** Three specs in [`.kiro/specs/`](.kiro/specs/) (`scare-sanity-economy`, `investigator-ai`, `mansion-and-possession`) came before any game code.
- **Pure TypeScript core.** The rules live in [`src/core/`](src/core/) and import nothing from Phaser. Scenes only render what the core reports.
- **One balance table.** Every tuning number is in [`src/core/balance.ts`](src/core/balance.ts).
- **214 tests**, including property-based tests (Vitest and fast-check).
- **Built in 9 days** through PRs #1 to #13.
- **Computer Demo mode** plays a full night by itself using only keyboard and pointer input.

Stack: Phaser 4, TypeScript, Vite, hosted on GitHub Pages.

## Run it

Play live: <https://imawais-engineer.github.io/haunt/>

Run locally:

```sh
npm install
npm run dev     # dev server
npm test        # 214 tests
npm run build   # production build into dist/
```

Pushes to `main` run [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) (tests, build, deploy). More in [`docs/day7-deploy.md`](docs/day7-deploy.md).

## Links

- Play live: <https://imawais-engineer.github.io/haunt/>
- Source: <https://github.com/imawais-engineer/haunt>
- Devpost submission: _link added at submission_
- Kiroween 2026: <https://kiroween.devpost.com/>

## License

Released under the [MIT License](LICENSE). Copyright (c) 2026 Muhammad Awais.
