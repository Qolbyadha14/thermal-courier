// The valley: green paddy terraces stepping up both sides of a river
// in clear morning light. Pure functions of distance and lateral
// offset — the physics core asks for ground height, the renderer asks
// for terrace bands, both agree.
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

// A field patch colour index: flooded sky-blue, lush green, young
// yellow-green. Morning light: flooded steps mirror a blue sky.
export function fieldKind(row, col) {
  const h = cellHash(row, col);
  if (h < 0.34) return 0; // flooded, reflects the blue sky
  if (h < 0.72) return 1; // lush paddy green
  return 2;               // young yellow-green shoots
}

// Terrace-first colouring: the crop is chosen by terrace LEVEL, so
// each step reads as one long contour ribbon running up the valley
// wall instead of a checkerboard of square patches. The pattern
// rotates slowly along the valley (rowBlock changes every few rows)
// and the two walls are offset, so flooded sky-blue strips alternate
// with green steps without ever forming a uniform grid. The flat
// valley floor (band 0, beside the river) stays mostly flooded/green.
export function terraceKind(band, rowBlock, side) {
  if (band === 0) return cellHash(rowBlock, side * 7 + 3) < 0.38 ? 0 : 1;
  const cycle = [1, 0, 1, 2, 1, 2]; // green-dominant, flooded as accent
  const shift = Math.floor(cellHash(rowBlock, side * 13 + band) * 3);
  return cycle[(band + shift + (side > 0 ? 2 : 0)) % cycle.length];
}

// Farm hut positions along the river, deterministic per segment:
// white walls and red roofs in the morning sun. The no-spray village
// zones (spray.js) get a denser cluster drawn inside their outline.
export function hutClusters(segment) {
  const huts = [];
  const n = 3 + Math.floor(cellHash(segment, 91) * 5);
  for (let i = 0; i < n; i += 1) {
    huts.push({
      x: (cellHash(segment, i * 3 + 1) - 0.5) * 44,
      along: cellHash(segment, i * 3 + 2),
      warm: cellHash(segment, i * 3 + 3),
    });
  }
  return huts;
}

// Palm clusters on the terrace bunds: deterministic per segment,
// planted on the steps (|x| 30-68) with an occasional tree by the river.
// They give the valley scale and place — a checkerboard has neither.
// Pure function of the segment, like the village lights.
export function palmClusters(segment) {
  const palms = [];
  const n = 6 + Math.floor(cellHash(segment, 57) * 4);
  for (let i = 0; i < n; i += 1) {
    const side = cellHash(segment, i * 5 + 11) < 0.5 ? -1 : 1;
    const onStep = cellHash(segment, i * 5 + 12) < 0.82;
    palms.push({
      x: side * (onStep ? 30 + cellHash(segment, i * 5 + 13) * 38
        : 17 + cellHash(segment, i * 5 + 13) * 7),
      along: cellHash(segment, i * 5 + 14),
      lean: (cellHash(segment, i * 5 + 15) - 0.5) * 0.7,
      tall: 0.8 + cellHash(segment, i * 5 + 16) * 0.55,
    });
  }
  return palms;
}
