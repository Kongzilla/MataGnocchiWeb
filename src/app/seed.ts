/** Seed of a brand-new game: the only randomness outside the seeded RNG (see CLAUDE.md). */
export function randomSeed(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0]!;
}
