// Synthesised sound only: a radial engine that follows the throttle,
// wind over the wing, spray hiss from the booms, a chime per plot, a
// buzz for the village fine. No audio files, no network.
let ctx = null;
let windGain = null;
let windFilter = null;
let engineOsc = null;
let engineGain = null;
let sprayGain = null;
let muted = false;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  const len = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  let noiseSeed = 22222; // deterministic noise buffer, no Math.random
  for (let i = 0; i < len; i += 1) {
    noiseSeed = (noiseSeed * 1103515245 + 12345) % 2147483648;
    const white = (noiseSeed / 1073741824) - 1;
    last = (last + 0.03 * white) / 1.03; // brown-ish, like air over a wing
    data[i] = last * 3.2;
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  windFilter = ctx.createBiquadFilter();
  windFilter.type = 'bandpass';
  windFilter.frequency.value = 480;
  windFilter.Q.value = 0.6;
  windGain = ctx.createGain();
  windGain.gain.value = 0.0;
  source.connect(windFilter).connect(windGain).connect(ctx.destination);
  source.start();
  // Spray hiss: the same noise, high-passed, gated by the booms.
  const sprayFilter = ctx.createBiquadFilter();
  sprayFilter.type = 'highpass';
  sprayFilter.frequency.value = 2600;
  sprayGain = ctx.createGain();
  sprayGain.gain.value = 0.0;
  source.connect(sprayFilter).connect(sprayGain).connect(ctx.destination);
  // Engine: a low sawtooth growl whose pitch is the throttle lever.
  engineOsc = ctx.createOscillator();
  engineOsc.type = 'sawtooth';
  engineOsc.frequency.value = 62;
  const engineFilter = ctx.createBiquadFilter();
  engineFilter.type = 'lowpass';
  engineFilter.frequency.value = 420;
  engineGain = ctx.createGain();
  engineGain.gain.value = 0.0;
  engineOsc.connect(engineFilter).connect(engineGain).connect(ctx.destination);
  engineOsc.start();
}

// Called every frame while flying: engine pitch is the throttle,
// wind gain is airspeed, hiss is the spray booms.
export function setEngine(throttle, speedKmh, spraying) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  engineOsc.frequency.setTargetAtTime(52 + throttle * 86, t, 0.12);
  engineGain.gain.setTargetAtTime(0.028 + throttle * 0.05, t, 0.15);
  windGain.gain.setTargetAtTime(0.015 + speedKmh / 1600, t, 0.2);
  windFilter.frequency.setTargetAtTime(340 + speedKmh * 4.2, t, 0.2);
  sprayGain.gain.setTargetAtTime(spraying ? 0.055 : 0.0, t, 0.06);
}

function tone(freq, dur, type, gain, when = 0) {
  if (!ctx || muted) return;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  const t = ctx.currentTime + when;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

export function chime(big) {
  tone(880, 0.35, 'sine', 0.16);
  tone(1318, 0.45, 'sine', 0.13, 0.09);
  if (big) tone(1760, 0.6, 'sine', 0.12, 0.2);
}
export function thud() { tone(82, 0.32, 'triangle', 0.3); } // terrace scrape
export function fineBuzz() { tone(196, 0.4, 'square', 0.09); tone(147, 0.5, 'square', 0.09, 0.14); }
export function stallBeep() { tone(1180, 0.09, 'square', 0.045); }
export function toggleMute() {
  muted = !muted;
  if (windGain) windGain.gain.value = muted ? 0 : 0.05;
  if (engineGain && muted) engineGain.gain.value = 0;
  if (sprayGain && muted) sprayGain.gain.value = 0;
  return muted;
}
