# Turkey Run — Escape Thanksgiving Dinner

[![make.fun](https://make.fun/badge.svg)](https://make.fun/c/turkey-run-game-01)

A turkey escape game for the [make.fun turkey-run-game-01 bounty](https://make.fun/c/turkey-run-game-01).

Thanksgiving is coming and the farmer wants you for dinner. Run 1000 metres
from the farmyard, through the barn, into the kitchen, and out to the woods.
Outrun the farmer, jump fences, dodge falling and thrown carving knives,
hide in hay bales, dash past the hot oven, and grab corn and pie on the way.

## How to play

- **← → / A D** — run left and right
- **Space / ↑ / click** — jump
- **Shift / X** — dash (with a short cooldown)
- **↓ / S** — hide in a hay bale (the farmer loses your trail)
- **P / Esc** — pause

You have 3 lives. A knife, the oven, a fence, or the farmer's hands cost one.
Reach 1000 m and you escape. Get caught three times and you are dinner.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network: `game/` is plain static files, and all sound is
synthesised with WebAudio.

## Layout

- `game/index.html` — the page, one canvas
- `game/src/config.js` — every tuning number and colour
- `game/src/world.js` — turkey, farmer, knives, obstacles, stages, escape
- `game/src/render.js` — drawing: turkey, farmer, farm, barn, kitchen, woods
- `game/src/input.js` — keyboard and pointer
- `game/src/audio.js` — synthesised gobbles, jumps, pickups and hits
- `game/src/shots.js` — the staged screenshot scenes (`?shot=start|play|kitchen|end`)
- `main.ts` — hands `game/` and `screenshots/` in with a dossier
- `screenshots/` — 4 real renders of the game (title, farmyard, kitchen, caught)
