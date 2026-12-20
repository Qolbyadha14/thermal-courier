// Mission structure: three different goals, not one goal repeated.
//   1  Spray 3 plots in calm air (throttle + spray-height discipline)
//   2  Spray 3 more in gusting crosswind, never over the village huts
//   3  Touch down on the grass strip to refill + repair, spray the
//      final plots, then land to finish the day
import { CONFIG } from './config.js';

// Which mission the sortie is in (drives wind strength and the HUD).
export function missionNumber(state) {
  if (state.plots < 3) return 1;
  if (state.plots < 6) return 2;
  return 3;
}

export function missionFor(state) {
  if (state.plots < 3) {
    return `MISSION 1 · Spray 3 paddy plots (${state.plots}/3)`;
  }
  if (state.plots < 6) {
    return `MISSION 2 · Crosswind! Mind the village (${state.plots - 3}/3)`;
  }
  if (!state.refilled) {
    return 'MISSION 3 · Land on the strip to refill';
  }
  if (state.plots < CONFIG.winPlots) {
    return `MISSION 3 · Final plots (${state.plots}/${CONFIG.winPlots}), then land`;
  }
  return 'MISSION 3 · Land on the strip to finish';
}
