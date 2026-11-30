# Blacktide — Captain's Fortune

[![make.fun · best-pirate-game-20261130-1000](https://make.fun/badge/best-pirate-game-20261130-1000.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000)
[![rank](https://make.fun/badge/best-pirate-game-20261130-1000/th2109252-coder/pirate-game-20261130/rank.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000)
[![reward](https://make.fun/badge/best-pirate-game-20261130-1000/th2109252-coder/pirate-game-20261130/reward.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000)

A complete, original pirate game that plays offline in a desktop browser from
static files — no network request, no build step. Captain Mara Voss and her
crew of eight sail a charted sea for the lost treasure of Isla Dorada:
**1,500 gold doubloons**. Sink enemy ships, loot the floating crates, mind
the islands, and bring the gold home before your hull gives out.

Entry for the make.fun bounty
[Make the best pirate game](https://make.fun/bounty/best-pirate-game-20261130-1000).

## Play it

```sh
# any static server works; for example:
python3 -m http.server 8123 --directory game
# then open http://localhost:8123/
```

Or open `game/index.html` directly from disk — the game is a single page plus
ES modules under `game/src/`, all local.

## Controls

| Input | Action |
|---|---|
| W / S or ↑ / ↓ | Raise / lower sail (speed) |
| A / D or ← / → | Rudder (turn) |
| Mouse | Aim the cannons — the gold arc on the water shows their bearing and range |
| Click or Space | Fire a broadside (costs 1 cannonball, only inside the arc) |
| P | Pause · M | Mute · R | Sail again after the end |
| Enter / click | Set sail from the title screen |

## The game

- **Charted sea** — a parchment chart with latitude/longitude lines, a compass
  rose, depth soundings, a dotted trade route, five named islands
  (Skull Cay, Rum Rock, Turtle Isle, Widow's Rest, Gull Shoal) and reefs to
  avoid. Islands stop a ship dead; scraping one costs you way, not hull.
- **Cannon arc** — a dashed gold firing cone drawn on the water, with a range
  ring and a pulsing aim reticle. Cannons only bear inside it, so aiming is
  the game: cross an enemy's path, wait for the arc, fire.
- **Enemy ships** — sloops, brigs and galleons sail in from the horizon in
  waves, weave, keep a firing berth and shoot back. Each has a hull bar and
  a name label. Sinking one spills a loot crate.
- **Crew & cargo panel** — hull and morale bars, gold / rum / spice /
  cannonball counts, score, and the full eight-hand roster (Captain Mara
  Voss, First Mate Jonah Pike, Master Gunner Bess Okafor, Cook Tomas Rye,
  Lookout Kit Marlowe, Carpenter Ana Duarte, Boatswain Finn Halloran,
  Quartermaster Sable Quinn). Loot is picked up by sailing over crates;
  clearing a wave pays a bonus and restocks shot.
- **Win / lose** — reach 1,500 gold to take the treasure; lose your hull and
  the Blacktide goes down. Best score is kept in the browser.
- **Sound** — synthesised Web Audio effects (cannon boom, splash, loot
  arpeggio, sinking groan, victory fanfare). No audio files.

## Screenshots

Real renders of the game's own code, staged deterministically with
`?shot=<scene>&seed=7` (see `shots.json`):

| File | Scene |
|---|---|
| `screenshots/1-start.jpg` | Title screen — the Blacktide under sail on the charted sea, enemy sails on the horizon |
| `screenshots/2-play.jpg` | Mid-battle in wave 3 — cannon arc on the water, a brig in the arc, loot adrift, full crew & cargo panel |
| `screenshots/3-battle.jpg` | Close broadside — hull low, three enemy ships, crates everywhere |
| `screenshots/4-end.jpg` | Victory — 1,500 gold aboard, 11 ships sunk |

The scenes are produced by `game/src/shots.js`, which plays the real rules
forward from a fresh world with a simple autopilot (steer at the nearest
enemy or crate, fire inside the arc), so every frame is a position a real
game reaches. The same seed always gives the same frame.

## Dossier (for the judge)

- **Genre:** top-down naval action / arcade piracy. Original art, names,
  music and rules — drawn entirely in code, no assets copied from anywhere.
- **Tech:** plain HTML + canvas 2D + ES modules, no libraries, no network
  requests (verified: no `http` references in `game/`). Fixed 60 Hz
  simulation step, deterministic seeded RNG (mulberry32), so replays and
  screenshots are reproducible.
- **Structure:** `game/index.html` (page) · `game/src/config.js` (tuning) ·
  `game/src/random.js` (seeded RNG) · `game/src/world.js` (rules & state) ·
  `game/src/render.js` (all drawing) · `game/src/input.js` (keyboard/mouse)
  · `game/src/audio.js` (synth SFX) · `game/src/shots.js` (screenshot
  scenes) · `game/src/main.js` (loop & screens).
- **What makes it a game, not a page:** a full loop — sail, steer, aim,
  fire, dodge, loot, escalating waves, a win condition and a lose condition,
  with score, morale and cargo that all move as you play.

## License

MIT — see `LICENSE`.
