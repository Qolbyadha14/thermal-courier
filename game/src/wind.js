// Crosswind model: calm for the first three plots, then a gusting
// side wind for the rest of the sortie. Pure function of distance and
// progress — no clock, no unseeded random — so the bot simulation and
// the browser feel exactly the same gusts, and a run can be replayed.
//
// Returns lateral drift in metres per second (positive pushes the
// aircraft toward +x). The pilot compensates with bank; the HUD arrow
// shows the same number this function returns.
export function windAt(dist, plotsDone) {
  if (plotsDone < 3) {
    // Mission 1: a breath of air so the gauge is alive, nothing more.
    return Math.sin(dist / 300) * 0.8;
  }
  // Mission 2 onward: a steady crosswind that veers along the valley,
  // with sharper gusts layered on top. Peaks near 9 m/s — enough to
  // blow an uncorrected spray pass off the plot, never enough to make
  // the plot unreachable with honest bank.
  const steady = 5.2 * Math.sin(dist / 430 + 0.6);
  const gust = 2.6 * Math.sin(dist / 61) + 1.4 * Math.sin(dist / 23 + 1.9);
  return steady + gust;
}

// Compass-style label for the HUD: which way the drift pushes you,
// in words a first-time pilot acts on without thinking.
export function windLabel(wind) {
  const strength = Math.abs(wind);
  if (strength < 1.2) return 'calm';
  return wind > 0 ? 'pushing right' : 'pushing left';
}
