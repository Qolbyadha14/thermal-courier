# Thermal Courier

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/c/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/qolbyadha14/thermal-courier/rank.svg)](https://make.fun/c/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/qolbyadha14/thermal-courier/reward.svg)](https://make.fun/c/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

Entry for [make.fun](https://make.fun/c/best-flight-game-20261219-1200) — a
glider courier over rice terraces at dusk. No engine: the valley's last
thermals are your only throttle, and daylight is your fuel.

## How to fly

Open `game/index.html` in a desktop browser. No build step, no network.

- **Hold ↑ / SPACE** (or hold the mouse) to climb — but a glider only
  climbs inside a **thermal column**. Pitch up in still air and you bleed
  speed toward a stall at 62 km/h.
- **Release / ↓** to dive: height trades back into speed.
- **← →** or mouse position banks you across the terraces; **SHIFT** is
  the airbrake for when a ring is coming up fast.
- Thread the gold **parcel rings** to deliver. Each parcel buys back
  daylight. Every **5th parcel is fragile** — its ring shrinks until it
  is delivered intact, so greed and safety pull opposite ways.
- Clip a terrace bank and the hull suffers. Deliver **10 parcels before
  dark** to fly the route: mission 1 warms up, mission 2 is the fragile
  run, mission 3 is the race against the light.

The HUD is a lit instrument strip — speed, altitude, heading, variometer,
hull and daylight — over a chase view of flooded terraces, a river,
village lamps and thermal columns with birds circling in them.

## Layout

- `game/` — the playable static game (`index.html`, `style.css`, `src/`
  split by job: `config.js` tuning, `physics.js` pure flight model,
  `terrain.js` the valley, `render.js` chase view + instruments,
  `input.js` controls, `audio.js` synthesised wind and chimes,
  `shots.js` staged screenshot scenes, `main.js` loop).
- `screenshots/` — cover (fragile parcel, small ring, 8.4 s of light),
  title, thermal climb, route flown.
- `main.ts` — hands the game in: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json` via `vendor/makefun-game.ts`.
- Any static file server pointed at `game/` works for play-testing.

MIT licensed (see `LICENSE`). Original idea, art, names and sounds —
balance tuned by a seeded bot flying the same physics core the browser
runs (median run about 72 seconds).
