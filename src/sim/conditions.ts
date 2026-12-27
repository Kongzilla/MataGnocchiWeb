import {
  BED_ENERGY_LIMIT,
  COFFEE_RUSH,
  ENERGY_DECAY_ADULT_EXTRA,
  ENERGY_DECAY_CUT,
  HAPPINESS_SLEEP_REGEN_BELOW,
  HAPPINESS_DECAY_CUT,
  ILLNESS,
  HEALTH_REGEN,
  PERIOD_MIN,
  POWER_NAP,
  STAT_MAX,
} from './constants';
import { ILLNESS_STATS, MINIGAME_IDS } from './types';
import type { ChoiceId, GameState, MinigameId, TimerKey } from './types';

/** "Awake" means not sleeping in bed and not in a power nap. */
export function isAsleep(s: GameState): boolean {
  return s.inBed || s.action?.id === 'powerNap';
}

/** Busy with a timed action (including the power nap and the bath) or a minigame (5.1). */
export function isBusy(s: GameState): boolean {
  return s.action !== null || s.minigame !== null;
}

/** A menu choice that is a minigame, not a timed action (5.1). */
export function isMinigame(id: ChoiceId): id is MinigameId {
  return (MINIGAME_IDS as readonly ChoiceId[]).includes(id);
}

/** Adult or old: the adult birthday cake has played (8.5). The age in years doesn't matter. */
export function isAdult(s: GameState): boolean {
  return s.birthdaysCelebrated >= 1;
}

/** Old: the old birthday cake has played too (8.5). */
export function isOld(s: GameState): boolean {
  return s.birthdaysCelebrated >= 2;
}

/** The health regen rule that applies right now (4.1), or null for none. */
export type HealthRegenRule = 'h2' | 'h1' | 'h1b';

/**
 * The health regen rule that applies right now (4.1), best first:
 * H2: Hunger = 5 AND Happiness ≥ 2 AND Energy ≥ 2 (+1 every hour)
 * H1: Hunger ≥ 2.5 AND Happiness ≥ 0.5 AND Energy ≥ 2 (+0.5 every hour; so Hunger 5 with
 *     Happiness 0.5 to 1.5 is H1)
 * H1b: the same as H1 below Energy 2 (+0.5 every 2 h; Hunger 5 and Happiness ≥ 2 too), for a young
 *     pet only: from the adult cake there is none, and H7 (`lowEnergy`) takes Health instead
 * None at all while the pet is ill (4.10).
 */
export function healthRegenRule(s: GameState): HealthRegenRule | null {
  const { hunger, happiness, energy } = s.stats;
  if (s.ill !== null) return null;
  if (hunger < HEALTH_REGEN.h1MinHunger || happiness < HEALTH_REGEN.h1MinHappiness) return null;
  if (energy < HEALTH_REGEN.minEnergy) return isAdult(s) ? null : 'h1b';
  return hunger === STAT_MAX && happiness >= HEALTH_REGEN.h2MinHappiness ? 'h2' : 'h1';
}

/** Health regen amount if a regen tick fired right now: +1 for H2, +0.5 for H1 and H1b, else 0. */
export function healthRegenAmount(s: GameState): number {
  const rule = healthRegenRule(s);
  return rule === null ? 0 : rule === 'h2' ? 1 : 0.5;
}

/**
 * The coffee rush (4.5) is on for the minute being simulated. During a tick, `lastTickAt` is the
 * minute being ticked: a minute ending before `coffeeRushUntil` is faster, one ending exactly on it
 * is not.
 */
export function inCoffeeRush(s: GameState): boolean {
  return s.coffeeRushUntil !== null && s.lastTickAt < s.coffeeRushUntil;
}

/**
 * The vitamins' protection (4.1, 5.7) is on for the minute being simulated: same boundary as the
 * coffee rush, a minute ending exactly on `protectedUntil` is no longer protected.
 */
export function isProtected(s: GameState): boolean {
  return s.protectedUntil !== null && s.lastTickAt < s.protectedUntil;
}

/**
 * The perfume keeps the Hygiene (4.4) at the time `at`: an action's end, a meal's delayed loss, or by default the
 * minute being simulated (the same boundary as the vitamins' protection).
 */
export function isPerfumed(s: GameState, at: number = s.lastTickAt): boolean {
  return s.perfumedUntil !== null && at < s.perfumedUntil;
}

/** A cured pet can't catch an illness for a while (4.10): the same boundary as the vitamins' protection. */
export function isImmune(s: GameState): boolean {
  return s.immuneUntil !== null && s.lastTickAt < s.immuneUntil;
}

/** Well enough to catch an illness (4.10): Health and any 3 of the four stats it can strike are above 3. */
export function illnessQualifies(s: GameState): boolean {
  const { above, otherStats } = ILLNESS;
  return s.stats.health > above && ILLNESS_STATS.filter((k) => s.stats[k] > above).length >= otherStats;
}

/**
 * Going to bed (by the player) needs Energy below this (4.5): 3, or 1 during a coffee rush. The
 * same rush check as the energy decay, so the menu, the commands and the decay agree.
 */
export function bedEnergyLimit(s: GameState): number {
  return inCoffeeRush(s) ? COFFEE_RUSH.sleepBelowEnergy : BED_ENERGY_LIMIT;
}

