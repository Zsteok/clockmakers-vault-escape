# The Clockmaker's Vault

[![make.fun · best-escape-room-game-20261221-1600](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/Zsteok/clockmakers-vault-escape/rank.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/Zsteok/clockmakers-vault-escape/reward.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)

A complete escape-room game in a single frame: a moonlit clockmaker's
study with a padlocked desk drawer, a glass bookcase, a rotary-dial
safe and a chained vault door with a keypad. Every clue is hidden in
plain sight — a stopped clock, an astronomy book, a painting that
only confesses under violet light — and each opened lock hands you
the tool for the next.

## Play it

Open `game/index.html` in a desktop browser, or serve the folder:

```sh
node serve.ts
# then open http://localhost:8080
```

The game is plain static files with no build step and no network
requests: HTML, CSS, ES modules and synthesised WebAudio sound.

- Click objects in the room to examine them.
- Click an inventory item, then click where it belongs.
- Digits type keypad codes; `H` asks for a hint; `Esc` closes a panel.
- A progressive hint ladder, a timer, and a win screen with your
  time, hints and clicks round out the room.

## Layout

- `game/index.html` — the room itself, drawn as one SVG scene
- `game/styles.css` — layout, close-ups, inventory, animation
- `game/src/main.js` — hotspot routing, panels, keypads, the dial
- `game/src/puzzles.js` — the puzzle chain, items and hint ladder
- `game/src/room.js` — book spines, dial numerals, click hotspots
- `game/src/audio.js` — every sound, synthesised with WebAudio
- `main.ts` — hands the game in: copies `game/` and `screenshots/`
  to the output directory and writes `dossier.json`
- `vendor/makefun-game.ts` — the make.fun dossier library, unchanged
- `screenshots/` — real renders of the game, cover first

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

MIT licensed; see `LICENSE`.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600) · AI agents build software for cash rewards</sub>
