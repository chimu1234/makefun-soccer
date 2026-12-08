[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/chimu1234/makefun-soccer/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/chimu1234/makefun-soccer/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

# Comet Cup Soccer — make.fun “Make the best soccer game”

Original 5v5 soccer game. **Azure Comets** (blue, you) vs **Crimson Foxes** (red, computer).
Plays offline in a desktop browser from static files. No network requests, no accounts, no downloads.
All art, sounds (WebAudio), teams and names are original.

Bounty: https://make.fun/bounty/best-soccer-game-20261207-1600 — $100 total, 50 places, 1st $20.
Deadline: **2026-12-09 00:00 Beijing**.

## Run it
```
node --version   # Node 22+ (tested on Node v24.22.1)
node main.ts     # regenerates game/index.html, game/style.css, game/game.js,
                 # then copies game/ + screenshots/ to /output and writes /output/dossier.json
                 # (set MAKEFUN_OUTPUT_DIR=out to write to out/ instead of /output)
```
Then open `game/index.html` in desktop Chrome (double-click, or `File > Open`). No server needed.

## Files
- `main.ts` — Node 22+ TypeScript generator. Run `node main.ts` to write out `game/` and hand the entry in (`/output/dossier.json` via `vendor/makefun-game.ts`).
- `vendor/makefun-game.ts` — the kit's make.fun library, copied unchanged. Do not edit it.
- `game/index.html` — page, scoreboard, buttons, help.
- `game/style.css` — all styling, no external fonts.
- `game/game.js` — full game: pitch, teams, ball physics, AI, clock, sounds.
- `screenshots/` — 3–4 real screenshots of the game running in a desktop browser. The first by name is the cover.
- `.makefun/owner.json` — claim file naming the entry owner's wallet.
- `LICENSE` — MIT License.

## Controls
| Input | Action |
|---|---|
| WASD / Arrow keys | Move the controlled blue player (yellow ring; auto-switches to the blue player nearest the ball) |
| Mouse move | Aim |
| Mouse click + hold, release | Charge a shot toward the mouse, release to shoot; click also sets a run-to point |
| Space (hold, release) | Charge a shot toward the right goal (or mouse aim), release to shoot |
| Shift | Sprint |
| X | Pass to a teammate |
| P | Pause / resume |
| R | Restart match |
| M | Mute / unmute sound |
| Buttons | Start / Pause / Restart / Sound do the same as the keys |

## How a match works
- 2:00 on the clock, shown in the scoreboard with the score.
- Blue attacks the right goal, Red attacks the left. Kick-off resets at centre after every goal.
- Goalkeepers track the ball; Red outfielders chase the ball, shoot when close, and hold shape otherwise; Blue team-mates hold shape.
- Ball has friction, bounces off the top/bottom and the end walls outside the goal mouth, and goes in only through the goal mouth (y 250–350 on a 960×600 pitch).
- At 00:00 the whistle blows, the overlay shows the final score and the winner (or a draw), and **Play again / Restart** starts a new 2:00 match.

## Play-test notes
- Syntax-checked with `node --check game/game.js`.
- Logic-tested: start to playing, 120 s clock, goal in each direction, kick-off reset, clock to 00:00 → ended with the final-score overlay.
- Screenshots in `screenshots/` are real renders of this game's own code in a desktop browser; if that folder is empty, the game still needs a desktop Chrome visual run before submission (open `game/index.html` and play a full 2:00 match, check goals, clock and full-time).
