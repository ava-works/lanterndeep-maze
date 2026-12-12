# Lanterndeep

[![Make the best maze game](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![Rank](https://make.fun/badge/best-maze-game-20261212-1200/ava-works/lanterndeep-maze/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![Reward](https://make.fun/badge/best-maze-game-20261212-1200/ava-works/lanterndeep-maze/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)

Five sunken depths, one lantern, and a golden gate on every floor that
stays locked until you hold its sun-keys. Lanterndeep is a complete,
original maze game that plays offline in a desktop browser from its own
static files — no network, no libraries, no build step.

## How it plays

- **Find the sun-keys.** Each depth hides 1–3 keys in its dead ends. The
  exit gate is marked with a shaft of golden light and a compass in the
  sidebar, but it only opens once every key is in your hand — so the
  shortest route is rarely the right one.
- **Mind the oil.** Your lantern reveals the corridors around you and
  fills in the map, but it burns down as you walk. Lighting a brazier
  refills the oil and sets your checkpoint; dashing drinks oil fast;
  dimming the lantern (F) sips it at the cost of sight.
- **Dodge the wisps.** Violet sentries patrol fixed routes through the
  halls. A touch costs 6 seconds, 150 points, and your place — you wake
  at the last lit brazier.
- **Mark your wrong turns.** Fourteen chalk marks per depth (Space) turn
  dead ends into information instead of repeated mistakes.
- **The run is timed and counted.** Every depth shows its clock against
  par, your step count, score, keys, oil, and a map that fills as you
  explore. Clear all five depths for a keeper's grade.

## Controls

| Input | Action |
| --- | --- |
| WASD / arrow keys | Walk |
| Shift | Dash (burns oil) |
| Space | Drop a chalk mark |
| Click a lit corridor | Walk there along your explored map |
| F | Dim / brighten the lantern |
| R | Restart the depth |
| P / Esc | Pause |
| M | Mute |

## The five depths

1. The Sunken Vestibule — 19×13, one key, one wisp
2. Halls of the Drowned Bell — 21×15, two keys
3. The Mothlight Galleries — 23×15, three wisps
4. Vaults of the Ninth Tide — 25×17, three keys
5. The Lanterndeep Itself — 27×17, five wisps

Mazes are generated fresh each run (seeded, so a run can be shared with
`?seed=`), with loops cut through the perfect maze so there is always
more than one way home.

## Run it

Open `game/index.html` in a desktop browser, or serve the folder:

```sh
node serve.ts        # http://localhost:8080
```

`node main.ts` hands the entry in: it copies `game/` and `screenshots/`
to the output directory and writes `dossier.json`.

## Layout

- `game/src/config.js` — depths, palette and tuning
- `game/src/maze.js` — maze carving, loops, key/brazier/wisp placement
- `game/src/pathfind.js` — routes for click-to-walk, patrols, compass
- `game/src/render.js` — floors, walls, fog, minimap, HUD and screens
- `game/src/main.js` — the run: movement, oil, wisps, scoring
- `game/src/audio.js` — synthesized sound, no audio files
- `game/src/input.js` — keyboard and mouse intentions
- `game/src/shots.js` — deterministic screenshot scenes
