/**
 * Seeded RNG (mulberry32). Its whole state is one uint32 stored in the save,
 * so a reload replays exactly the same random events.
 */
export interface RngHolder {
  rng: number;
}

export function nextUint32(h: RngHolder): number {
  h.rng = (h.rng + 0x6d2b79f5) >>> 0;
  let t = h.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return (t ^ (t >>> 14)) >>> 0;
}

/** Uniform float in [0, 1). */
export function randomFloat(h: RngHolder): number {
  return nextUint32(h) / 4294967296;
}

/** Uniform integer in [min, max], both inclusive. */
export function randomInt(h: RngHolder, min: number, max: number): number {
  return min + Math.floor(randomFloat(h) * (max - min + 1));
}
