// Synthesised sound only: wind that rises with speed, a chime per
// delivery, a soft thud for a terrace scrape. No audio files, no network.
let ctx = null;
let windGain = null;
let windFilter = null;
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
  let noiseSeed = 22222; // deterministic wind buffer, no Math.random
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
}

export function setWind(speedKmh, inThermal) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  windGain.gain.setTargetAtTime(0.02 + speedKmh / 1400, t, 0.2);
  windFilter.frequency.setTargetAtTime(
    320 + speedKmh * 4.4 + (inThermal ? 180 : 0), t, 0.2);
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

export function chime(fragile) {
  tone(880, 0.35, 'sine', 0.16);
  tone(1318, 0.45, 'sine', 0.13, 0.09);
  if (fragile) tone(1760, 0.6, 'sine', 0.12, 0.2);
}

export function thud() { tone(82, 0.32, 'triangle', 0.3); } // terrace scrape
export function missTone() { tone(330, 0.3, 'sine', 0.1); tone(247, 0.42, 'sine', 0.1, 0.12); }
export function stallBeep() { tone(1180, 0.09, 'square', 0.045); }

export function toggleMute() {
  muted = !muted;
  if (windGain) windGain.gain.value = muted ? 0 : 0.05;
  return muted;
}
