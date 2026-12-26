# Changelog

## Touch pad

- The on-screen pad shows on a coarse pointer only. A narrow mouse window keeps the keyboard layout and a larger board.

## The Iron Deep

- Floor five’s walkable tiles are iron grating. The hatch stays a darker plate with the price on it.
- Paying the door records the win at once, shows the plates opening, then the result card. Reduced motion skips the wait.

## First light

- Start and Daily are visible without scrolling. Optional Field notes hold the longer guide.
- The map fits the visible height and keeps the message strip and touch controls in reach. Short landscape screens put the opening and result cards beside the map.
- Keyboard focus moves into the game on start and to Retry on a result. Hood and Sound announce their state; Copy result keeps its label and gives persistent feedback.

## The Cistern

- Floor three has shallow water, dry passages, reflections and ripples. Walking through water costs the same as walking over stone.
- Listening can give the first passage direction toward a concealed creature. Water carries footsteps farther, walls block sound, and text cues work on mute.
- The new browser checks confirm that shadows hide ripples and reduced motion keeps the water still.

## Fairness and replay

- Four-way strikes and no shared player/enemy cell. Measuring the same legal inputs the player has replaces the old bot baseline.
- Sprites and turn-based exploration share the light’s wall and pillar occlusion. Cosmetic flicker and movement no longer write map memory.
- Normal starts generate a real run; same-seed retry, keyboard Daily and mute work consistently.
- The sealed hatch leaves short players on the approach tile. Pickup text and the win HUD show actual fuel.

The entries below describe the original release, not the current balance evidence.

What got added, in order, and what was rejected. Git history has the commits; this is the shape of the work.

## 1.0.0 — the finished game

- **Light engine.** Exact grid-DDA shadowcasting polygon with a warmth-tinted radial falloff; pillars in most rooms that throw shadow wedges; a cold slate remembered-map layer; layered-noise flame sway; a radius that eases over 260 ms; dust motes only in lit air.
- **Four creatures.** Walker (hunts light), stalker (flees it, strikes from dark), pale thing (freezes in light, two strides in dark, 2 damage), and the **moth** — it flies to an open lantern and drinks 8 oil, ignores the player, and loses the lantern entirely when it is hooded. Distinct silhouettes and per-type proximity cues.
- **The last door.** Floor 5's stair is a riveted iron hatch with `20` cut into the plate. It drinks 20 oil; short of it, the message says exactly how short and the turn is spent.
- **Sound.** Per-floor drone (48 → 36 Hz, a fifth added deep down), five footstep timbres, proximity cues that rise in three bands, a deepening heartbeat, hood/unhood, seal, title click. Mute never opens an AudioContext.
- **The record.** `lantern.v1` in localStorage: best run, last ten runs, daily seed, share line with clipboard fallback.
- **Feel.** Fixed title tableau, a 480 ms held reddening death frame before the panel, pickup arcs, floor-descend card, stat chips, reduced motion in canvas.
- **Accessibility & touch.** Landscape phone grid, safe-area insets, 48 px targets, focus rings, hollow health pips, `aria-live`, canvas aria-label.
- **Balance.** 200-seed sweeps: start 50, descend raises to 22, flask +22, seal 20, hood burn gap 1/6, walkers every other round, 2 + floor/2 flasks. Naive 8.0 / explorer 30.0 / planner 62.5 against targets of <10 / 25–45 / 55–70.

## Rejected along the way

- Pixel-marching raycast at 0.45 px steps for the light — 4.16 ms/frame against a 2 ms budget; DDA is exact and ~4× faster.
- Drawing the sealed door as an overlay ring and number — it read as a floating UI badge. It is a hatch drawn into the floor.
- A moth that wounds the player — that duplicated the walker's question. Attacking the lantern made the hood a real choice.
- Stereo panning for creature cues — sparse, short cues; panning read as noise.
- A harsher hood burn (every 4 turns) — it hurt the careful bot more than the careless one at the tested rules.
- One flask per floor — planner collapsed to 48%, naive to 2.5%.
