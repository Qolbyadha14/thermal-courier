// Crosswind off the sea: deterministic gusts that shove the helicopter
// and swing the stretcher. Stronger on later missions.
import { CONFIG } from './config.js';

export function windAt(state) {
  const peak = CONFIG.gustMission[state.mission] || 1.5;
  const t = state.time;
  const gust = Math.sin(t * 0.45) * 0.55
    + Math.sin(t * 1.31 + 1.7) * 0.3
    + Math.sin(t * 3.1) * 0.15;
  // Positive blows toward the cliff (the dangerous direction).
  return peak * (0.35 + 0.65 * Math.max(-1, gust));
}

export function windWords(wind) {
  const a = Math.abs(wind);
  if (a < 2) return 'calm';
  if (a < 5) return 'breeze to cliff';
  if (a < 8) return 'gusting to cliff';
  return 'STORM PUSH to cliff';
}
