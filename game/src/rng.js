// Deterministic seeded random: the same seed always lays out the same
// valley, rings and thermals, so a run can be replayed and unit-tested.
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return function next() {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

// Stable hash for scenery cells (field colours, village lights): pure
// function of the cell coordinates, no state, no clock, no Math.random.
export function cellHash(a, b) {
  let h = (a * 374761393 + b * 668265263) >>> 0;
  h = (h ^ (h >> 13)) >>> 0;
  h = Math.imul(h, 1274126177) >>> 0;
  return ((h ^ (h >> 16)) >>> 0) / 4294967296;
}
