# Design

## The specific things

- **One file, no dependencies.** `index.html` is the game: markup, CSS, one `<script>`, about 105 KB. No build step, no network, opens over `file://`. That constraint is why the game exists at all — it can be a tab.
- **One state object.** `G` holds everything the rules need; `newGame(seed)` rebuilds it; model functions (`generateFloor`, `tryMovePlayer`, `endTurn`, `computeLightField`) are pure enough to drive from the console. Seeded runs replay identically.
- **The light is the main character.** The lit region is a polygon traced by exact grid-DDA rays from the lantern to every nearby wall corner plus a circle sample ring, clipped and filled with a radial falloff tinted by a `warmth()` value (amber when full, steel-blue when hooded, grey when out). Walls and pillars throw hard shadows. A separate flat cold slate wash is drawn under seen-but-unlit cells: memory, not fog.
- **Three states of dark.** Unseen is black. Seen is cold, flat slate. Lit is warm with falloff. The whole map reads at a glance from those three values without a single label.

## Palette

```
--bg      #0b0a09   near-black, warm
--ink     #e8dcc6   parchment
--accent  #e3ad62   lantern amber
--soft    #a99f8c
--border  #2a241d
--bad     #c4553f   walker red
--good    #7fb069   stalker green
```

Creatures differ by **silhouette** as well as colour: walker is low and wide with arms out, stalker is a tall thin green column, the pale thing is a tall pale oval, the moth is a wide two-winged shape that beats slowly. Empty health pips are hollow rather than just greyer.

## Motion

- Every entity tweens between cells (`ox, oy, ot` + `visPos`, 105 ms ease-out); the player 150 ms. The light pool is computed from the **interpolated** centre so the room glides with the sprite.
- Strikes lunge (a sine bump along the attack vector), kills burst, hits flash red, the floor fades in on descend, panels rise from 8 px.
- Flame sway is three layers of value noise (620 / 170 / 95 ms) and the radius eases to its new value over 260 ms.
- A death holds the last frame for 480 ms: the room reddens and darkens while still visible, then the panel rises.
- `prefers-reduced-motion: reduce` removes CSS animation, canvas shake, flicker and the radius stutter.

## Sound

Procedural WebAudio only. `ensureAudio()` opens an `AudioContext` on the first gesture; **mute never opens one at all**. Per floor: a low drone (48 Hz at the top down to 36 Hz at the bottom, a fifth added from the midpoint, slow detune LFOs), five footstep timbres. Per creature: a proximity cue distinct by type that only sounds when the creature crosses into a closer band. Heartbeat deepens as oil falls. A low `seal` for the last door. All 20 cues render non-zero through `OfflineAudioContext`.

## Water and listening

The Cistern adds a deterministic layer of water to generated rooms without modifying the collision map. Muted blue-green separates shallow water from the dry stone, shoreline bands show its edge, and broken amber streaks tie the reflection to the lantern. A cached path clips reflections and footstep rings to water. Both are drawn under the regular shadow mask; a dark room cannot show them. Reduced motion keeps still reflections and skips wakes.

Listening searches a small number of walkable tiles, independent of the rendered frame. The player gets a passage direction and text, not an enemy marker. Water extends the sound range, not the reach of the lantern or the movement of enemies. The wet step and distant water cues are procedural sound effects.

## Discovery and motion

Turn resolution records explored cells using the lantern’s grid position and unflickered reach. The renderer uses the same ray and falloff from the interpolated position so shadows move smoothly without a frame revealing extra cells permanently. Corner rays extend past each visible edge so the hard shadow comes from walls, not from an arbitrary ray length.

## First-light layout

A quiet entry for first-time and returning roguelike players: amber on stone, with balanced energy, a consistent flow that splits on short landscape screens, and restrained motion (2 / 2 / 2). The lit title room is the image; Start is the accent. The rules sit under Field notes so players can enter immediately or read at their own pace.

The parchment and amber keep interface text legible against dark surfaces. Existing monospace text stays compact and keeps seed and fuel digits aligned. On touch portrait screens the map takes the height left after laying out the status text and controls, so even a longer arrival message does not push the pad down. Other play layouts cap board height at the visible viewport. On short landscape screens, the title or result panel takes the side column that would otherwise hold the pad. The panel can scroll; the actions sit before the longer reading. All of this is CSS and native controls, not a second screenset.

## Accessibility

- Message strip is `aria-live="polite"`; health and lantern carry `role="img"` with labels; the canvas `aria-label` is rewritten every render with floor, turn, health, oil, stair proximity and adjacent creatures.
- Focus-visible outlines on every button; the overlay exposes its buttons to Tab.
- 44–48 px touch targets under a coarse pointer; landscape phone gets its own grid layout; safe-area insets on the page.
- The game is playable keyboard-only, which is how the `final` test wins it.

## What was rejected (and why)

- A pixel-marching raycast (0.45 px steps) for the light: 4.16 ms/frame against a 2 ms budget — DDA is exact and ~4× faster.
- Drawing the sealed door as an overlay ring and number: read as a floating UI badge; it is now a riveted hatch drawn into the floor itself.
- A damage-dealing moth: it duplicated the walker's question. Attacking the lantern instead makes the hood a real choice.
- Stereo panning by creature direction: the cues are sparse and short; panning read as noise. Mono, distinct by pitch and timbre.
- Redrawing the title art: the title uses a fixed seed of the real game, with the card anchored low over a gradient. It looks like the game because it is the game.
