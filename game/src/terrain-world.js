// AURORA POST — built in-window 2026-12-20 by builder A (data & physics).
// Deterministic fjord world: flat sea-ice floor, mountain walls both sides,
// beacon rings down the valley, a lamp-lit snow strip at the far end.
// Same seed + sortie always builds the same valley (replays stay honest).

// Small fast seeded PRNG; identical sequence on every platform.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Valley profile across x: ice floor near 0 until |x| ~ 240 m, then walls
// climb steeply toward plateau height. Sine ridges along z break up the
// silhouette; a hash of the seed shifts ridge phase so valleys differ.
export function terrainHeight(x, z, seed = 1) {
  const ax = Math.abs(x);
  if (ax < 230) {
    // Frozen fjord: pressure ridges and snow drifts, never more than ~2 m.
    return Math.max(0,
      Math.sin(z * 0.011 + seed) * 0.7 +
      Math.sin(x * 0.05 + z * 0.004) * 0.5);
  }
  const t = (ax - 230) / 900;                       // 0 at shore, 1 at plateau
  const wall = Math.pow(Math.min(t, 1.25), 1.7) * 640;
  const ridgePhase = (seed % 97) * 0.37;
  const ridges =
    Math.sin(z * 0.0016 + ridgePhase + Math.sign(x) * 1.7) * 90 +
    Math.sin(z * 0.006 + x * 0.002 + ridgePhase) * 38 +
    Math.sin((x + z) * 0.013) * 14;
  // Valley narrows and opens along its length so no two legs look alike.
  const pinch = Math.sin(z * 0.00045 + ridgePhase) * 60 * Math.min(t, 1);
  return Math.max(0, wall + ridges * Math.min(t * 1.6, 1) + pinch);
}

// Build one sortie's world. Length scales with the sortie's distance so a
// 9 km hop is a short valley and the 25 km finale is the full fjord.
export function buildWorld(sortie, seed) {
  const rng = mulberry32(seed);
  const length = Math.round(6000 + clamp01((sortie.distanceKm - 9) / 16) * 3500);

  // Rings: both legs' counts, spread from climb-out to short final. The
  // lateral offset follows a seeded sine so the line weaves between walls;
  // altitude undulates 90..320 m, then the last two rings step down onto
  // the runway centreline as an instrument approach in the dark.
  const ringTotal = sortie.legs.reduce((sum, leg) => sum + leg.rings, 0);
  const weavePhase = rng() * Math.PI * 2;
  const weaveFreq = 1.6 + rng() * 1.2;
  const altPhase = rng() * Math.PI * 2;
  const rings = [];
  for (let i = 0; i < ringTotal; i++) {
    const f = ringTotal === 1 ? 0.5 : i / (ringTotal - 1);
    const z = 650 + f * (length - 1750);
    let x = Math.sin(weavePhase + f * Math.PI * 2 * weaveFreq) * 260;
    let y = 205 + Math.sin(altPhase + f * Math.PI * 3) * 105 + (rng() - 0.5) * 30;
    y = clamp(y, 90, 320);
    if (i >= ringTotal - 2) {
      // Final approach gates: centred, descending, unmissable in whiteout.
      const step = ringTotal - 1 - i;               // 1 then 0
      x = 0;
      y = 52 + step * 58;                           // 110 m, then 52 m over the threshold
    }
    rings.push({ x: Math.round(x), y: Math.round(y), z: Math.round(z), r: 26, hit: false });
  }

  // Mountain peaks dressing both walls; heights echo the terrain profile so
  // meshes sit on the ground instead of floating over it.
  const peaks = [];
  for (let i = 0; i < 40; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const z = (i / 40) * length + (rng() - 0.5) * 260;
    const x = side * (520 + rng() * 620);
    peaks.push({
      x: Math.round(x),
      z: Math.round(z),
      h: Math.round(340 + rng() * 420),
      w: Math.round(300 + rng() * 380),
      side,
    });
  }

  // Beacon lamp string along the ice: pairs of lamps every 240 m that the
  // renderer lights up as rings are threaded ("the next stretch wakes").
  const lights = [];
  for (let z = 200; z < length - 150; z += 240) {
    lights.push({ x: -34, z });
    lights.push({ x: 34, z: z + 120 });
  }

  return {
    seed,
    length,
    rings,
    runway: { x: 0, z: length - 700, length: 900, width: 46, heading: 0 },
    peaks,
    lights,
    start: { x: 0, y: 2, z: 0, heading: 0 },
  };
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const clamp01 = (v) => clamp(v, 0, 1);
