// Thermal Courier flight model — pure, fixed-timestep, no rendering,
// no clock, no unseeded random. The browser loop and the bot simulation
// step this exact code, so the tested game is the shipped game.
//
// The one idea: a glider has no engine. Hold pitch-up inside a thermal
// column to climb; release and dive to trade height for speed; thread
// parcel rings between the terraces before the light runs out. Every
// fifth parcel is fragile and its ring shrinks until it is delivered.
import { CONFIG } from './config.js';
import { makeRng } from './rng.js';
import { groundHeight } from './terrain.js';

export function createFlight(seed = 7) {
  const rng = makeRng(seed);
  const state = {
    seed, time: 0, dist: 0, x: 0,
    alt: CONFIG.startAltitude, speed: CONFIG.startSpeed,
    vy: 0, bank: 0, pitch: 0, heading: 90,
    parcels: 0, missed: 0, score: 0, streak: 0,
    daylight: CONFIG.daylightStart, hull: CONFIG.hullStart,
    fragile: false, fragileShrinkApplied: false,
    inThermal: false, stalled: false, scraping: false,
    gates: [], thermals: [], gateCursor: 0,
    message: 'Deliver parcels. Do not stall.', messageTime: 0,
    over: false, won: false, endReason: '',
    rngState: rng,
  };
  extendCourse(state, 2600);
  return state;
}

// Lay out rings and thermals ahead of the glider, seeded and reachable:
// consecutive rings never jump further than the glider can travel.
export function extendCourse(state, upToDist) {
  const rng = state.rngState;
  let last = state.gates[state.gates.length - 1];
  let d = last ? last.dist : CONFIG.gateSpacing;
  let gx = last ? last.x : 0;
  let galt = last ? last.alt : CONFIG.startAltitude;
  while (d < upToDist) {
    gx = clamp(gx + (rng() - 0.5) * 56, -44, 44);
    galt = clamp(galt + (rng() - 0.5) * 50, 58, 158);
    state.gates.push({
      dist: d, x: gx, alt: galt,
      radius: CONFIG.gateRadius, done: false, hit: false,
    });
    d += CONFIG.gateSpacing * (0.92 + rng() * 0.16);
  }
  let t = state.thermals.length
    ? state.thermals[state.thermals.length - 1].dist + CONFIG.thermalSpacing
    : 300;
  while (t < upToDist) {
    state.thermals.push({ dist: t, x: (rng() - 0.5) * 84 });
    t += CONFIG.thermalSpacing * (0.85 + rng() * 0.3);
  }
}

export function nextGate(state) {
  return state.gates[state.gateCursor] || null;
}

export function thermalAt(state) {
  for (const th of state.thermals) {
    if (Math.abs(th.dist - state.dist) < 150 &&
        Math.abs(th.x - state.x) < CONFIG.thermalHalfWidth) return th;
  }
  return null;
}

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

// input: { bank: -1..1, pitch: -1..1 (1 = hold to climb), brake: bool }
export function stepFlight(state, input, dt) {
  if (state.over) return state;
  const bankIn = clamp(input.bank || 0, -1, 1);
  const pitchIn = clamp(input.pitch || 0, -1, 1);
  state.braking = Boolean(input.brake);
  state.time += dt;
  state.daylight -= dt;
  state.messageTime += dt;

  // Controls answer at every speed, but mushy when stalled.
  const authority = state.stalled ? 0.35 : 1;
  state.bank += (bankIn - state.bank) * Math.min(1, dt * 5.5);
  state.pitch += (pitchIn - state.pitch) * Math.min(1, dt * 4.5);

  const thermal = thermalAt(state);
  state.inThermal = Boolean(thermal);

  // Vertical: sustained climb exists ONLY inside a thermal. Pitching up
  // in still air just bleeds speed toward a stall; diving always pays
  // height back as speed. That trade is the whole game.
  let vy = -CONFIG.sinkRate;
  if (state.pitch > 0) {
    vy += state.inThermal
      ? state.pitch * CONFIG.thermalLift
      : state.pitch * 0.9; // a zoom that fades, never a climb
  } else {
    vy += state.pitch * 8.5; // dive
  }
  if (state.speed < CONFIG.stallSpeed) vy -= (CONFIG.stallSpeed - state.speed) * 0.22;
  state.vy = vy;
  state.alt += vy * dt;

  // Speed: dive gains, climb and airbrake spend, drag pulls to trim.
  let accel = (CONFIG.trimSpeed - state.speed) * 0.16;
  accel += -state.pitch * 26;                 // dive +, climb -
  if (input.brake) accel -= 30;               // airbrake: throttle discipline
  if (state.inThermal && state.pitch > 0) accel += 7; // thermal feeds energy
  state.speed = clamp(state.speed + accel * dt, CONFIG.minSpeed, CONFIG.maxSpeed);
  state.stalled = state.speed < CONFIG.stallSpeed;

  // Lateral: bank turns the glider across the valley; heading follows.
  const lateral = state.bank * (state.speed / 3.6) * 0.62 * authority;
  state.x = clamp(state.x + lateral * dt, -CONFIG.valleyHalfWidth, CONFIG.valleyHalfWidth);
  state.heading = 90 + state.bank * 34;

  state.dist += (state.speed / 3.6) * dt;
  extendCourse(state, state.dist + 2600);
  resolveGate(state);
  resolveTerrain(state);

  if (state.daylight <= 0 && !state.over) {
    state.daylight = 0;
    endFlight(state, state.parcels >= CONFIG.winParcels,
      state.parcels >= CONFIG.winParcels
        ? 'Route flown before dark. The valley lights come on below.'
        : 'Dark. The thermals die and the courier glides home empty-handed.');
  }
  return state;
}

