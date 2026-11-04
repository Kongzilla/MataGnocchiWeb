import type { PetType, Stats } from './types';

// Every number here comes from docs/spec.md.

export const MINUTE_MS = 60_000;
export const EGG_DURATION_MS = 30_000; // 8.1
export const HATCH_ANIMATION_WINDOW_MS = 10 * MINUTE_MS; // 8.1

export const STAT_MIN = 0;
export const STAT_MAX = 5;
export const STAT_STEP = 0.5;

/**
 * Timer progress unit: one period = TIMER_UNITS. 7200 is the LCM of every rule period
 * below, so each minute adds the whole number TIMER_UNITS / period and the arithmetic is exact.
 */
export const TIMER_UNITS = 7200;

/** Rule periods in minutes (section 4). */
export const PERIOD_MIN = {
  hungerAwake: 60,
  hungerAsleep: 180,
  hungerHyperphagic: 45,
  hygiene: 60,
  energyDecay: 75,
  energyDecayVeryFit: 90,
  energyRegen: 60,
  energyRegenSad: 90,
  healthRegen: 60,
  starving: 60,
  filthy: 60,
  happinessDecay: 12 * 60,
  fitnessDecay: 24 * 60,
  randomSleep: 60,
} as const;

export const DECAY_STEP = 0.5;
export const H5_EXHAUSTED_LOSS = 0.5;

export const RANDOM_SLEEP_CHANCE = 0.25; // 4.3
export const AUTO_WAKE_DELAY_MIN = { min: 30, max: 120 } as const; // 4.5
/** Going to bed is only allowed when Energy < this. */
export const BED_ENERGY_LIMIT = 3;
/** The player can only wake the pet when Energy >= this. */
export const WAKE_MIN_ENERGY = 0.5;

export const MINUTES_PER_YEAR = 120; // 4.8
export const BASE_LIFESPAN_YEARS = 60;
export const LIFESPAN_BONUS_YEARS = 12;
export const NATURAL_DEATH_WINDOW_MIN = 24 * 60;

export const FIRST_PET_TYPE: PetType = 'regular';

/** Starting values (section 2 and section 6). */
export function startingStats(type: PetType): Stats {
  return {
    health: 2,
    hunger: 2,
    happiness: type === 'anorexic' ? 3 : 2,
    hygiene: 2,
    energy: 2,
    fitness: 0,
    intelligence: 0,
    money: 5,
  };
}
