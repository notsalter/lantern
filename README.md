# Lantern

**One light in the dark.** A turn-based roguelike in a single HTML file. Carry the lantern down five floors and pay the last door before the oil runs out.

[![MIT license](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![No dependencies](https://img.shields.io/badge/dependencies-0-brightgreen.svg)](index.html)
[![Single file](https://img.shields.io/badge/source-1%20file-000000.svg)](index.html)
[![Playwright tests](https://img.shields.io/badge/tests-Playwright-45ba6e.svg)](docs/TESTING.md)

**[Play](index.html)** · [How to play](docs/GAMEPLAY.md) · [Design](docs/DESIGN.md) · [Documentation](docs/README.md)

![Lantern title screen with the two ways to start below the lit room](docs/assets/title.png)

## Play

Open [`index.html`](index.html). No install, no server, no network.

| Key | Does |
| --- | --- |
| arrows, `wasd` | move one cell |
| `.` | listen for the stairs and hidden footsteps |
| `h` | draw or raise the hood |
| `m` | sound |
| `r` | a new seed |

On a touch screen, use the pad or swipe the map. Start and Daily stay on the first screen. Field notes hold the longer guide.

![Floor five, iron grating and the sealed hatch](docs/assets/sealed-door.png)

## What you are carrying

One lantern. Every turn burns oil, and the light shrinks as the oil falls. Walkers hunt the light, stalkers keep to the dark, pale things freeze in it, and moths drink from an open flame. The hood hides the flame and burns slower. Floor three is shallow water. Floor five is iron, and the last door wants twenty measures.

The rules are in [How to play](docs/GAMEPLAY.md).

## Documentation

| | |
| --- | --- |
| [How to play](docs/GAMEPLAY.md) | rules, creatures, the hood, the last door |
| [Design](docs/DESIGN.md) | light, palette, sound, the floors that look different |
| [Testing](docs/TESTING.md) | how to run the suite |
| [Balance](docs/BALANCE.md) | the numbers the bots measured |
| [Security](SECURITY.md) | what the file does not do |

## License

[MIT](LICENSE) — [Alfani Fathurrahman](https://github.com/notsalter).
