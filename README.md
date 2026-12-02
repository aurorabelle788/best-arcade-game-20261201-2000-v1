# Emberwing

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/aurorabelle788/best-arcade-game-20261201-2000-v1/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/aurorabelle788/best-arcade-game-20261201-2000-v1/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

**Emberwing** — a lantern-moth arcade game, built for the [best arcade game bounty](https://make.fun/bounty/best-arcade-game-20261201-2000) on make.fun.

You are a little lantern moth flying through a cinder storm. Your moth fires
light bolts on its own — you steer, dodge and graze. Cinder wisps drift down
in readable patterns (drifters, weavers, splitters, charging dashers); popping
one drops golden embers worth points. Kills chained within a few seconds build
a combo multiplier. A wisp that passes close without touching you is a graze:
bonus points and Lumen for your meter. Fill the meter and spend it on FLARE,
a screen-clearing burst. Every fifth wave the Storm Herald arrives with its
ring of ember sparks. Three lives, then the dark.

## How to play

- **Move:** WASD / arrow keys, or hold the mouse — the moth follows your pointer.
- **Fire:** automatic. Your moth never stops shooting.
- **FLARE:** Space, Shift or X when the Lumen meter (bottom centre) is full.
- **Pause:** P or Esc. **Mute:** M. **Restart after game over:** R or click.
- **Score:** top centre. **Wave:** top left. **Lives:** top right, as little moths.

## Rules of the game

- One touch from a wisp or an ember spark costs a life and names what hit you.
- Embers drift down and lean toward the moth when it comes close — catching
  them is the safe money; grazing wisps is the risky money.
- Wave-clear bonuses grow with the wave number; the Herald pays 1,000 points.

## Play it

No build step, no network: open `game/index.html` from any static server.

```sh
node serve.ts   # then open http://localhost:8080
```

## Layout

- `main.ts` — the entrypoint: copies `game/` and `screenshots/` to `/output`
  and writes `dossier.json` with the vendored make.fun library.
- `game/index.html` + `game/style.css` — the page and its frame.
- `game/src/` — the game's own source, one job per file:
  `config.js` (tuning), `random.js` (seeded RNG), `audio.js` (synthesized
  sounds and music), `input.js` (keyboard/mouse), `player.js` (the moth),
  `wisps.js` (enemies and the Herald), `embers.js` (pickups and particles),
  `waves.js` (the wave director), `collide.js` (collisions and scoring),
  `render.js` (all drawing and screens), `shots.js` (screenshot scenes),
  `main.js` (boot, loop and state machine).
- `screenshots/` — real renders of the game's own code.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.

## License

MIT — see [LICENSE](LICENSE).
