# Testing

Twenty Playwright scripts drive the real file over `file://`. No mocks: the tests press keys, tap buttons and read `G` back through the page.

## Setup

```sh
cd tests
npm ci                    # playwright 1.65.1
npx playwright install chromium
```

The harness (`tests/harness.mjs`) resolves `index.html` relative to itself and imports `playwright` from `node_modules`; set `LANTERN_PLAYWRIGHT` or `LANTERN_CHROME` to override. Under root, Chromium is launched with `--no-sandbox`.

## Run

```sh
node run-all.mjs           # full suite, exits non-zero on any failure or page error
node run-all.mjs --quick   # skip the two fuzzers and the 24-seed balance run
npm test                   # same as run-all
npm run shots              # rewrite docs/assets from the real game
npm run balance            # 200-seed sweep -> balance_200.json
```

`run-all.mjs` prints one line per script (`ok` / `FAIL`, ms, the FAIL count or perf line) and a final `N/N scripts passed`.

## What each script proves

| script | proves |
| --- | --- |
| `smoke.mjs` | the file loads and a full set of keys runs without a page error |
| `verify.mjs` | 14 rules: start, move, fuel, oil gain, attack, wall bump, stairs, lantern-out drain, win, death, restart, sound |
| `features.mjs` | 10: hood costs a turn and shrinks the radius, burn rates, pale freeze/dark movement, spawn counts, killer on the death screen |
| `moth.mjs` | 5: the moth drinks oil without hurting hp, hood hides the lantern, an open lantern is found, spawns f4=1 / f5=2, one-hit kill names the right creature |
| `seal.mjs` | 5: under 20 refuses and says the price, exactly 20 pays and wins, 60 → 40, dry is refused, floors 1–4 stay free |
| `iron.mjs` | floor five paints colder grating, the hatch stays darker, payment wins immediately, and the card waits unless motion is reduced |
| `record.mjs` | 12: fresh storage, stable daily seed, death recorded, reload persists, betterRun order, share line copies, missing/hostile storage degrades silently |
| `audio.mjs` | 6: no AudioContext before the first gesture, all 20 cues render non-zero offline, drone pitch drops with depth, mute is a true no-op, 5 step timbres, 4 proximity cues |
| `a11y.mjs` | 21: 390×844 and 844×390 layouts, 48 px targets, pad tap advances a turn, Enter and Space activate Sound, tab order + focus outline, aria-live, canvas label, reduced motion |
| `entry.mjs` | 57 checks across seven viewport sizes: title buttons, keyboard notes, touch gestures, restart, Daily, mute, hood and clipboard |
| `keys.mjs` | arrows + wasd + wait + hood + r + Enter, with no double-fire |
| `listen.mjs` | the `.` listen text, near and far |
| `cistern.mjs` | water layout, keyboard and touch listening, sound range, concealed targets, damage priority, reflection/ripple clipping and reduced motion |
| `anim2.mjs` | a real keydown starts the tween (slide origin set between cells) |
| `final.mjs` | replays actual arrow keys on seed 10 and asserts a win and the post-payment oil in the HUD |
| `fairness.mjs` | checks same-seed replay, native keyboard Daily, mute, legal contact, blocked retreat, stable map memory and fuel feedback |
| `baseline.mjs` | light recompute time and rAF pacing |
| `fuzz.mjs` | 2,000 random inputs × screens with invariant checks after each; 500-turn leak bound; restart resets |
| `fuzz1.mjs` | a second independent 2,000-input fuzz that also forces deaths and wins |
| `balance.mjs` | the 200-seed three-bot sweep; pass a config JSON to override tunables |

`finalshots.mjs` writes screenshots. The legacy hood probes use the historical policy; use `balance.mjs` for the current action and collision checks.

## Invariants the fuzzers check

hp 0–8, oil 0–60, player on a floor tile inside the map, at most one entity per cell, no enemy inside a wall, the exit reachable from the player through floor alone, floor 1–5, turn not NaN.
