// Course layout for the spray sortie: marked paddy plots, no-spray
// village zones and grass strips, laid out once from the seed.
//
//   Mission 1  plots 1-3    calm air, learn throttle + spray height
//   Mission 2  plots 4-6    crosswind gusts, village no-spray zones
//   Mission 3  grass strip  touch-and-go: refill fuel + tank, repair
//              plots 7-10   final plots, then land to win
//
// Consecutive plots never jump further sideways than the aircraft can
// travel between them, and two spare plots mean one missed pass is a
// setback, not a failed day.
import { CONFIG } from './config.js';
import { makeRng } from './rng.js';

// Plot start distances: three calm, three in crosswind, a gap for the
// refill strip, then four finals (two spare). Spacing is tuned so a
// clean bot sortie lands home in about ninety seconds.
const PLOT_DISTS = [380, 680, 980, 1280, 1580, 1880, 2480, 2780, 3080, 3380];
export const REFILL_STRIP_DIST = 2100; // after plot 6, before the finals
export const HOME_STRIP_DIST = 3660;   // after the last plot
export const STRIP_LENGTH = 230;

export function buildCourse(seed = 7) {
  const rng = makeRng(seed * 977 + 13);
  const plots = [];
  let x = 0;
  for (let i = 0; i < CONFIG.totalPlots; i += 1) {
    x = clamp(x + (rng() - 0.5) * 52, -36, 36);
    plots.push({
      index: i,
      dist: PLOT_DISTS[i],
      length: CONFIG.plotLength,
      x,
      halfWidth: CONFIG.plotHalfWidth,
      coverage: 0,
      done: false,
      passed: false,
    });
  }
  // Village no-spray zones sit beside plots 4-6, offset clear of the
  // plot edge: spraying the plot centreline is safe, but letting a
  // gust blow the pass sideways over the huts earns the fine. (An
  // approach placement overlapped the previous plot — bot-caught.)
  const villages = [];
  for (let i = 3; i < 6; i += 1) {
    const plot = plots[i];
    const side = plot.x > 0 ? -1 : 1;
    villages.push({
      dist: plot.dist - 40,
      length: 210,
      x: clamp(plot.x + side * 54, -58, 58),
      halfWidth: 24,
      fined: false,
    });
  }
  const strips = [
    { dist: REFILL_STRIP_DIST, length: STRIP_LENGTH, x: 0, halfWidth: 15, used: false, home: false },
    { dist: HOME_STRIP_DIST, length: STRIP_LENGTH, x: 0, halfWidth: 15, used: false, home: true },
    // A last-chance strip far up the valley, so overshooting home is
    // recoverable while fuel lasts instead of an instant dead end.
    { dist: 4520, length: STRIP_LENGTH, x: 0, halfWidth: 15, used: false, home: true },
  ];
  return { plots, villages, strips };
}

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

// The next plot that still needs spraying (not done, not flown past).
export function nextPlot(state) {
  return state.course.plots.find((p) => !p.done && !p.passed) || null;
}

// The plot the aircraft is physically over right now, if any.
export function plotUnder(state) {
  return state.course.plots.find((p) =>
    !p.done &&
    state.dist >= p.dist && state.dist <= p.dist + p.length &&
    Math.abs(state.x - p.x) <= p.halfWidth) || null;
}

// The village zone the aircraft is over right now, if any.
export function villageUnder(state) {
  return state.course.villages.find((v) =>
    state.dist >= v.dist && state.dist <= v.dist + v.length &&
    Math.abs(state.x - v.x) <= v.halfWidth) || null;
}

// The grass strip the aircraft is over right now, if any.
export function stripUnder(state) {
  return state.course.strips.find((s) =>
    state.dist >= s.dist && state.dist <= s.dist + s.length &&
    Math.abs(state.x - s.x) <= s.halfWidth) || null;
}

// The next strip still ahead (for the HUD pointer and the bot).
export function nextStrip(state) {
  return state.course.strips.find((s) => state.dist < s.dist + s.length) || null;
}
