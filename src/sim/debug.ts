import { startNextQueued } from './actions';
import { MINUTES_PER_YEAR } from './constants';
import { startSneezing, strike } from './illness';
import { ageStepsReached, startNextGeneration, updateFitnessBonus } from './lifecycle';
import { trimQueue } from './queue';
import { advanceTo } from './simulate';
import { cutToCaps, setStat } from './stats';
import { syncConditionalTimers } from './timers';
import type { BarStat, BoardGame, GameState, HairStyle, IllnessStat, PetType, Recipe, SimEvent } from './types';

// Debug tools (spec 1: "a way to set stats and force a pet type"). Development builds only.

export type DebugField = BarStat | 'money' | 'age';

/**
 * Set a stat, the money, or the age in years. Rule side effects (collapse, timers, bonuses) follow.
 * A younger age takes back the birthdays of the steps it is now below (8.5); an older one leaves
 * the new steps' cakes waiting, so they play.
 */
export function debugSetField(s: GameState, now: number, field: DebugField, value: number): SimEvent[] {
  const events = advanceTo(s, now);
  if (field === 'money') s.stats.money = Math.max(0, Math.floor(value));
  else if (field === 'age') {
    s.minutesAlive = Math.max(0, Math.floor(value)) * MINUTES_PER_YEAR;
    s.birthdaysCelebrated = Math.min(s.birthdaysCelebrated, ageStepsReached(s));
  } else setStat(s, field, value);
  updateFitnessBonus(s);
  trimQueue(s, now, events);
  if (s.phase === 'alive') syncConditionalTimers(s);
  startNextQueued(s, now, events); // a younger age can take back the cake that held it (8.5)
  return events;
}

/** Change the current pet's type. Its stats only change to fit the new type's caps (the anorexic Hunger cap). */
export function debugSetPetType(s: GameState, now: number, petType: PetType): SimEvent[] {
  const events = advanceTo(s, now);
  s.petType = petType;
  cutToCaps(s);
  if (s.phase === 'alive') syncConditionalTimers(s);
  return events;
}

/** Change the current pet's haircut and mustache (7.3), shown from its adult birthday (8.5). */
export function debugSetLook(s: GameState, now: number, hair: HairStyle, mustache: boolean): SimEvent[] {
  const events = advanceTo(s, now);
  s.hair = hair;
  s.mustache = mustache;
  return events;
}

/** Make a living pet fall ill now, on this stat (4.10). An ill one is struck again, on the new stat. */
export function debugFallIll(s: GameState, now: number, stat: IllnessStat): SimEvent[] {
  const events = advanceTo(s, now);
  if (s.phase !== 'alive') return events;
  strike(s, now, events, stat);
  syncConditionalTimers(s);
  return events;
}

/** Make a living, healthy pet catch an illness now (4.10): it sneezes, then falls ill 1 h to 2 h later. */
export function debugSneeze(s: GameState, now: number): SimEvent[] {
  const events = advanceTo(s, now);
  if (s.phase !== 'alive' || s.ill !== null) return events;
  startSneezing(s, now, events);
  syncConditionalTimers(s);
  return events;
}

/** Make the pet healthy again, as if it had never caught anything: no immunity either. */
export function debugCure(s: GameState, now: number): SimEvent[] {
  const events = advanceTo(s, now);
  s.ill = null;
  s.sneezing = null;
  s.immuneUntil = null;
  if (s.phase === 'alive') syncConditionalTimers(s);
  return events;
}

/** The board game the pet wants next (5.6), or null for a random one. A running game goes on. */
export function debugWantBoardGame(s: GameState, now: number, game: BoardGame | null): SimEvent[] {
  const events = advanceTo(s, now);
  s.wantedBoardGame = game;
  return events;
}

/** The dish the pet craves from now on (5.3), or null: the next visit to the kitchen draws one. */
export function debugWantRecipe(s: GameState, now: number, recipe: Recipe | null): SimEvent[] {
  const events = advanceTo(s, now);
  s.craving = recipe === null ? null : { recipe, metAt: null };
  return events;
}

/** Skip straight to a new generation (reset), optionally with a forced type. */
export function debugNewEgg(s: GameState, now: number, petType?: PetType): SimEvent[] {
  const events = advanceTo(s, now);
  startNextGeneration(s, now, events, petType);
  return events;
}
