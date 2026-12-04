# LUMEN DRIFT — Surveyor of the Pale Reach

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/torunghs/space-game-20261204/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/torunghs/space-game-20261204/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

A complete, original 2D space exploration game. Pilot the survey ship
**Kestrel-9** across the procedurally generated sector **The Pale Reach**:
chart planets, anomalies and comets, manage fuel, and bring **100 survey
DATA** home to **Hearthgate Station** before the solar storm arrives.

## How to play

- **WASD / arrow keys** — thrust (the ship drifts; every burn costs fuel)
- **Click a planet or site** — set an autopilot course to it
- **E** (or the on-screen **SCAN** button) — scan a site in range; hold until
  the ring fills and the discovery lands
- **Dock at Hearthgate** — fly in slow and close to refuel; docking with the
  100 DATA quota completes the survey
- **P** — pause · **M** — mute · **R** — fly again after the run ends

## What makes a route a decision

- **Fuel** only goes down when you thrust. The far planets pay the most
  DATA, so the richest route is also the most expensive one.
- **The storm** is a 6-minute clock. When it hits, the survey ends.
- **Discoveries change the next move**: scanning the Relay Beacon reveals
  hidden sites far out; scooping a comet refuels you; the Humming Vault
  pays 26 DATA but drinks 20 seconds of storm time; the derelict Marrow
  hides 15 ORE.
- Planets pull softly on the ship, comets drift, and the map rewards going
  further: the far band holds the richest worlds.

## Run it locally

```sh
node serve.ts
# open http://localhost:8080 in desktop Chrome
```

No build step, no network request: every file the game loads sits under
`game/`, and all sound is synthesized live with WebAudio (no audio files).

## Staged screenshots

The game accepts `?shot=start|play|discovery|victory&seed=1` to pose itself
for its screenshots (see `shots.json`).

## Files

- `game/index.html` — the page; `game/src/` — one clear job per file:
  `config.js` (tuning + names), `random.js` (seeded RNG), `world.js`
  (sector generation), `ship.js` (flight model), `resources.js` (fuel/data/
  ore/bio), `log.js` (discovery log), `audio.js` (synthesized sound),
  `input.js` (keyboard + mouse), `render.js` (all canvas drawing),
  `shots.js` (screenshot staging), `main.js` (game loop + rules)
- `main.ts` — the make.fun entry program (Node 22, stdlib only)
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## License

MIT — see `LICENSE`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=7dkxfn6v&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
