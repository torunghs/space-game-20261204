// LUMEN DRIFT — seeded randomness.
// One job: deterministic numbers, so a screenshot seed always builds the same sector.

/** Mulberry32: a small seeded generator with a long, even period. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A float in [min, max) from a seeded generator. */
export function randomRange(rng, min, max) {
  return min + rng() * (max - min);
}

/** An integer in [min, max] from a seeded generator. */
export function randomInt(rng, min, max) {
  return Math.floor(randomRange(rng, min, max + 1));
}

/** One element of an array, picked by a seeded generator. */
export function randomPick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

/** A stable seed from a short string, for named sectors. */
export function hashSeed(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
