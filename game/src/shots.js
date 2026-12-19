// Staged screenshot scenes (?shot=cover|title|thermal|end). Each scene
// sets the real physics state to a tense, readable moment and lets the
// normal renderer draw it — no compositing, no borrowed art. The cover
// is the fragile-parcel decision, not a menu.
import { createFlight, armNextParcel } from './physics.js';

export function stageShot(name, seed = 7) {
  const state = createFlight(seed);
  if (name === 'title') return { state, screen: 'title' };

  if (name === 'cover') {
    // The decision the game is about: fragile parcel aboard, ring close
    // and small, daylight nearly gone, thermal off the left wing.
    state.parcels = 4; state.missed = 0; state.score = 480;
    state.daylight = 8.4; state.hull = 84;
    state.dist = 1840; state.x = -6; state.alt = 96;
    state.speed = 118; state.bank = 0.34; state.pitch = 0.35;
    state.vy = 2.8; state.heading = 102; state.inThermal = false;
    state.message = 'Fragile parcel — thread the small ring!';
    state.messageTime = 0;
    placeGate(state, 64, 4, 99);
    armNextParcel(state); // carrying parcel 5: fragile, ring shrinks
    state.message = 'Fragile parcel — thread the small ring!';
    state.messageTime = 0;
    placeThermal(state, 150, -30);
    return { state, screen: 'play' };
  }

  if (name === 'thermal') {
    // Riding a column up toward the next ring, instruments showing it.
    state.parcels = 2; state.score = 240;
    state.daylight = 31.6; state.hull = 100;
    state.dist = 920; state.x = 14; state.alt = 88;
    state.speed = 96; state.bank = -0.22; state.pitch = 0.8;
    state.vy = 6.4; state.heading = 83; state.inThermal = true;
    state.message = 'Thermal! Hold to climb.';
    state.messageTime = 0;
    placeGate(state, 185, 26, 118);
    placeThermal(state, 18, 14);
    return { state, screen: 'play' };
  }

  // end: the route flown, lamps lit below.
  state.parcels = 10; state.missed = 2; state.score = 1520;
  state.daylight = 6.2; state.hull = 68;
  state.dist = 2860; state.x = 0; state.alt = 104;
  state.speed = 108; state.bank = 0.08; state.heading = 93;
  state.over = true; state.won = true;
  state.endReason = 'Ten parcels before dark. Every terrace lamp is lit for you.';
  placeGate(state, 240, -12, 112);
  placeThermal(state, 320, 30);
  return { state, screen: 'end' };
}

function placeGate(state, ahead, x, alt) {
  state.gateCursor = 0;
  state.gates = state.gates.filter((g) => g.dist > state.dist + ahead + 200);
  state.gates.unshift({
    dist: state.dist + ahead, x, alt, radius: 19, done: false, hit: false,
  });
}

function placeThermal(state, ahead, x) {
  state.thermals = state.thermals.filter((t) => t.dist > state.dist + ahead + 200);
  state.thermals.unshift({ dist: state.dist + ahead, x });
}
