import {
  AGE_STEP_YEARS,
  BASE_LIFESPAN_YEARS,
  EGG_DURATION_MS,
  FIRST_PET_TYPE,
  INHERITANCE,
  LIFESPAN_BONUS_YEARS,
  MINUTES_PER_YEAR,
  MUSTACHE_CHANCE,
  NATURAL_DEATH_WINDOW_MIN,
  NEXT_PET_TYPE,
  startingStats,
} from './constants';
import { clearQueue } from './queue';
import { randomFloat, randomInt } from './rng';
import type { RngHolder } from './rng';
import { freshTimers, syncConditionalTimers } from './timers';
import { AGE_STAGES, HAIR_STYLES, PET_TYPES } from './types';
import type { InheritedStat } from './constants';
import type { AgeStage, GameState, HairStyle, PetType, SimEvent, Stats } from './types';

// ---------- Age and lifespan (4.8) ----------

export function ageYears(s: GameState): number {
  return Math.floor(s.minutesAlive / MINUTES_PER_YEAR);
}

// ---------- Age steps and birthdays (7.3, 8.5) ----------

/** How many age steps a pet of `minutesAlive` has reached (0 to 2), whether or not their cakes played. */
export function ageStepsReachedAt(minutesAlive: number): number {
  const years = Math.floor(minutesAlive / MINUTES_PER_YEAR);
  return AGE_STEP_YEARS.filter((step) => years >= step).length;
}

export function ageStepsReached(s: GameState): number {
  return ageStepsReachedAt(s.minutesAlive);
}

/** The stage the look shows (7.3): the last step whose birthday cake has played (8.5). */
export function lookStage(s: GameState): AgeStage {
  return AGE_STAGES[s.birthdaysCelebrated]!;
}

/** A living pet has reached a step whose birthday cake hasn't played yet (8.5). */
export function birthdayPending(s: GameState): boolean {
  return s.phase === 'alive' && s.birthdaysCelebrated < ageStepsReached(s);
}

/**
 * How far the pet has come toward its next birthday cake (the birthday bar, 9.2), from 0 to 1: from
 * the last celebrated step (birth before the first) to the next one, in exact minutes, not whole
 * years. 1 while its cake is waiting. Null once every step is celebrated. Frozen with `minutesAlive`.
 */
export function birthdayProgress(s: GameState): number | null {
  const celebrated = s.birthdaysCelebrated;
  const to = AGE_STEP_YEARS[celebrated];
  if (to === undefined) return null;
  const from = celebrated === 0 ? 0 : AGE_STEP_YEARS[celebrated - 1]!;
  const progress = (s.minutesAlive - from * MINUTES_PER_YEAR) / ((to - from) * MINUTES_PER_YEAR);
  return Math.min(1, Math.max(0, progress));
}

export interface LifespanBonuses {
  /** Active while Intelligence is 5 (it can drop: the Happiness overdraft, 4.3, and the old pet's loss, 4.7). */
  intelligence: boolean;
  /** Fitness reached 5; stays while Fitness ≥ 4. */
  fitness: boolean;
  /** Active while Happiness ≥ 4. */
  happiness: boolean;
}

export function lifespanBonuses(s: GameState): LifespanBonuses {
  return {
    intelligence: s.stats.intelligence >= 5,
    fitness: s.fitnessBonusActive,
    happiness: s.stats.happiness >= 4,
  };
}

export function lifespanYears(s: GameState): number {
  const active = Object.values(lifespanBonuses(s)).filter(Boolean).length;
  return BASE_LIFESPAN_YEARS + LIFESPAN_BONUS_YEARS * active;
}

/** The fitness bonus activates at Fitness 5 and is lost below 4; it then needs 5 again. */
export function updateFitnessBonus(s: GameState): void {
  if (s.stats.fitness >= 5) s.fitnessBonusActive = true;
  else if (s.stats.fitness < 4) s.fitnessBonusActive = false;
}

// ---------- Generations, egg and reset (6, 8.1, 8.4) ----------

type LifeFields = Omit<GameState, 'rng' | 'generation' | 'lastSeenAt' | 'away'>;

/** A new pet's look (7.3): one of the haircuts with equal chance, then the rare mustache. */
export type Look = Pick<GameState, 'hair' | 'mustache'>;

