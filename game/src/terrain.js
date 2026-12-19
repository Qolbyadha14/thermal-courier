// The valley: rice terraces stepping up both sides of a river at dusk.
// Pure functions of distance and lateral offset — the physics core asks
// for ground height, the renderer asks for terrace bands, both agree.
import { cellHash } from './rng.js';

// Ground height in metres. The river flat sits near 0; terraces climb in
// flat steps toward the valley walls, higher the further from centre.
export function groundHeight(dist, x) {
  const ax = Math.abs(x);
  const wall = Math.max(0, ax - 26);
  const step = Math.floor(wall / 9);
  const terrace = step * 7.5;
  const undulation = Math.sin(dist / 340 + Math.sign(x) * 1.7) * 4;
  return Math.max(0, terrace + undulation * Math.min(1, wall / 30));
}

// Which terrace band a point belongs to (for colouring the steps).
export function terraceBand(dist, x) {
  return Math.floor(Math.max(0, Math.abs(x) - 26) / 9);
}

// A field patch colour index: flooded mirror, young green, ripe gold.
export function fieldKind(row, col) {
  const h = cellHash(row, col);
  if (h < 0.34) return 0; // flooded, reflects the sky
  if (h < 0.72) return 1; // young rice green
  return 2;               // ripe gold
}

// Village light positions along the river, deterministic per segment:
// lamps come on as the daylight gauge falls, which is the game's clock.
export function villageLights(segment) {
  const lights = [];
  const n = 3 + Math.floor(cellHash(segment, 91) * 5);
  for (let i = 0; i < n; i += 1) {
    lights.push({
      x: (cellHash(segment, i * 3 + 1) - 0.5) * 44,
      along: cellHash(segment, i * 3 + 2),
      warm: cellHash(segment, i * 3 + 3),
    });
  }
  return lights;
}
