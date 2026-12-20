# Winch Over Blackcliff — Helicopter Cliff Rescue

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/c/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/qolbyadha14/thermal-courier/rank.svg)](https://make.fun/c/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/qolbyadha14/thermal-courier/reward.svg)](https://make.fun/c/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

Entry for [make.fun](https://make.fun/c/best-flight-game-20261219-1200) —
an orange rescue helicopter working a black cliff coast: sea on the
left, rock wall on the right, five stranded climbers waving from
ledges with flare smoke, and one winch cable with a swinging
stretcher. Hover slow, lower the stretcher to the climber, lift
without swinging her into the rock, and deliver her to a yellow H
pad before fuel or hull runs out.

## How to fly

Open `game/index.html` in a desktop browser. No build step, no network.

- **W / S** collective — climb and sink. **↑ ↓** also work.
- **← →** fly along the coast, **A / D** slide toward sea or cliff.
  Mouse position steers too; hold the mouse button to pay cable out.
- **Q / E** winch cable in and out (hold **SPACE** to pay out).
- Hook-on needs a slow hover with the stretcher beside the climber.
  The stretcher is a pendulum: gusts off the sea swing it toward the
  rock, and scraping rock with a load aboard costs score.
- **Mission 1:** one calm lift. **Mission 2:** two climbers in
  gusting crosswind. **Mission 3:** two high ledges on the storm
  edge with tight fuel.
- Deliver low and slow over an H pad; a gentle delivery pays a
  bonus. Land on a pad to refuel and patch the hull. Brushing the
  cliff face tears the hull; fuel dry means ditching in the surf.

The HUD is a lit instrument panel — altitude, speed, heading, fuel,
hull, cable out, wind off the sea and a load-on-cable lamp — under a
chase view of surf, strata cliff, lighthouse, village and pads.

## Layout

- `game/` — the playable static game (`index.html`, `style.css`,
  `src/` split by job: `config.js` tuning, `physics.js` helicopter +
  pendulum stretcher model, `rescue.js` coast layout and missions,
  `wind.js` deterministic gusts, `terrain.js` chase-perspective
  coast, `render.js` helicopter + instruments, `input.js` controls,
  `audio.js` synthesised rotor, `shots.js` staged screenshot scenes,
  `main.js` loop).
- `screenshots/` — cover (hook-on over the ledge), title, pad
  delivery, storm-edge swing.
- `main.ts` — hands the game in: copies `game/` + `screenshots/` to
  the output directory and writes `dossier.json`.