/** Rolls the look of a new pet: the haircut first, then the mustache. */
export function rollLook(s: RngHolder): Look {
  const hair = HAIR_STYLES[randomInt(s, 0, HAIR_STYLES.length - 1)]!;
  return { hair, mustache: randomFloat(s) < MUSTACHE_CHANCE };
}

/** The barber's haircut (5.9): one of the others with equal chance, never the current one. */
export function rollNewHaircut(s: RngHolder, current: HairStyle): HairStyle {
  const others = HAIR_STYLES.filter((h) => h !== current);
  return others[randomInt(s, 0, others.length - 1)]!;
}

/** Everything a new life starts with: starting stats, no timers, no bonuses, egg phase. */
function freshLife(petType: PetType, look: Look, now: number): LifeFields {
  return {
    petType,
    ...look,
    phase: 'egg',
    eggStartedAt: now,
    bornAt: null,
    endedAt: null,
    lastTickAt: now,
    minutesAlive: 0,
    stats: startingStats(petType),
    inBed: false,
    timers: freshTimers(),
    pendingCollapse: false,
    autoWakeAtMinute: null,
    fitnessBonusActive: false,
    naturalDeathAtMinute: null,
    hatchAnimationPending: false,
    birthdaysCelebrated: 0,
    action: null,
    minigame: null,
    wantedBoardGame: null,
    craving: null,
    queue: [],
    cooldownUntil: {},
    cakeBonusAt: null,
    saladBonusAt: null,
    walkConsolationAt: null,
    coffeeLog: [],
    cakeLog: [],
    coffeeRushUntil: null,
    protectedUntil: null,
    perfumedUntil: null,
    pettingReadyAt: null,
    ill: null,
    immuneUntil: null,
    sneezing: null,
    unpairedBuskAt: null,
    unpairedOvereatAt: null,
    mealHygieneDue: [],
    workoutCutStored: false,
    workoutCutCooldownEnd: null,
  };
}

/**
 * A brand-new game: generation 1, always Regular, egg appearing at `now`, with a rolled look.
 * `seed` comes from outside the simulation (the only non-seeded randomness).
 * `petType` exists for tests and debug tools only.
 */
export function createGame(seed: number, now: number, petType: PetType = FIRST_PET_TYPE): GameState {
  const holder: RngHolder = { rng: seed >>> 0 };
  const look = rollLook(holder);
  return { rng: holder.rng, generation: 1, lastSeenAt: now, away: false, ...freshLife(petType, look, now) };
}

/** The type weights for the pet after one that reached `ageYears` (6, 8.4). */
export function nextPetTypeWeights(ageYears: number): Readonly<Partial<Record<PetType, number>>> {
  return ageYears < NEXT_PET_TYPE.allTypesFromAge ? NEXT_PET_TYPE.young : NEXT_PET_TYPE.old;
}

/**
 * The next pet's type for a roll in [0, 1) (6, 8.4): the weights for the old pet's age, laid out in
 * PET_TYPES order (easiest first), so the lowest rolls give the easiest type.
 */
export function nextPetType(ageYears: number, roll: number): PetType {
  const weights = nextPetTypeWeights(ageYears);
  const drawn = PET_TYPES.filter((t) => (weights[t] ?? 0) > 0);
  const total = drawn.reduce((sum, t) => sum + weights[t]!, 0);
  let below = 0;
  for (const t of drawn) {
    below += weights[t]!;
    if (roll * total < below) return t;
  }
  return drawn[drawn.length - 1]!; // rounding: a roll just under 1
}

/** Every pet after the first: drawn by the age of the pet before it, read from its frozen state. */
export function rollPetType(s: GameState): PetType {
  return nextPetType(ageYears(s), randomFloat(s));
}

/**
 * What a new pet inherits from these stats (8.4): +0.5 in each of Intelligence, Art and Fitness
 * that is 4 or 4.5, +1 if it is 5.
 */
