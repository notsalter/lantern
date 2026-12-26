# Gameplay

One sentence: **carry the lantern down five floors and pay the last door 20 oil before your oil runs dry.**

## The turn

Move one cell north, south, east or west. A wall bump is free. Walking, striking, listening, using the hood and trying a sealed hatch without the price each spend a turn. Enemies can strike from the four neighboring cells, not the diagonals.

At the start of a run the lantern holds **50**. Every turn burns 1, and an open (unhooded) lantern burns one extra measure **every 6 turns**. Reaching a new floor raises the lantern to **22** if it is below that; it never lowers it. A flask of oil adds **22** (cap 60).

When the oil reaches 0 the lantern goes out: the light is a tiny cold ember of 2.3 cells and the dark takes **1 hp every other turn** until you find oil. The run starts with 8 hp.

## The light

- Reach is a function of oil and hood state: about **4.6 cells** at empty to **8** at full, **3.2** hooded, **2.3** when out.
- Light is blocked by walls and pillars, so corners and columns throw hard shadow wedges.
- A tile you have seen stays visible as cold slate. This is map memory, not live light: a remembered tile can still hide a creature.
- Below 10 oil the reach stutters and the pips in the HUD pulse.

## The four creatures

| Creature | In light | In dark | Wounds | First floor |
| --- | --- | --- | --- | --- |
| **Walker** | hunts the light, steps every other round | same | 1 | 1 |
| **Stalker** | backs away from the lantern; stops if boxed in | closes in, strikes only from the dark | 1 | 2 |
| **Pale thing** | frozen solid while lit | two strides per round | 2 | 3 |
| **Moth** | flies to an open lantern and drinks 8 oil, then rests 3 turns | blind, wanders | none — it never hurts you | 4 |

- On floor 1 the only creature is the walker; floor 2 adds stalkers, floor 3 pale things, floor 4 the first moth, floor 5 a second moth. The floor card tells you what is new.
- Walk into a creature to strike it. Every creature goes down in one hit — including the pale thing.
- The moth only cares about the flame. **The hood hides the lantern from it**: hooded, it loses the light and wanders. That leaves three answers — hood it, kill it, or outrun it — and none of them is always right.
- A creature that comes close announces itself: a sound cue per type that rises in three bands, and one line on the message strip ("Something moves in the dark.", "A moth flutters near the light.").

## The Cistern

The rooms on floor three hold shallow water; the connecting passages and stair landing are dry. Walk or fight as usual. The surface takes the lantern's reflection, and a footstep leaves a wake where there is light to see it.

Press `.` or use the center of the touch pad to listen. The nearest audible concealed creature gives you the direction of the first passage the sound comes through, not its tile or identity. Sound reaches up to five floor steps over stone and eight from a creature wading through water. Solid walls block it unless there is a passage around them. The stair still has its own hint, and the text works on mute. A hit or urgent fuel warning takes precedence.

![The lantern and a trail of ripples in a flooded room on floor three](assets/cistern.png)

## The hood

`h` draws the hood: the reach drops to 3.2 cells, the light turns steel-blue and cold, and the burn drops to the base 1 per turn. It is not a free saving — the cone of vision is what keeps you alive — so use it when you can afford to see less. See [BALANCE.md](BALANCE.md) for the planner’s policy.

## The stairs and the last door

- Each floor has one stair, placed in the farthest room from your start. Walking onto it descends and raises the lantern to at least 22.
- `.` listens: within a taxicab distance of 7 cells, the message names a direction and a rough distance ("The stair wind comes from the north, close.").
- **Floor 5 is the Iron Deep.** The floor is grating, colder than the stone above, and the stair is a darker hatch with `20` on the plate. Paying opens the plates, then the result card. Reduced motion skips that wait. Short of the price, you stay beside the hatch and spend a turn.

Remaining oil at the win is shown on the win screen; the run's stats (turns, kills, oil) are kept in the record.

## Replay a seed

**Light the lantern** on a fresh load starts a new seed. **Field notes** explains the controls and creatures without starting a run; the room behind the title is only scenery. **Daily** uses the date’s seed. **Try again** and **Play again** replay the same seed; **New seed** and `R` prepare a fresh one. The sound setting stays as you left it while the page is open.

## The record

`localStorage` key `lantern.v1` holds the best run and the last ten runs; reads and writes are wrapped in try/catch so a browser that refuses storage degrades silently. A run is better if it won, then if it went deeper, then if it was faster. The title screen shows the daily seed (derived from the local date) and the best run; the death and win screens show "New best" or the best beside you. "Copy result" copies one plain-text line.
