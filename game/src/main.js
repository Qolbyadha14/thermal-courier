// Winch Over Blackcliff — game loop, fixed timestep, phase changes.
import { createSortie, stepSortie } from './physics.js';
import { drawFrame } from './render.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const audio = createAudio();
let state = createSortie();

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) stageShot(state, shot);

addEventListener('keydown', (e) => {
  if (e.code === 'Enter' && state.phase === 'title') {
    state = createSortie();
    state.phase = 'flying';
  }
  if (e.code === 'KeyR' && (state.phase === 'won' || state.phase === 'lost')) {
    state = createSortie();
    state.phase = 'flying';
  }
  if (e.code === 'KeyM') audio.toggleMute();
});

const DT = 1 / 60;
let acc = 0;
let last = performance.now();
function frame(now) {
  acc += Math.min(0.1, (now - last) / 1000);
  last = now;
  const controls = input.read();
  while (acc >= DT) {
    const before = state.events.length;
    if (!shot) stepSortie(state, controls, DT);
    else state.time += DT;
    if (state.events.length > before) audio.blip(760);
    acc -= DT;
  }
  if (state.phase === 'title') state.time += DT;
  audio.update(state, controls);
  drawFrame(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