export function inheritedStats(stats: Stats): Partial<Record<InheritedStat, number>> {
  const out: Partial<Record<InheritedStat, number>> = {};
  for (const k of INHERITANCE.stats) {
    const v = stats[k];
    if (v >= INHERITANCE.fullFrom) out[k] = INHERITANCE.fullBonus;
    else if (v >= INHERITANCE.from) out[k] = INHERITANCE.bonus;
  }
  return out;
}

/**
 * Reset (8.4): starting values, cleared timers and bonuses, generation + 1, new type and look, new egg.
 * `inherit` (after a natural death only): the new pet inherits from the frozen stats of the old one.
 */
export function startNextGeneration(
  s: GameState,
  now: number,
  events: SimEvent[],
  forcedType?: PetType,
  inherit = false,
): void {
  const inherited = inherit ? inheritedStats(s.stats) : {};
  const petType = forcedType ?? rollPetType(s);
  const look = rollLook(s);
  Object.assign(s, freshLife(petType, look, now));
  for (const [k, bonus] of Object.entries(inherited) as [InheritedStat, number][]) s.stats[k] += bonus;
  s.generation += 1;
  events.push({ type: 'eggAppeared', at: now, generation: s.generation, petType, inherited });
}

export function hatchAt(s: GameState): number {
  return s.eggStartedAt + EGG_DURATION_MS;
}

/**
 * Birth at `bornAt` (the end of the 30 s egg, or earlier when the player hatches it, 8.1): all timers
 * and aging start then. The hatching animation becomes pending.
 */
export function hatch(s: GameState, events: SimEvent[], bornAt = hatchAt(s)): void {
  s.phase = 'alive';
  s.bornAt = bornAt;
  s.lastTickAt = bornAt;
  s.hatchAnimationPending = true;
  syncConditionalTimers(s);
  events.push({ type: 'hatched', at: bornAt });
}

// ---------- Deaths (8.2, 8.3) ----------

/** A death interrupts the action or the minigame in progress (no effect, no cost, no cooldown) and clears the queue (5.1). */
function interruptAction(s: GameState, at: number, events: SimEvent[], cause: 'diedOfHealth' | 'departed'): void {
  clearQueue(s, at, events);
  if (s.minigame) {
    const { id: minigame, game } = s.minigame;
    events.push({ type: 'minigameInterrupted', at, minigame, game, cause });
    s.minigame = null;
  }
  if (!s.action) return;
  events.push({ type: 'actionInterrupted', at, action: s.action.id, cause });
  s.action = null;
}

/** Health 0: grave and ghost, everything freezes. Returns true if the pet died. */
export function checkHealthDeath(s: GameState, at: number, events: SimEvent[]): boolean {
  if (s.stats.health > 0) return false;
  interruptAction(s, at, events, 'diedOfHealth');
  s.phase = 'dead';
  s.endedAt = at;
  events.push({ type: 'diedOfHealth', at });
  return true;
}

/** The moment of the scheduled natural death has come (8.2). */
export function naturalDeathDue(s: GameState): boolean {
  return s.naturalDeathAtMinute !== null && s.minutesAlive >= s.naturalDeathAtMinute;
}

/**
 * When Age ≥ lifespan, schedule a natural death at a random minute within the next 24 h.
 * If the lifespan goes back above the Age before then, the scheduled death is cancelled.
 * At the hospital, the pet waits for the end of its visit (5.7, `afterActionEnds`).
 */
export function checkNaturalDeath(s: GameState, at: number, events: SimEvent[]): void {
  updateFitnessBonus(s);
  const age = ageYears(s);
  const lifespan = lifespanYears(s);

  if (s.naturalDeathAtMinute !== null) {
    if (lifespan > age) {
      s.naturalDeathAtMinute = null;
      events.push({ type: 'naturalDeathCancelled', at });
    } else if (naturalDeathDue(s) && s.action?.id !== 'hospital') {
      interruptAction(s, at, events, 'departed');
      s.phase = 'departed';
      s.endedAt = at;
      events.push({ type: 'departed', at });
      return;
    }
  }

  if (s.naturalDeathAtMinute === null && age >= lifespan) {
    s.naturalDeathAtMinute = s.minutesAlive + randomInt(s, 1, NATURAL_DEATH_WINDOW_MIN);
    events.push({ type: 'naturalDeathScheduled', at, atMinute: s.naturalDeathAtMinute });
  }
}
