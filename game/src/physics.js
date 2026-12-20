// Paddy Duster flight model — pure, fixed-timestep, no rendering, no
// clock, no unseeded random. The browser loop and the bot simulation
// step this exact code, so the tested game is the shipped game.
//
// The one idea: a crop-duster earns its living low and slow over the
// paddies, but everything pulls against that. Spray only counts low
// over a marked plot; the tank and the fuel both run dry; crosswind
// gusts blow the pass sideways; the village must never be sprayed;
// and the only refill is a touch-and-go on a short grass strip.
import { CONFIG } from './config.js';
import { groundHeight } from './terrain.js';
import { windAt } from './wind.js';
import {
  buildCourse, nextPlot, plotUnder, villageUnder, stripUnder,
} from './spray.js';

// Re-exported so render/main/tests have one import surface for state.
export { nextPlot } from './spray.js';
export { missionFor, missionNumber } from './missions.js';

export function createSortie(seed = 7) {
  return {
    seed, time: 0, dist: 0, x: 0,
    alt: CONFIG.startAltitude, speed: CONFIG.startSpeed,
    throttle: CONFIG.startThrottle,
    vy: 0, bank: 0, pitch: 0, heading: 90,
    fuel: CONFIG.fuelStart, tank: CONFIG.tankStart,
    hull: CONFIG.hullStart,
    plots: 0, missed: 0, score: 0, fines: 0, landings: 0,
    spraying: false, sprayEffective: false,
    wind: 0, stalled: false, scraping: false,
    refilled: false, landedFinal: false,
    course: buildCourse(seed),
    message: 'Spray the marked plots. Stay low, watch the tank.',
    messageTime: 0,
    over: false, won: false, endReason: '',
  };
}

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

// Height above the ground directly below, in metres.
export function agl(state) {
  return state.alt - groundHeight(state.dist, state.x);
}

// input: { bank: -1..1, pitch: -1..1 (1 = nose up), throttleDelta: -1..1
// (hold W/S), throttleSet: 0..1 or null (mouse wheel / bot), spray: bool }
export function stepSortie(state, input, dt) {
  if (state.over) return state;
  const bankIn = clamp(input.bank || 0, -1, 1);
  const pitchIn = clamp(input.pitch || 0, -1, 1);
  state.time += dt;
  state.messageTime += dt;

  // Throttle: a lever you set and leave, not a button you hold. W/S
  // nudge it, the wheel sets it directly, fuel decides how long the
  // setting is affordable.
  if (input.throttleSet !== null && input.throttleSet !== undefined) {
    state.throttle = clamp(input.throttleSet, 0, 1);
  } else if (input.throttleDelta) {
    state.throttle = clamp(state.throttle + input.throttleDelta * dt * 0.55, 0, 1);
  }
  const burn = CONFIG.fuelIdleBurn +
    (CONFIG.fuelFullBurn - CONFIG.fuelIdleBurn) * state.throttle * state.throttle;
  state.fuel = Math.max(0, state.fuel - burn * dt);

  // Controls answer at every speed, but mushy when stalled.
  const authority = state.stalled ? 0.35 : 1;
  state.bank += (bankIn - state.bank) * Math.min(1, dt * 5.5);
  state.pitch += (pitchIn - state.pitch) * Math.min(1, dt * 4.5);

  // Speed: engine thrust pulls toward the speed the throttle can hold,
  // drag and climb spend it, a dive buys it back. Full throttle is
  // fast and thirsty; idle is a glide toward the stall.
  const thrustSpeed = 52 + state.throttle * 138;
  let accel = (thrustSpeed - state.speed) * 0.42;
  accel += -state.pitch * 24; // dive +, climb -
  state.speed = clamp(state.speed + accel * dt, CONFIG.minSpeed, CONFIG.maxSpeed);
  state.stalled = state.speed < CONFIG.stallSpeed;

  // Vertical: pitch climbs only while the wing is flying and the
  // engine can pay for it; a stall drops the nose whatever you hold.
  let vy = state.pitch > 0
    ? state.pitch * (2.2 + state.throttle * 5.6)
    : state.pitch * 9.5;
  if (state.stalled) vy -= (CONFIG.stallSpeed - state.speed) * 0.30 + 2.5;
  state.vy = vy;
  state.alt += vy * dt;
  if (state.alt > 240) state.alt = 240;

  // Lateral: bank turns across the valley; crosswind drift adds on
  // top, which is why mission 2 passes need constant correction.
  state.wind = windAt(state.dist, state.plots);
  const lateral = state.bank * (state.speed / 3.6) * 0.62 * authority;
  state.x = clamp(
    state.x + (lateral + state.wind) * dt,
    -CONFIG.valleyHalfWidth, CONFIG.valleyHalfWidth);
  state.heading = 90 + state.bank * 34 + state.wind * 0.8;

  state.dist += (state.speed / 3.6) * dt;

  resolveSpray(state, Boolean(input.spray), dt);
  resolvePlotsPassed(state);
  resolveGround(state);

  if (!state.over && state.fuel <= 0) {
    endSortie(state, false,
      'Fuel dry. The engine coughs out over the terraces and the day ends in a flooded paddy.');
  }
  if (!state.over && state.dist > CONFIG.courseEnd) {
    endSortie(state, false,
      'Out of valley. The paddies run out and the unsprayed plots stay unsprayed.');
  }
  return state;
}

