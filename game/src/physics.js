// Flight model: helicopter + swinging winch stretcher (pendulum).
// Pure and deterministic — fixed timestep, no clock, no random.
import { CONFIG } from './config.js';
import { buildCoast, activeClimber, nearestPad, MISSIONS, missionRescued } from './rescue.js';
import { windAt } from './wind.js';

export function createSortie() {
  return {
    time: 0,
    mission: 0,
    phase: 'title', // title | flying | won | lost
    message: '',
    score: 0,
    rescuedTotal: 0,
    coast: buildCoast(),
    heli: {
      s: 240, lat: -6, alt: 64, vs: 0, vlat: 0, valt: 0,
      heading: 18, fuel: 100, hull: 100, landed: false,
    },
    winch: { len: 6, angle: 0, angVel: 0, carrying: null },
    wind: 0,
    events: [],
  };
}

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

// Where the stretcher hangs right now, in coast coordinates.
export function stretcherPos(state) {
  const h = state.heli;
  const w = state.winch;
  return {
    s: h.s + Math.sin(w.angle) * w.len * 0.55,
    lat: h.lat + Math.sin(w.angle) * w.len,
    alt: h.alt - Math.cos(w.angle) * w.len,
  };
}

export function speedKmh(state) {
  const h = state.heli;
  return Math.hypot(h.vs, h.vlat) * 3.6;
}

// input: {collective, lateral, forward, winch} each -1..1 (winch +1 out)
export function stepSortie(state, input, dt) {
  if (state.phase !== 'flying') return state;
  state.time += dt;
  state.events = [];
  const h = state.heli;
  const w = state.winch;
  state.wind = windAt(state);

  // --- helicopter velocity chases the pilot's demand, wind shoves ---
  const wantVs = input.forward * CONFIG.maxSpeed;
  const wantVlat = input.lateral * CONFIG.maxLateral + state.wind * 0.55;
  const wantValt = input.collective * CONFIG.maxClimb;
  const ease = 1 - Math.exp(-dt * 1.6);
  h.vs += (wantVs - h.vs) * ease;
  h.vlat += (wantVlat - h.vlat) * ease;
  h.valt += (wantValt - h.valt) * (1 - Math.exp(-dt * 2.2));
  h.s = clamp(h.s + h.vs * dt, 60, CONFIG.coastLength - 60);
  h.lat = clamp(h.lat + h.vlat * dt, -95, CONFIG.cliffLat + 14);
  h.alt += h.valt * dt;
  h.heading = 18 + h.vlat * 1.4 + h.vs * 0.12;

  // --- fuel: hover is thirsty, fast forward flight thirstier ---
  const burn = CONFIG.fuelBurnHover
    + CONFIG.fuelBurnFast * Math.abs(h.vs) / CONFIG.maxSpeed
    + (w.carrying ? 0.12 : 0);
  h.fuel = Math.max(0, h.fuel - burn * dt);
  if (h.fuel <= 0) {
    h.valt -= 9 * dt;
    if (h.alt <= 4) return lose(state, 'Fuel dry — ditched in the surf');
  }

  // --- winch cable and pendulum swing ---
  w.len = clamp(w.len + input.winch * CONFIG.winchRate * dt, 4, CONFIG.winchMax);
  const pendAccel = -(9.81 / Math.max(6, w.len)) * Math.sin(w.angle)
    - h.vlat * 0.045 - state.wind * 0.012;
  w.angVel += pendAccel * dt;
  w.angVel *= Math.exp(-dt * 0.55);
  w.angle = clamp(w.angle + w.angVel * dt, -0.85, 0.85);

  const hook = stretcherPos(state);
  const slow = Math.hypot(h.vs, h.vlat) < CONFIG.attachSpeed;

  // --- hook a waiting climber ---
  const target = activeClimber(state);
  if (!w.carrying && target && slow
      && Math.hypot(hook.s - target.s, hook.lat - target.lat) < CONFIG.attachRadius
      && Math.abs(hook.alt - target.alt) < 13) {
    w.carrying = target;
    target.state = 'carrying';
    state.score += 100;
    state.events.push(`Hooked ${target.name} — lift slow, mind the swing`);
  }

  // --- deliver to a pad: low, slow, stretcher over the circle ---
  const { pad, d: padDist } = nearestPad(state);
  const overPad = Math.hypot(hook.s - pad.s, hook.lat - pad.lat) < CONFIG.padRadius;
  if (w.carrying && overPad && hook.alt - pad.alt < 16 && slow) {
    const gentle = Math.abs(h.valt) < 2.5 && Math.abs(w.angle) < 0.25;
    w.carrying.state = 'rescued';
    state.rescuedTotal += 1;
    state.score += CONFIG.scoreRescue + (gentle ? CONFIG.scoreGentle : 0);
    state.events.push(gentle
      ? `${w.carrying.name} delivered gently +${CONFIG.scoreRescue + CONFIG.scoreGentle}`
      : `${w.carrying.name} delivered +${CONFIG.scoreRescue}`);
    w.carrying = null;
    w.len = Math.min(w.len, 18);
    if (missionRescued(state) >= MISSIONS[state.mission].rescues) {
      if (state.mission >= MISSIONS.length - 1) {
        state.phase = 'won';
        state.score += Math.round(h.fuel * 4 + h.hull * 3);
        state.message = 'All five climbers safe. Blackcliff crew stands down.';
      } else {
        state.mission += 1;
        h.fuel = Math.min(100, h.fuel + 60);
        state.events.push(MISSIONS[state.mission].title);
      }
    }
  }

  // --- landing on a pad refuels and patches the hull ---
  h.landed = false;
  if (padDist < CONFIG.padRadius && h.alt - pad.alt < 7
      && Math.hypot(h.vs, h.vlat) < 4 && h.valt <= 0.5) {
    h.alt = pad.alt + 5;
    h.valt = 0;
    h.landed = true;
    if (h.fuel < 100 || h.hull < 100) state.events.push('On the pad — fuel and patches');
    h.fuel = Math.min(100, h.fuel + 26 * dt);
    h.hull = Math.min(100, h.hull + 14 * dt);
  }

  // --- hazards: rock face, sea, stretcher dragging the cliff ---
  if (h.lat > CONFIG.cliffLat - 4 && h.alt < CONFIG.cliffTop) {
    h.hull -= CONFIG.hullCliffHit * dt * 2.2;
    h.vlat = -Math.abs(h.vlat) - 3;
    h.lat = CONFIG.cliffLat - 5;
    state.events.push('ROTOR NEAR ROCK — hull damage');
    if (h.hull <= 0) return lose(state, 'Clipped the cliff face');
  }
  if (h.alt <= 3 && !h.landed) return lose(state, 'Into the sea');
  if (w.carrying && hook.lat > CONFIG.cliffLat + 2 && hook.alt < CONFIG.cliffTop) {
    state.score = Math.max(0, state.score - 40 * dt);
    state.events.push('Stretcher scraping rock!');
  }
  return state;
}

function lose(state, why) {
  state.phase = 'lost';
  state.message = why;
  return state;
}
