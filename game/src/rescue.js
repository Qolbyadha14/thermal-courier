// The coast: stranded climbers on ledges, helipads, mission goals.
import { CONFIG } from './config.js';

// Deterministic layout — same coast every sortie, no random calls.
export function buildCoast() {
  return {
    climbers: [
      { id: 0, name: 'Mara', s: 620, lat: 38, alt: 54, mission: 0, state: 'waiting' },
      { id: 1, name: 'Jonas', s: 1350, lat: 40, alt: 72, mission: 1, state: 'waiting' },
      { id: 2, name: 'Priya', s: 1780, lat: 36, alt: 44, mission: 1, state: 'waiting' },
      { id: 3, name: 'Tomas', s: 2480, lat: 41, alt: 84, mission: 2, state: 'waiting' },
      { id: 4, name: 'Elin', s: 2920, lat: 37, alt: 60, mission: 2, state: 'waiting' },
    ],
    pads: [
      { s: 240, lat: -6, alt: 26, label: 'HARBOUR PAD' },
      { s: 1620, lat: -4, alt: 30, label: 'LIGHTHOUSE PAD' },
      { s: 3180, lat: -6, alt: 28, label: 'NORTH PAD' },
    ],
    lighthouse: { s: 1560, lat: 30 },
    village: { s: 420, lat: 78 },
  };
}

export const MISSIONS = [
  { title: 'MISSION 1 — FIRST LIFT', goal: 'Winch Mara off the ledge, deliver her to a pad', rescues: 1 },
  { title: 'MISSION 2 — GUSTING CLIFF', goal: 'Two more climbers. Mind the crosswind swing', rescues: 2 },
  { title: 'MISSION 3 — STORM EDGE', goal: 'Last two, high ledges, fuel is tight', rescues: 2 },
];

// The climber the crew is working on right now, or null.
export function activeClimber(state) {
  return state.coast.climbers.find(
    (c) => c.mission === state.mission && c.state === 'waiting') || null;
}

export function nearestPad(state) {
  let best = null;
  for (const pad of state.coast.pads) {
    const d = Math.hypot(pad.s - state.heli.s, pad.lat - state.heli.lat);
    if (!best || d < best.d) best = { pad, d };
  }
  return best;
}

export function missionRescued(state) {
  return state.coast.climbers.filter(
    (c) => c.mission === state.mission && c.state === 'rescued').length;
}

export { CONFIG };