// Crossing a ring plane: inside the radius delivers the parcel, outside
// loses it. The fragile shrink is applied exactly once per fragile parcel.
function resolveGate(state) {
  const gate = nextGate(state);
  if (!gate || state.dist < gate.dist) return;
  gate.done = true;
  const dx = state.x - gate.x;
  const dalt = state.alt - gate.alt;
  const inside = Math.hypot(dx, dalt) <= gate.radius;
  gate.hit = inside;
  state.gateCursor += 1;
  if (inside) {
    const wasFragile = state.fragile;
    state.parcels += 1;
    state.streak += 1;
    state.score += wasFragile ? CONFIG.fragileScore : CONFIG.parcelScore;
    state.daylight += CONFIG.daylightPerParcel;
    say(state, wasFragile
      ? `Fragile parcel delivered intact. +${CONFIG.fragileScore}`
      : `Parcel ${state.parcels} delivered. +${CONFIG.daylightPerParcel}s of light`);
    if (state.parcels >= CONFIG.winParcels) {
      endFlight(state, true, 'Ten parcels before dark. Every terrace lamp is lit for you.');
      return;
    }
  } else {
    state.missed += 1;
    state.streak = 0;
    say(state, state.fragile
      ? 'The fragile parcel shatters on a terrace bank.'
      : 'Missed the ring. That parcel goes by mule tomorrow.');
  }
  armNextParcel(state);
}

// Decide what the glider carries next. Every fifth parcel is fragile:
// shrink its ring once, here, and never again for that parcel.
export function armNextParcel(state) {
  const carrying = state.parcels + state.missed + 1;
  state.fragile = carrying % 5 === 0;
  state.fragileShrinkApplied = false;
  const gate = nextGate(state);
  if (state.fragile && gate && !state.fragileShrinkApplied) {
    gate.radius = CONFIG.fragileRadius;
    state.fragileShrinkApplied = true;
    say(state, 'FRAGILE parcel aboard — the ring shrinks. Fly it gentle.');
  }
}

function resolveTerrain(state) {
  const ground = groundHeight(state.dist, state.x);
  state.scraping = false;
  if (state.alt <= ground + 3) {
    state.scraping = true;
    state.hull -= CONFIG.scrapeDamage;
    state.alt = ground + 14;
    state.vy = 3;
    state.speed = Math.max(CONFIG.stallSpeed + 6, state.speed - 18);
    say(state, 'Terrace bank! Hull damaged — climb on the next thermal.');
    if (state.hull <= 0) {
      state.hull = 0;
      endFlight(state, false, 'The glider folds into a flooded terrace. Parcels float home.');
    }
  }
  if (state.alt > 230) state.alt = 230;
}

function say(state, text) {
  state.message = text;
  state.messageTime = 0;
}

function endFlight(state, won, reason) {
  state.over = true;
  state.won = won;
  state.endReason = reason;
}

// Mission line for the HUD: goals change as the route progresses.
export function missionFor(state) {
  if (state.parcels < 4) return `MISSION 1 · Deliver 4 parcels (${state.parcels}/4)`;
  if (state.parcels < 5) return 'MISSION 2 · Fly the FRAGILE parcel through the small ring';
  if (state.parcels < CONFIG.winParcels) {
    return `MISSION 3 · ${CONFIG.winParcels} parcels before dark (${state.parcels}/${CONFIG.winParcels})`;
  }
  return 'ROUTE COMPLETE';
}
