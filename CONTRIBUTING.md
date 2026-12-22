# Contributing to Lantern

Report bugs with the browser, viewport, the seed shown on the title screen, and what you expected vs. what happened. A seed plus a few moves is usually enough to reproduce anything in this game. Check existing issues first.

## The shape of the project

The whole game is `index.html` — one file, no dependencies, no build. `tests/` is a Playwright suite that drives the real file through `file://`. `docs/` holds the rules, design, balance and testing notes.

## Development

```sh
cd tests
npm ci
npx playwright install chromium
node run-all.mjs --quick   # rules, record, audio, a11y, keyboard run, perf
node run-all.mjs           # adds the two fuzzers and a 24-seed balance run
```

Before touching a rule, read [docs/GAMEPLAY.md](docs/GAMEPLAY.md) and [docs/BALANCE.md](docs/BALANCE.md). Before touching the light, sound or motion, read [docs/DESIGN.md](docs/DESIGN.md).

## For each behavior change

1. Add or update the check in the script that owns that behavior (`verify`, `features`, `seal`, `moth`, `record`, `audio`, `a11y`, `fuzz`), and watch it fail for the right reason before you implement.
2. Keep the deterministic core: state in `G`, `newGame(seed)`, a seeded run replays identically. No module syntax, no network, no assets — `file://` is the delivery format.
3. **Tune balance with the sweep, not by feel.** Run `node balance.mjs 200` and look at all three bots. A change that lifts one band out of its target needs a reason in the PR.
4. Do not weaken a test to get green. If a constant changed on purpose, update the assertion in the same commit and say why.
5. Keep the tests portable: no absolute paths. The harness resolves the game relative to itself.

## Before a pull request

Run `node run-all.mjs` (full, not `--quick`) and record the exact result. If the change is visual, run `node finalshots.mjs` and look at the images — a change that only looks good in the code is not done. State anything you could not test (another browser, a real phone, audio by ear) plainly in the PR.
