// Synthesised rotor chop, winch whine and sea wind. No audio files.
export function createAudio() {
  let ctx = null;
  let rotor = null;
  let muted = false;
  function ensure() {
    if (ctx || muted) return;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = 42;
      const chop = ctx.createOscillator();
      chop.frequency.value = 11;
      const chopGain = ctx.createGain();
      chopGain.gain.value = 0.5;
      const gain = ctx.createGain();
      gain.gain.value = 0.045;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      chop.connect(chopGain);
      chopGain.connect(gain.gain);
      osc.connect(filter).connect(gain).connect(ctx.destination);
      osc.start();
      chop.start();
      rotor = { osc, chop, gain };
    } catch { ctx = null; }
  }
  return {
    toggleMute() {
      muted = !muted;
      if (rotor) rotor.gain.gain.value = muted ? 0 : 0.045;
      return muted;
    },
    update(state, input) {
      ensure();
      if (!rotor) return;
      rotor.osc.frequency.value = 40 + Math.abs(state.heli.vs) * 0.5
        + (input.collective > 0 ? 5 : 0);
      rotor.chop.frequency.value = 10.5 + Math.abs(state.wind) * 0.12;
    },
    blip(freq = 880) {
      ensure();
      if (!ctx || muted) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.24);
    },
  };
}
