# Paddy Duster — Spray the Terraces, Land to Refill

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/c/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/qolbyadha14/thermal-courier/rank.svg)](https://make.fun/c/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/qolbyadha14/thermal-courier/reward.svg)](https://make.fun/c/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

Entry for [make.fun](https://make.fun/c/best-flight-game-20261219-1200) — a
powered yellow crop-duster — radial cowl, hopper, spray booms under
both wings — working green paddy terraces in clear morning light.
Spray only counts low over a marked plot, the tank and the fuel
both run dry, crosswind gusts blow the pass sideways, the village must
never be sprayed, and the only refill is a touch-and-go landing on a
short grass strip.

## How to fly

Open `game/index.html` in a desktop browser. No build step, no network.

- **W / S** or the **mouse wheel** moves the throttle lever. Full
  throttle is fast and thirsty; idle decays toward a stall at 74 km/h.
- **↑ ↓** pitch, **← →** (or A/D, or mouse position) bank.
- **Hold SPACE** (or the mouse button) to spray. Coverage only builds
  low — under 30 m — over a glowing marked plot with corner flags.
  Spraying high or off-plot just wastes the tank.
- **Mission 1:** spray 3 plots in calm air and learn the spray height.
- **Mission 2:** gusting crosswind (watch the wind arrow and the
  windsock, bank into it) and red no-spray village zones beside the
  plots — spraying over the huts costs a 150-point fine.
- **Mission 3:** touch down slow and gentle on the grass strip to
  refill fuel and tank and patch the hull, spray the final plots, then
  land again. Eight plots sprayed and landed wins the day; fuel dry or
  hull gone loses it.

The HUD is a lit instrument panel — speed, altitude, heading, throttle
lever, wind arrow, hull, fuel and spray tank — over a chase view of
flooded sky-blue terraces, a river, palms, farm huts and the spray
plume trailing from the booms under both wings.

## Layout

- `game/` — the playable static game (`index.html`, `style.css`, `src/`
  split by job: `config.js` tuning, `physics.js` pure flight model,
  `spray.js` course layout (plots, villages, strips), `wind.js`
  crosswind model, `missions.js` mission goals, `terrain.js` the
  valley, `render.js` chase view + instruments, `input.js` controls,
  `audio.js` synthesised engine/spray/wind, `shots.js` staged
  screenshot scenes, `main.js` loop).
- `screenshots/` — cover (spray pass over a glowing plot), title,
  grass-strip landing approach, crosswind village approach.
- `main.ts` — hands the game in: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json` via `vendor/makefun-game.ts`.
- Any static file server pointed at `game/` works for play-testing.

MIT licensed (see `LICENSE`). Original idea, art, names and sounds —
balance tuned by a seeded bot flying the same physics core the browser
runs (60 seeded runs: median 89.8 seconds, 8.0 plots, 2 landings,
wins 60/60, no village fines).
