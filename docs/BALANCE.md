# Balance

The constants (top of `index.html`), the three bots, and what the sweeps said. Every number below was measured with `tests/balance.mjs` — the real model, DOM stubbed for speed but the light field still computed so `G.seen` behaves like the game.

## Constants

| name | value | meaning |
| --- | --- | --- |
| `OIL_START` | 50 | oil in the lantern at the start of a run (cap 60) |
| `FLOOR_REFILL` | 22 | descending **raises** the lantern to this if below; never lowers |
| `OIL_GAIN` | 22 | oil one flask gives |
| `SEAL_COST` | 20 | oil floor 5's stair drinks to open |
| `BURN_OPEN` | 6 | an open lantern burns one extra measure every N turns (hooded: base 1) |
| `WALKER_CADENCE` | 2 | rounds between walker steps |
| `OIL_PER_FLOOR_BASE` / `_DIV` | 2 / 2 | flasks on a floor = base + floor(floorNo / div) |

## The bots

- **naive** — BFS straight to the stair, attacks what's adjacent, never hoods, never detours for oil. If it reaches the sealed door short, it stands there and waits for the dark.
- **explorer** — walks toward the frontier, picks up oil it has seen when under 26, goes for the stair once it has seen it. Never hoods.
- **planner** — knows the map; hoods on a deliberate rule (draw when oil ≤ 28 or on floor 4+, nothing within 6; raise when something is within 4); hunts flasks when under 30 or short at the seal; refuses to step on the hatch without 21.

## Final (200 seeds, `tests/balance_200.json`)

| bot | win rate | target | median win | flasks per win |
| --- | --- | --- | --- | --- |
| naive | **8.0%** | <10% | 83 turns | 2.9 |
| explorer | **30.0%** | 25–45% | 152 turns | 7.5 |
| planner | **62.5%** | 55–70% | 111 turns | 5.1 |

- Floor-1 deaths 0–1.4% of losses. Deaths spread: naive 34/52/98 across floors 3/4/5; explorer 2/16/34/40/48; planner 0/5/19/18/33.
- The dominant death is the lantern gutters out (naive 48%, explorer 59%, planner 66% of losses).

## The sweeps behind it

- The old economy (start 60, full 60 refill each floor, flask +18) let the beeline win **83%**: oil never bit a straight line. `FLOOR_REFILL` was the dominant lever; as a *floor* rather than a top-up at 20–24 the naive bot moved to 9–13% and deaths spread across floors 3–5.
- Neighbours of the shipped point (200 seeds): refill 23 → 9.5 / 30.5 / 57.5; refill 22 + seal 22 → 4.2 / 31.7 / 61.7; refill 23 + seal 22 → 6.5 / 30 / 58.5; refill 24 → naive 14.5. The targets are a plateau, not a point.
- **The hood**: `tests/hoodprobe2.mjs` swept four policies × three burn rates (100 seeds). At `BURN_OPEN 6` a deliberate hood policy beats never hooding by 5–9 points and hood-spam by 9 (66 vs 57), while at `BURN_OPEN 4` or 3 hooding loses under every rule. That is why the burn is 6 and the planner hoods on a rule.
- Rejected: a harsher burn as a lever (hurt the explorer more than the beeline); seal 30 (pushed all three bands down together); one flask per floor (planner 48%, naive 2.5% — too brutal).

## What the numbers do not say

They are bot numbers. Whether the hood feels good to draw by hand, whether floor 5 is tense or tedious, and whether a death after the door is fair are judgment calls that need a human at the keyboard.
