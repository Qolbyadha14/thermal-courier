// Paddy Duster main loop: fixed-timestep physics (the same step the
// bot simulation tests), chase-view render, title -> flight -> end
// screens, engine/spray sound following the throttle and the booms.
import { createSortie, stepSortie } from './physics.js';
import { drawScene, VIEW_W, VIEW_H } from './render.js';
import { createInput } from './input.js';
import { stageShot } from './shots.js';
import {
  initAudio, setEngine, chime, thud, fineBuzz, stallBeep, toggleMute,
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
  state = createSortie(seed);
  screen = 'title';
}
const input = createInput(canvas);
const DT = 1 / 60;
let accumulator = 0;
let last = performance.now();
let prevPlots = state.plots;
let prevFines = state.fines;
let prevHull = state.hull;
let stallTick = 0;

function launch() {
  initAudio();
  state = createSortie(seed + Math.floor(state.time));
  screen = 'play';
  prevPlots = 0; prevFines = 0; prevHull = state.hull;
}

// One animation frame: fixed-step physics, sound cues on events,
// then render. In shot mode physics is frozen and only render runs.
function frame(now) {
  const tick = now;
  const elapsed = Math.min(0.1, (now - last) / 1000);
  last = now;
  const controls = input.poll(state.throttle);
  if (input.consumeMute()) toggleMute();
  if (input.consumeLaunch() && screen !== 'play') launch();

  if (screen === 'play' && !shot) {
    accumulator += elapsed;
    while (accumulator >= DT) {
      stepSortie(state, controls, DT);
      accumulator -= DT;
      if (state.over) { screen = 'end'; break; }
    }
    if (state.plots > prevPlots) chime(state.plots % 3 === 0);
    if (state.fines > prevFines) fineBuzz();
    if (state.hull < prevHull) thud();
    prevPlots = state.plots;
    prevFines = state.fines;
    prevHull = state.hull;
    if (state.stalled && tick - stallTick > 700) {
      stallBeep();
      stallTick = tick;
    }
    setEngine(state.throttle, state.speed, state.spraying);
  }

  drawScene(ctx, state, screen, shot ? 4200 : tick);
  if (shot) window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
