# Lantern

**One light in the dark.** A turn-based roguelike in a single HTML file: one lantern, one grid, five floors, and things that move when you can't see them.

[![MIT license](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![No dependencies](https://img.shields.io/badge/dependencies-0-brightgreen.svg)](index.html)
[![Single file](https://img.shields.io/badge/source-1%20file-000000.svg)](index.html)
[![Playwright tests](https://img.shields.io/badge/tests-16%20scripts-45ba6e.svg)](docs/TESTING.md)

**[Documentation](docs/README.md)** · [How to play](docs/GAMEPLAY.md) · [Design](docs/DESIGN.md) · [Testing](docs/TESTING.md) · [Balance record](docs/BALANCE.md)

![The Lantern title screen: a lit room above the card, the dark everywhere else](docs/assets/title.png)

## What it does

- **Carry one lantern down five floors.** Every turn burns a measure of oil, and the light's reach shrinks as the oil runs low. When it runs out, the dark closes in and takes a wound every other turn.
- **Learn three creatures, one per floor.** A walker hunts the light; a stalker keeps to the dark and strikes when the light can't find it; a pale thing is stone in the light and takes two strides a round in the dark. On floor four you meet the **moth**, which wants the flame and not you.
- **Draw the hood.** A small, cold light that burns slower and lets the dark come closer, and the only thing that hides the lantern from a moth. Knowing when to hood is a timing decision, not a free saving.
- **Pay the last door.** Floor five's stair is sealed in iron; it drinks 20 measures of oil to open. Reach it full and you walk out. Reach it dry and you have one flask left to decide about.
- **Listen.** `.` waits and tells you which way the stair wind comes from when it's near. You can also just count.
- **Read the record.** Best run and the last ten runs live in `localStorage` under `lantern.v1`; the daily seed is derived from today's date; win and death screens copy a one-line result.

## How it works

```
index.html
  ├─ light: DDA shadowcasting polygon + radial falloff mask
  │        (walls and pillars throw hard shadows; seen tiles stay as cold slate)
  ├─ model: 15×20 grid, 5 floors, seeded RNG, pure G state, newGame(seed)
  ├─ draw:  2D canvas, tweened sprites, particles, offscreen scene + mask canvases
  ├─ sound: procedural WebAudio only (no files); floor drone, footsteps, cues
  └─ UI:    HTML HUD + overlays; title / floor card / win / death
```

The whole game is that one file. It opens over `file://` with no server and no network.

## Run it

Open [`index.html`](index.html) in a browser. That's it.

| Key | Does |
| --- | --- |
| `wasd` / arrows | move one cell, one turn |
| `.` or space | wait a turn, listen for the stair |
| `h` | draw / raise the hood |
| `r` | new run |
| `m` | sound on / off |
| `Enter` | begin, or confirm the focused button |

On a phone the same game shows a D-pad, HOOD and SOUND buttons; swipe the map to move.

## Verified

Everything here was run, not asserted. The QA suite is 16 Playwright scripts against `file://` — see [docs/TESTING.md](docs/TESTING.md) for the command list and [docs/TEST_EVIDENCE.md](docs/TEST_EVIDENCE.md) for the measured output.

| check | result |
| --- | --- |
| rule checks (`verify`, `features`, `seal`, `moth`) | 14 + 10 + 5 + 5, 0 failures |
| record / audio / accessibility | 12 + 6 + 19 checks, 0 failures |
| keyboard-only run, seed 10 | wins at turn 81 |
| random input fuzz, 2 × 2,000 inputs | 0 exceptions, 0 invariant breaks |
| 500-turn leak bound, restart resets | bounded; all visual caches reset |
| frame budget | light recompute **0.8–1.1 ms**, rAF median **16.7 ms** |
| size | **97.4 KB**, no dependencies |

Limits, in the same breath: the balance numbers are bot numbers, not human numbers, and the bots don't feel the hood. Sound was verified against an offline render and the live graph, not by ear in every browser. The record is per-origin `localStorage`; clear the site data and it's gone. There is no save mid-run, no gamepad support, and no i18n.

## Mobile

Portrait at 390×844: 48 px D-pad, no horizontal overflow, tap-wait advances the turn, start button 48 px. Landscape at 844×390: map on the left at viewport height, pad beside it, message line below, nothing clipped. Safe-area insets respected, `viewport-fit=cover`. Screenshots: [docs/assets/mobile.png](docs/assets/mobile.png).

## Documentation

| Document | Answers |
| --- | --- |
| [docs/GAMEPLAY.md](docs/GAMEPLAY.md) | the rules, the four creatures, the hood, the seal — in one place |
| [docs/DESIGN.md](docs/DESIGN.md) | light engine, palette, motion, sound, accessibility intent |
| [docs/BALANCE.md](docs/BALANCE.md) | constants, the three bots, the sweeps and the plateau |
| [docs/TESTING.md](docs/TESTING.md) | how to run the suite, what each script proves |
| [docs/TEST_EVIDENCE.md](docs/TEST_EVIDENCE.md) | the recorded numbers from the last full run |
| [docs/CHANGELOG.md](docs/CHANGELOG.md) | what got added, in order, and what was rejected |
| [docs/assets/](docs/assets/) | the nine screenshots used here |

## Limits

- The balance is a plateau, not a point: refill 21 makes it tighter, refill 23 looser. The shipped point has headroom on all three bands.
- The hood is a skill move. A bot that hoods on a deliberate rule gains points; a bot that spams it loses them. Whether it feels good in the hand is not something a bot can say.
- Floor one is deliberately quiet; a run is 8–12 minutes.
- One file, so no modules, no build, no assets. Editing means editing `index.html` and re-running the suite.

## Security status

No secrets: no keys, no network, no storage beyond `lantern.v1` in `localStorage`, all wrapped in try/catch. The 2026-11 GitHub account incident that touched other repositories is recorded in [SECURITY.md](SECURITY.md); this repository has no tokens, workflows with secrets or deployment targets. Please report issues as described there.

## License

[MIT](LICENSE) — built by [Alfani Fathurrahman](https://github.com/notsalter).