// Spraying: the tank drains whenever the booms are on, but coverage
// only counts low over a marked plot. Spraying over the village is a
// fine, once per zone. Spraying high or off-plot is just waste — the
// discipline the whole game is about.
function resolveSpray(state, wantSpray, dt) {
  state.spraying = wantSpray && state.tank > 0;
  state.sprayEffective = false;
  if (!state.spraying) return;
  state.tank = Math.max(0, state.tank - CONFIG.sprayDrain * dt);
  const height = agl(state);
  const village = villageUnder(state);
  if (village && height <= CONFIG.sprayMaxAgl + 14 && !village.fined) {
    village.fined = true;
    state.fines += 1;
    state.score = Math.max(0, state.score - CONFIG.villageFine);
    say(state, `You sprayed the village! Fine −${CONFIG.villageFine}. Keep the booms off over the huts.`);
    return;
  }
  const plot = plotUnder(state);
  if (plot && height >= CONFIG.sprayMinAgl && height <= CONFIG.sprayMaxAgl) {
    state.sprayEffective = true;
    plot.coverage = Math.min(100, plot.coverage + CONFIG.coverageRate * dt);
    if (plot.coverage >= CONFIG.coverageDone && !plot.done) {
      plot.done = true;
      state.plots += 1;
      state.score += CONFIG.plotScore + Math.round(plot.coverage);
      say(state, state.plots >= CONFIG.winPlots
        ? `Plot ${state.plots} sprayed — that is the day done. Land on the strip.`
        : `Plot ${state.plots} sprayed (${Math.round(plot.coverage)}% covered).`);
    }
  }
}

// A plot flown past under-covered is missed; the two spare plots mean
// the day can still be saved, but the tank you wasted is gone.
function resolvePlotsPassed(state) {
  for (const plot of state.course.plots) {
    if (!plot.done && !plot.passed && state.dist > plot.dist + plot.length + 30) {
      plot.passed = true;
      state.missed += 1;
      if (plot.coverage > 5) {
        say(state, `Plot only ${Math.round(plot.coverage)}% covered — not enough. It stays hungry.`);
      } else {
        say(state, 'A marked plot went by unsprayed.');
      }
    }
  }
}

// Ground contact: on the grass strip, slow and gentle, it is a
// touch-and-go landing (refill + repair, or the winning landing).
// Anywhere else, or too fast, it is a scrape that costs hull.
function resolveGround(state) {
  const ground = groundHeight(state.dist, state.x);
  state.scraping = false;
  if (state.alt > ground + 4) return;
  const strip = stripUnder(state);
  if (strip && !strip.used &&
      state.speed <= CONFIG.landingMaxSpeed && state.vy >= -7.5) {
    strip.used = true;
    state.landings += 1;
    state.score += CONFIG.landingScore;
    const wasDry = state.tank < 40 || state.fuel < 45;
    state.fuel = CONFIG.fuelStart;
    state.tank = CONFIG.tankStart;
    state.hull = Math.min(CONFIG.hullStart, state.hull + 45);
    state.refilled = true;
    state.alt = ground + 17;
    state.vy = 4;
    state.speed = Math.max(state.speed, 112);
    if (state.plots >= CONFIG.winPlots) {
      state.landedFinal = true;
      endSortie(state, true,
        'Eight plots sprayed and wheels on the grass. The terraces glow green behind you.');
      return;
    }
    say(state, wasDry
      ? 'Touch-and-go! Fuel and tank full, hull patched. Back to the plots.'
      : 'Touch-and-go on the strip. Topped up and patched.');
    return;
  }
  if (strip && state.speed > CONFIG.landingMaxSpeed) {
    say(state, 'Too fast to touch down — throttle back and float it on.');
  }
  state.scraping = true;
  state.hull -= CONFIG.scrapeDamage;
  state.alt = ground + 15;
  state.vy = 3.5;
  state.speed = Math.max(CONFIG.stallSpeed + 8, state.speed - 16);
  if (!strip) say(state, 'Terrace bank! Hull damaged — the strip can patch that.');
  if (state.hull <= 0) {
    state.hull = 0;
    endSortie(state, false,
      'The airframe gives up in a flooded terrace. The paddies keep their pests today.');
  }
}

function say(state, text) {
  state.message = text;
  state.messageTime = 0;
}

function endSortie(state, won, reason) {
  state.over = true;
  state.won = won;
  state.endReason = reason;
}
