# Test evidence

Run `cd tests && npm ci && npm test` on the current checkout with Playwright Chromium installed. Local verification used the lockfile and Chromium on Linux ARM64.

| Check | Result |
| --- | --- |
| Full suite | 19/19 scripts passed |
| Start and play layout | 57 checks across seven viewport sizes, including a real touch swipe, arrival in the Cistern, keyboard disclosure, held Enter across death, and clipboard readback |
| Fairness regressions | 13 failures reproduced in the original build; all 17 checks pass, including the opposing-corner regression |
| Sealed hatch | Closed hatch spends a turn and leaves the player outside; exact payment wins |
| Keyboard replay | Seed 10 reaches the win screen on turn 85 with 4 health and 1 oil; the HUD also reads 1 oil |
| Random-input fuzzers | Both passed, 2,000 inputs per script |
| Cistern | 17 browser checks; seed 10 Cistern measured a 16.7 ms median frame interval in local Chromium |
| Light recompute | 0.39 ms on one local run of the light-field probe; not a device benchmark |
| Delivery | 105,888-byte `index.html`, no runtime dependencies |

For the revised interface: entry actions are visible at 320×568, 390×844, 568×320, 844×390, 844×521, 1024×600 and 1280×800. Start and Daily enter their respective runs; Field notes opens with Enter and closes with Escape. The pad's Listen, Hood and Sound controls were exercised, as were swipe, Retry, New seed and Copy result. The parchment, amber action, record text and focus/secondary control boundaries meet the measured text and non-text contrast minima in the revised panel. Nothing in this is a cross-browser conformance claim.

The [current balance baseline](BALANCE.md) covers 200 seeds per bot. Every bot action passes the four-way move guard and the sweep checks for enemy/player overlap.

No human win-rate study, cross-browser compatibility claim, or physical phone test. Audio tests check the generated signals, not listening comfort.
