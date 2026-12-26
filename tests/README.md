# Lantern QA

Nineteen Playwright scripts drive `../index.html` over `file://`. No mocks, no fixtures: they press keys, tap buttons, and read `G` back through the page.

```sh
npm ci
npx playwright install chromium
node run-all.mjs          # full suite, exits non-zero on a failure or a page error
node run-all.mjs --quick  # skip the two fuzzers and the 24-seed balance run
npm run shots             # rewrite docs/assets from the real game
npm run balance           # 200-seed sweep -> balance_200.json
```

`run-all.mjs` prints one line per script and a final `N/N scripts passed`.

| script | proves |
| --- | --- |
| `smoke.mjs` | loads, a full set of keys runs without a page error |
| `verify.mjs` | 14 rules: start, move, fuel, oil, attack, wall bump, stairs, lantern-out drain, win, death, restart, sound |
| `features.mjs` | 10: hood cost and radius, burn rates, pale freeze/dark, spawns, killer on death |
| `moth.mjs` | 5: drinks oil without hurting hp, hood hides the lantern, spawn counts, correct kill name |
| `seal.mjs` | 5: refuses under 20, says the price, pays exactly 20, 60 → 40, floors 1–4 free |
| `record.mjs` | 12: storage, daily seed, betterRun order, share copy, hostile storage |
| `audio.mjs` | 6: no AudioContext before a gesture, 20 cues render offline, drone depth, mute no-op, timbres |
| `a11y.mjs` | 21: two phone layouts, targets, tab order, focus, aria, reduced motion |
| `fuzz.mjs`, `fuzz1.mjs` | 2 × 2,000 random inputs, invariant checks, leak bound, restart resets |
| `balance.mjs` | the 200-seed three-bot sweep (override tunables with a JSON argument) |
| `keys.mjs`, `listen.mjs`, `anim2.mjs`, `final.mjs`, `baseline.mjs` | keys/wait/hood/reset, listen text, tween start, a keyboard win, frame timing |
| `cistern.mjs` | 17 checks: sound paths, water layout and movement, matched input, wake visibility and reduced motion |
| `entry.mjs` | 57 checks: first-screen controls, focus, seven viewports, touch swipes, held-key recovery and clipboard feedback |
| `finalshots.mjs` | writes the nine screenshots in `docs/assets/` |
| `hoodprobe.mjs`, `hoodprobe2.mjs` | hood-value sweeps (see docs/BALANCE.md) |

`harness.mjs` resolves the game relative to itself and imports `playwright` from `node_modules`; set `LANTERN_PLAYWRIGHT` or `LANTERN_CHROME` to override.
