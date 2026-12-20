// Random looks that nothing saves (the idle trips, an outing's variants): they come from a hash of a
// moment, so the same moment always gives the same look. No game randomness, never Math.random.

/** A 32-bit hash of two numbers (their whole parts), well mixed (murmur3's finalizer). */
export function hash2(a: number, b: number): number {
  let h = ((Math.floor(a) % 4294967296) >>> 0) ^ Math.imul(Math.floor(b) >>> 0, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

/** A whole number in [min, max], from its own hash of `hash`: one `field` per value drawn from it. */
export function pick(hash: number, field: number, [min, max]: readonly [number, number]): number {
  return min + (hash2(hash, field) % (max - min + 1));
}
