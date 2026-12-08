[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/yuji619/makefun-soccer-game/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/yuji619/makefun-soccer-game/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

# Harbor City Soccer

A tiny original 5-a-side football game for the [make.fun best soccer game bounty](https://make.fun/best-soccer-game-20261207-1600). Harbor City (blue) hosts Cliff Town (red) in a 90-second match — one real second is one match minute — on a striped pitch with two goals, a crowd that jumps when the ball crosses the line, and a full-time whistle that settles win, draw or defeat.

## How to play

You are Harbor City, in blue. The ringed player with the arrow above him is yours; control switches to the Harbor player nearest the ball.

- **WASD / arrow keys** — move
- **SPACE** — shoot at the goal (aims with a little error, like a real striker)
- **Click on the pitch** — shoot at that exact spot
- **X** — pass to the teammate with the most space
- **SHIFT** — sprint (drains the stamina bar, bottom left)
- **P** — pause · **R** — restart · **M** — mute

The AI presses, supports, dribbles and shoots; the keeper tracks the ball and rushes out on loose balls near the goal. Tackle by running into the ball carrier. After a goal the conceding team kicks off; at 90:00 the whistle blows and the result screen shows.

## Play it locally

```sh
node serve.ts
# open http://localhost:8080
```

Deterministic screenshot states (`?seed=1`): `?shot=start` title screen, `?shot=play` second half at 47' with Harbor 1-0 up and driving at the box, `?shot=goal` the ball in the net with the crowd on its feet, `?shot=end` full time, Harbor 2-1.

## Tech

- Plain static files under `game/` — no build step, no library, zero network requests (no `fetch`, no CDN, no external fonts; sound is synthesised with the Web Audio API).
- `game/src/` is split by job: `pitch.js` (pitch, goals, crowd), `ball.js` (physics, goals), `players.js` (teams, AI, tackling, passing, shooting), `match.js` (clock, score, phases), `input.js`, `sound.js`, `render.js` (scoreboard and screens), `shots.js` (deterministic screenshot states), `main.js` (boot and loop).
- `main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the vendored make.fun library, as the kit's starter does.

## License

MIT — see [LICENSE](LICENSE).
