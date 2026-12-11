# When the Mountain Calls — ASCII Roguelike

[![make.fun](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/c/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/Humaedi95/when-the-mountain-calls/rank.svg)](https://make.fun/c/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/Humaedi95/when-the-mountain-calls/reward.svg)](https://make.fun/c/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

An original desktop browser roguelike drawn in ASCII. One adventurer (`@`)
crosses a seeded mountain pass of nine connected regions, one keyboard turn
at a time. Each seed sets a single quest — recover a relic, break a curse, or
drive out a beast — and a true clue on a signpost tells the way. The gear you
find gates the danger: crampons for the ice, rope for the chasm, lantern for
the dark, a warm cloak for the blizzard. Finish the quest and the pass changes
behind you — rockfall seals the high road, a goat track opens below, and the
wolves grow hungry. Come home to the hearth, or the mountain keeps you.

## Play

```sh
node serve.ts
# open http://localhost:8080
```

Move with arrows, WASD, or HJKL. Bump a foe to face it: fight, scare a wolf
with the torch, or step back — wolves slip on ice, so lure one onto it. Wait
a turn with `.`. Rest on the hearth (`H`) to recover. `N` starts a new
mountain, `R` climbs the same seed again.

## How it is built

- `game/src/world.js` — seeded generation of the nine regions, the quest, the
  gear gates, the enemies, and the pass that changes on the way back.
- `game/src/render.js` — the ASCII map, the side panel (seed, region, quest,
  clue, gear), and the title and end screens on canvas.
- `game/src/input.js` — keyboard turns.
- `game/src/shots.js` — the deterministic scenes behind `?shot=`, which play
  the real rules forward so the screenshots are real renders of the game.
- `game/src/random.js` — the seeded RNG; `game/src/config.js` — the pass,
  the tiles, the gear, and the quests.
- `main.ts` — the make.fun hand-in: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with the kit's library.
- `vendor/makefun-game.ts` — make.fun's game library, unchanged from the kit.

Art is original ASCII drawn in code — no external assets. Screenshots are
real renders of the game's own code in a desktop browser (see `shots.json`).

## License

MIT © 2026 A HUMAEDI
