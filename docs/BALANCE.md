# Balance

The figures below come from the shipped model with drawing and audio disabled. Exploration updates on turns, so the bots and the browser see the same tile memory. The bots use the same four movement directions as the player, and the harness asserts that enemies never share the player’s tile.

## Constants

| Name | Value | Meaning |
| --- | --- | --- |
| `OIL_START` | 50 | Opening fuel (cap 60) |
| `FLOOR_REFILL` | 22 | Minimum fuel after descending; never lowers fuel |
| `OIL_GAIN` | 22 | Maximum gain from a flask |
| `SEAL_COST` | 20 | Fuel spent opening the last hatch |
| `BURN_OPEN` | 6 | The open lantern spends one extra measure every six turns |
| `WALKER_CADENCE` | 2 | Turns between walker steps |
| `OIL_PER_FLOOR_BASE` / `_DIV` | 2 / 2 | Flasks per floor: base + floor(depth / divisor) |

## What the bots do

- **Beeline:** reads the full map, follows the shortest path to the stairs and attacks adjacent creatures. Never detours for oil or uses the hood.
- **Explorer:** follows the frontier of seen tiles, detours for seen oil below 26, and takes the stairs once seen. Its pathfinder still reads the full map. Never uses the hood.
- **Planner:** reads the full map, uses the hood when fuel is tight and creatures are distant, and detours for oil to pay the seal.

## Current baseline

`cd tests && node balance.mjs 200 balance_200.json` runs seeds 1–200 for each policy.

| Policy | Wins | Win rate | Incomplete | Median turns on wins | Flasks picked up per win |
| --- | ---: | ---: | ---: | ---: | ---: |
| Beeline | 33 | 16.5% | 34 | 81 | 2.94 |
| Explorer | 28 | 14% | 13 | 208 | 10.21 |
| Planner | 105 | 52.5% | 0 | 110 | 5.19 |

Incomplete means the policy stopped without winning or dying. It counts as a non-win but not as a death. The game's fuel values did not change in this pass. The Cistern's follow-up sweep returned identical results for every seed and policy; the existing bots don't use the new hints to choose their paths.

The original release documented 8%, 30%, and 62.5%. Those figures allowed the bots to strike diagonally, an action the player cannot take, and the explorer could benefit from tiles incorrectly revealed through walls. Treat the older hood and economy sweeps as historical, not calibration for this build. A separate check on the old build with legal inputs put the planner at 22%.

This is a repeatable baseline, not a human difficulty estimate. The planner does better than the beeline; the explorer spends a lot more turns on a win. Neither result tells us how often a new player discovers the stairs or trusts the hood.
