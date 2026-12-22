# Test evidence

The recorded numbers from the last full run at the shipped constants. Re-run `node run-all.mjs` from `tests/` to reproduce; the full command list and what each script covers are in [TESTING.md](TESTING.md).

## Suite

| script | result |
| --- | --- |
| `verify.mjs` | PASS 14, FAIL 0 |
| `features.mjs` | PASS 10, FAIL 0 |
| `moth.mjs` | PASS 5, FAIL 0 |
| `seal.mjs` | PASS 5, FAIL 0 |
| `record.mjs` | PASS 12, FAIL 0 |
| `audio.mjs` | PASS 6, FAIL 0 |
| `a11y.mjs` | PASS 19, FAIL 0 |
| `fuzz.mjs` | PASS 6, FAIL 0 — 2,000 inputs, 0 exceptions, 0 invariant breaks |
| `fuzz1.mjs` | 2,000 inputs, 0 exceptions, 0 invariant breaks (9 wins, 57 deaths triggered) |
| `final.mjs` | keyboard-only, seed 10: won, floor 6, turn 81, hp 4 |
| `baseline.mjs` | light recompute **0.8–1.1 ms**, rAF median **16.7 ms**, 0 errors |
| `keys.mjs`, `listen.mjs`, `anim2.mjs` | pass, 0 page errors |
| `run-all.mjs` | **16/16 scripts passed** |

## Balance (200 seeds, `tests/balance_200.json`)

| bot | win rate | median win | flasks per win | deaths by floor |
| --- | --- | --- | --- | --- |
| naive | 8.0% | 83 | 2.9 | 3: 34 · 4: 52 · 5: 98 |
| explorer | 30.0% | 152 | 7.5 | 1: 2 · 2: 16 · 3: 34 · 4: 40 · 5: 48 |
| planner | 62.5% | 111 | 5.1 | 2: 5 · 3: 19 · 4: 18 · 5: 33 |

Window 500-turn leak bound: embers ≤ 62 (cap 70), fx decaying by `t > 0`, dust by `age < max`. Size **97,430 bytes**.

## What was not tested

- Browsers other than the Playwright Chromium build.
- Audio by ear on a real device — the cues were proven to render non-zero offline and to build a live graph, not judged for pleasantness.
- Human win rate; all balance numbers come from bots.
