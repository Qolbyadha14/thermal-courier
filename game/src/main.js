// Thermal Courier main loop: fixed-timestep physics (the same step the
// bot simulation tests), chase-view render, title -> flight -> end
// screens, sound cues on delivery, miss, scrape and stall.
import { createFlight, stepFlight } from './physics.js';
import { drawScene, VIEW_W, VIEW_H } from './render.js';
import { createInput } from './input.js';
import { stageShot } from './shots.js';
import {
  initAudio, setWind, chime, thud, missTone, stallBeep, toggleMute,
} from './audio.js';

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 7);

let state;
let screen;
if (shot) {
  ({ state, screen } = stageShot(shot, seed));
} else {
  state = createFlight(seed);
  screen = 'title';
}
const input = createInput(canvas);
const DT = 1 / 60;
let accumulator = 0;
let last = performance.now();
let prevParcels = state.parcels;
let prevMissed = state.missed;
let prevHull = state.hull;
let stallTick = 0;

function launch() {
  initAudio();
  state = createFlight(seed + Math.floor(state.time));
  screen = 'play';
  prevParcels = 0; prevMissed = 0; prevHull = state.hull;
}

function frame(now) {
  const tick = now;
  let elapsed = Math.min(0.1, (now - last) / 1000);
  last = now;
  const controls = input.poll();
  if (input.consumeMute()) toggleMute();
  if (input.consumeLaunch() && screen !== 'play') launch();

  if (screen === 'play' && !shot) {
    accumulator += elapsed;
    while (accumulator >= DT) {
      stepFlight(state, controls, DT);
      accumulator -= DT;
      if (state.over) { screen = 'end'; break; }
    }
    if (state.parcels > prevParcels) chime(state.parcels % 5 === 0);
    if (state.missed > prevMissed) missTone();
    if (state.hull < prevHull) thud();
    prevParcels = state.parcels;
    prevMissed = state.missed;
    prevHull = state.hull;
    if (state.stalled && tick - stallTick > 700) {
      stallBeep();
      stallTick = tick;
    }
    setWind(state.speed, state.inThermal);
  }

  drawScene(ctx, state, screen, shot ? 4200 : tick);
  if (shot) window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
