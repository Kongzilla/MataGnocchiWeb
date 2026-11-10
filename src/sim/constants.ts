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

// ---------- Actions (section 5, type changes from section 6) ----------

export const SECOND_MS = 1000;
export const HOUR_MS = 60 * MINUTE_MS;

/** Food (5.3). `hunger` is the Hunger gain. Coffee is not a meal (no Hygiene cost). */
export const FOOD = {
  burger: { durationMs: 30 * SECOND_MS, cost: 3, hunger: 3.5 },
  cake: { durationMs: 10 * SECOND_MS, cost: 2, hunger: 1.5 },
  salad: { durationMs: 20 * SECOND_MS, cost: 1, hunger: 2.5 },
  coffee: { durationMs: 5 * SECOND_MS, cost: 5, hunger: 0.5 },
} as const;
export const MEAL_HYGIENE_COST = 0.5;
export const COFFEE_ENERGY = 1;
/** Food is refused when Happiness is below this (4.3). */
export const FOOD_MIN_HAPPINESS = 2;
export const CAKE_HAPPINESS_BONUS = 0.5;
export const SALAD_HEALTH_BONUS = 0.5;
export const FOOD_BONUS_WINDOW_MS = 24 * HOUR_MS;
/** Overeating (4.2): a meal pushing Hunger at least this far above the maximum. */
export const OVEREAT_MARGIN = 1;
export const OVEREAT_FITNESS_LOSS = 0.5;
export const OVEREAT_FITNESS_LOSS_HYPERPHAGIC = 1;

/** Power nap (5.4): refused when Energy >= maxEnergy. */
export const POWER_NAP = { durationMs: 15 * MINUTE_MS, cooldownMs: 3 * HOUR_MS, maxEnergy: 4, energy: 1 } as const;

/** Bath (5.5): +0.5 Hygiene per full 5 s, stops after 50 s. */
export const BATH = { stepMs: 5 * SECOND_MS, durationMs: 50 * SECOND_MS, hygienePerStep: 0.5 } as const;

/** Activities (5.6). */
export const READING = { durationMs: 8 * MINUTE_MS, cooldownMs: 3 * HOUR_MS, intelligence: 0.5, happiness: 0.5 } as const;
export const VIDEO_GAMES = { durationMs: 4 * MINUTE_MS, cooldownMs: 3 * HOUR_MS, happiness: 0.5 } as const;
export const VIDEO_GAMES_NERD = { happiness: 1, intelligence: 0.5 } as const;
export const WORKOUT = {
  durationMs: 6 * MINUTE_MS,
  cooldownMs: 3 * HOUR_MS,
  fitness: 0.5,
  energy: -0.5,
  hunger: -1,
  hygiene: -2,
  /** No Fitness if Hunger is below this at the start (4.6). */
  minHungerForFitness: 2,
} as const;
export const WORKOUT_ACTIVE = { durationMs: 3 * MINUTE_MS, energy: 0, happiness: 0.5 } as const;
export const ARTS = { durationMs: 20 * MINUTE_MS, cooldownMs: 6 * HOUR_MS, happiness: 0.5, intelligence: 0.5, energy: -0.5 } as const;
export const ARTS_ARTISTIC = { durationMs: 15 * MINUTE_MS, cooldownMs: 4 * HOUR_MS, happiness: 1, money: 1 } as const;
export const ARTS_NERD_ENERGY = 0;

/** Healing (5.7). Doctor is refused at Health 5, therapy at Happiness 5. */
export const DOCTOR = { durationMs: 10 * MINUTE_MS, cost: 4, cooldownMs: 6 * HOUR_MS, health: 1 } as const;
export const THERAPY = { durationMs: 5 * MINUTE_MS, cost: 6, cooldownMs: 6 * HOUR_MS, happiness: 1.5 } as const;

/** Work (5.8). Pay = basePay + floor(Intelligence) for the desk job, + floor(Fitness) for manual labor. */
export const DESK_JOB = { durationMs: 15 * MINUTE_MS, cooldownMs: 4 * HOUR_MS, basePay: 2, energy: -0.5 } as const;
export const MANUAL_LABOR = {
  durationMs: 15 * MINUTE_MS,
  cooldownMs: 4 * HOUR_MS,
  basePay: 1,
  energy: -1,
  /** Energy cost at Fitness >= FIT_THRESHOLD. */
  energyFit: -0.5,
  hunger: -1,
} as const;
export const MANUAL_LABOR_ACTIVE = { energy: -0.5, energyFit: 0 } as const;
export const MANUAL_LABOR_NERD_HAPPINESS = -0.5;
/** Artistic type: desk job and manual labor cost this much Happiness. */
export const WORK_ARTISTIC_HAPPINESS = -1;

/** Fitness from which the pet counts as "fit" (4.6). */
export const FIT_THRESHOLD = 4;
/** Depressive type: no Happiness gain above this, except through therapy (6). */
export const DEPRESSIVE_HAPPINESS_CAP = 3.5;
