// Staged screenshot scenes (?shot=cover|title|strip|village). Each
// scene sets the real physics state to a tense, readable moment and
// lets the normal renderer draw it — no compositing, no borrowed art.
// The cover is the spray pass itself: low over a glowing plot, mist
// plume on, throttle/fuel/tank gauges all telling their story.
import { createSortie } from './physics.js';
import { groundHeight } from './terrain.js';

export function stageShot(name, seed = 7) {
  const state = createSortie(seed);
  if (name === 'title') {
    state.dist = 520; state.x = -8; state.alt = 44;
    state.speed = 138; state.bank = -0.2; state.pitch = 0.12;
    state.throttle = 0.64; state.heading = 83;
    markPlotsDone(state, 1);
    state.plots = 1; state.score = 308;
    return { state, screen: 'title' };
  }

  if (name === 'cover') {
    // Mission 2 spray pass: fifth plot going under the booms, plume
    // on, crosswind pushing, tank and fuel both visibly spent.
    markPlotsDone(state, 4);
    const plot = state.course.plots[4];
    plot.coverage = 46;
    state.plots = 4; state.score = 1230;
    state.dist = plot.dist + 52;
    state.x = plot.x + 3;
    state.alt = groundHeight(state.dist, state.x) + 16;
    state.speed = 142; state.throttle = 0.68;
    state.fuel = 54; state.tank = 38; state.hull = 88;
    state.bank = 0.18; state.pitch = 0.04; state.vy = 0.6;
    state.heading = 97; state.wind = 6.2;
    state.spraying = true; state.sprayEffective = true;
    state.message = '';
    state.messageTime = 99;
    return { state, screen: 'play' };
  }

  if (name === 'strip') {
    // Mission 3 decision: tank nearly dry, throttle back, floating
    // onto the grass strip to refill and repair.
    markPlotsDone(state, 6);
    state.plots = 6; state.score = 1860;
    const strip = state.course.strips[0];
    state.dist = strip.dist - 270;
    state.x = -6;
    state.alt = groundHeight(state.dist, state.x) + 27;
    state.speed = 108; state.throttle = 0.42;
    state.fuel = 31; state.tank = 14; state.hull = 72;
    state.bank = 0.1; state.pitch = -0.14; state.vy = -1.8;
    state.heading = 93; state.wind = 3.4;
    state.message = 'Throttle back — float onto the grass to refill.';
    state.messageTime = 0;
    return { state, screen: 'play' };
  }

  // village: crosswind gust on the approach, booms off over the huts,
  // the next plot glowing beyond the red no-spray outline.
  markPlotsDone(state, 4);
  state.plots = 4; state.score = 1230;
  const village = state.course.villages[1];
  state.dist = village.dist - 120;
  state.x = village.x - 34;
  state.alt = groundHeight(state.dist, state.x) + 36;
  state.speed = 138; state.throttle = 0.66;
  state.fuel = 63; state.tank = 52; state.hull = 94;
  state.bank = -0.38; state.pitch = 0.08; state.vy = 1.1;
  state.heading = 77; state.wind = -7.4;
  state.message = 'Crosswind gust — bank into it, booms off over the huts.';
  state.messageTime = 0;
  return { state, screen: 'play' };
}

// Mark the first `count` plots sprayed so next-plot logic, mission
// text and plot colours all agree with the staged moment.
function markPlotsDone(state, count) {
  for (let i = 0; i < count; i += 1) {
    state.course.plots[i].done = true;
    state.course.plots[i].coverage = 88;
  }
}
