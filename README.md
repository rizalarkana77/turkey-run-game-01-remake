# Gobble Gauntlet — Breakout Before Breakfast

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/rizalarkana77/turkey-run-game-01-remake/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/rizalarkana77/turkey-run-game-01-remake/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

**Topics:** `makefun` · `game` · `javascript` · `html5` · `canvas` · `thanksgiving` · `turkey` · `runner`

You are the turkey. The farmer wants you for breakfast.

**Gobble Gauntlet** is a complete, original turkey escape game that plays
offline in a desktop browser from static files — no network requests, no
assets, no build step. It is a vertical three-lane sprint: run 900 m up
the screen from the Dawn Barnyard, across the Kitchen Floor, and down the
Forest Path to the Freedom Field gate, while the farmer chases you from
below with a pitchfork and a pocketful of carving knives.

## How to play

Open `game/index.html` in a desktop browser (Chrome works great) and press
**RUN FOR IT!**

| Control | Action |
| --- | --- |
| `←` / `→` (`A` / `D`) or click a lane | Change lane |
| `SPACE` / `↑` / `W` | Hop — clears low hazards (fences, rolling pins) |
| `↓` / `S` | Slide — ducks under tall hazards (hanging pots, oven doors, branches) |
| Click the turkey / `F` | Peck-toss corn backward at the farmer |
| `P` | Pause |
| `M` | Mute |
| `R` (end screens) | Run again |

**The chase.** The farmer is always behind you, and the FARMER bar shows
how close he is.

- **CHASE** — he runs you down and throws carving knives straight up your
  lane. Change lanes or hop the blade; near misses earn bonus points.
- **LUNGE** — a red `!` warns you, then he dashes. Weave and hop to
  survive it.
- **PECK-TOSS** — every 5 corn you collect loads one toss (max 3). A
  direct hit leaves him stunned for two seconds, shaking corn off his
  hat while the gap grows back.

**Hazards.** Hop the fences and rolling pins; slide under hanging pots,
open oven doors and low branches; and watch the ovens — they glow before
they burst into flame, and no hop or slide saves you from a flame burst:
you must be in another lane. Puddles slow you down for a second. Every
hit costs one of your three feathers; lose them all, or let the farmer
reach you, and dinner is served.

**Pickups.** Corn is +10 score (and loads your peck-toss). A **golden
feather** gives you a one-hit shield. A **cranberry jar** slows the
farmer for four seconds.

**Win.** Reach the Freedom Field gate at 900 m. Score = distance +
corn × 10 + near misses × 5 + escape and feather bonuses. Your best
score is kept in `localStorage`.

Three zones, each with its own scenery and palette: **Dawn Barnyard**
(fences, hay bales, dawn glow), **Kitchen Floor** (tiles, counters,
ovens) and **Forest Path** (trees and fireflies). All art is drawn in
code on a canvas; all sound — gobbles, knife whooshes, oven flames,
win/lose jingles and a plucked music loop — is synthesized with
WebAudio. There are no image or audio files at all.

## Run it / build the entry

Play directly:

```sh
open game/index.html        # or serve the folder with any static server
```

Build the make.fun entry output (Node 22, standard library only):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

That validates the entry against the scorer's caps, copies `game/` and
`screenshots/` to the output directory and writes `dossier.json` with
the vendored make.fun library (`vendor/makefun-game.ts`, copied
unchanged from the kit). The build is deterministic: the course is laid
out from a fixed seed, so two runs write the same bytes.

## Project layout

```
main.ts                  entrypoint: validates, copies game/ + screenshots/, writes dossier.json
vendor/makefun-game.ts   make.fun game library (vendored, unchanged)
game/index.html          the playable game page
game/src/rng.js          seeded PRNG + pure course layout (node-testable)
game/src/audio.js        synthesized WebAudio SFX + music
game/src/art.js          all canvas art: turkey, farmer, zones, hazards
game/src/game.js         game loop, input, farmer AI, HUD, screens, ?shot= staging
screenshots/             4 real renders of the game (title, barnyard, kitchen, escaped)
```

## License

MIT — see [LICENSE](LICENSE).