/** A power nap needs Energy below this (5.4): 4, or 1 during a coffee rush. */
export function napEnergyLimit(s: GameState): number {
  return inCoffeeRush(s) ? COFFEE_RUSH.sleepBelowEnergy : POWER_NAP.maxEnergy;
}

/**
 * A paused timer keeps its progress and gains none, unlike one whose condition is false (it resets).
 * The old pet's Intelligence loss counts the time awake (4.7), and the vitamins pause every passive
 * Health loss (4.1), as the perfume does the Hygiene's (4.4). The count toward an illness only runs while the pet is well enough, and unprotected (4.10).
 */
export function isPaused(s: GameState, key: TimerKey): boolean {
  switch (key) {
    case 'intelligenceDecay':
      return isAsleep(s);
    case 'hygieneDecay':
      return isPerfumed(s);
    case 'starving':
    case 'filthy':
    case 'miserable':
    case 'lowEnergy':
      return isProtected(s);
    case 'illnessCount':
      return !illnessQualifies(s) || isProtected(s);
    default:
      return false;
  }
}

/**
 * The current period (minutes) of a timer, or null when a conditional rule's condition is false.
 * Rate changes (same timer, different period) keep the fractional progress.
 */
export function currentPeriod(s: GameState, key: TimerKey): number | null {
  const { stats } = s;
  const asleep = isAsleep(s);
  switch (key) {
    case 'hungerDecay':
      if (asleep) return PERIOD_MIN.hungerAsleep;
      if (s.petType === 'hyperphagic' && stats.happiness < 3) return PERIOD_MIN.hungerHyperphagic;
      return PERIOD_MIN.hungerAwake;
    case 'hygieneDecay':
      return PERIOD_MIN.hygiene;
    case 'fitnessDecay':
      return isOld(s) ? PERIOD_MIN.fitnessDecayOld : PERIOD_MIN.fitnessDecay;
    case 'intelligenceDecay':
      return isOld(s) ? PERIOD_MIN.intelligenceDecay : null; // paused asleep: isPaused
    case 'fameDecay':
      return isAdult(s) ? PERIOD_MIN.fameDecay : null; // never paused (4.11)
    case 'energyDecay': {
      if (asleep) return null;
      const base = stats.fitness >= 5 ? PERIOD_MIN.energyDecayVeryFit : PERIOD_MIN.energyDecay;
      return (
        base +
        (isAdult(s) ? ENERGY_DECAY_ADULT_EXTRA : 0) -
        (stats.hunger === 0 ? ENERGY_DECAY_CUT.starving : 0) -
        (inCoffeeRush(s) ? ENERGY_DECAY_CUT.coffeeRush : 0)
      );
    }
    case 'happinessDecay': {
      // Unconditional, awake or asleep, whatever the Fitness; faster at Hunger 0 and, awake, when
      // dirty and from the adult cake (4.3).
      const cut = HAPPINESS_DECAY_CUT;
      if (asleep) return PERIOD_MIN.happinessDecay - (stats.hunger === 0 ? cut.starvingAsleep : 0);
      return (
        (isAdult(s) ? PERIOD_MIN.happinessDecayAdultAwake : PERIOD_MIN.happinessDecay) -
        (stats.hunger === 0 ? cut.starvingAwake : 0) -
        (stats.hygiene < cut.filthyBelowHygiene ? cut.filthyAwake : 0)
      );
    }
    case 'starving':
      return stats.hunger === 0 ? PERIOD_MIN.starving : null;
    case 'filthy':
      return stats.hygiene === 0 ? PERIOD_MIN.filthy : null;
    case 'miserable':
      return stats.happiness === 0 ? PERIOD_MIN.miserable : null;
    case 'lowEnergy':
      // H7: whatever the Hunger and the Happiness, awake or asleep. The old cake is a rate change.
      if (!isAdult(s) || stats.energy >= HEALTH_REGEN.minEnergy) return null;
      return isOld(s) ? PERIOD_MIN.lowEnergyOld : PERIOD_MIN.lowEnergyAdult;
    case 'illnessCount':
      // Not being well enough only pauses it (isPaused).
      return isAdult(s) && s.sneezing === null && s.ill === null && !isImmune(s) ? PERIOD_MIN.illnessCount : null;
    case 'illnessLoss':
      return s.ill !== null ? PERIOD_MIN.illnessLoss : null;
    case 'energyRegen':
      if (!asleep) return null;
      return stats.happiness >= 2 ? PERIOD_MIN.energyRegen : PERIOD_MIN.energyRegenSad;
    case 'happinessRegen':
      // Whatever the Energy, so it keeps going once Energy is full (4.3).
      return asleep && stats.happiness < HAPPINESS_SLEEP_REGEN_BELOW ? PERIOD_MIN.happinessRegen : null;
    case 'healthRegen': {
      // H1, H1b and H2 share the timer: switching between them is a rate change that keeps the progress.
      const rule = healthRegenRule(s);
      if (rule === null) return null;
      return rule === 'h2'
        ? PERIOD_MIN.healthRegenH2
        : rule === 'h1'
          ? PERIOD_MIN.healthRegenH1
          : PERIOD_MIN.healthRegenH1b;
    }
    case 'randomSleep':
      // Being busy doesn't reset this timer: a roll that lands during an action is skipped.
      return stats.happiness < 1 && !asleep ? PERIOD_MIN.randomSleep : null;
  }
}
