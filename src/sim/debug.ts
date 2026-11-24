import { MINUTES_PER_YEAR } from './constants';
import { startNextGeneration, updateFitnessBonus } from './lifecycle';
import { advanceTo } from './simulate';
import { cutToCaps, setStat } from './stats';
import { syncConditionalTimers } from './timers';
import type { BarStat, GameState, HairStyle, PetType, SimEvent } from './types';

// Debug tools (spec 1: "a way to set stats and force a pet type"). Development builds only.

export type DebugField = BarStat | 'money' | 'age';

/** Set a stat, the money, or the age in years. Rule side effects (collapse, timers, bonuses) follow. */
export function debugSetField(s: GameState, now: number, field: DebugField, value: number): SimEvent[] {
  const events = advanceTo(s, now);
  if (field === 'money') s.stats.money = Math.max(0, Math.floor(value));
  else if (field === 'age') s.minutesAlive = Math.max(0, Math.floor(value)) * MINUTES_PER_YEAR;
  else setStat(s, field, value);
  updateFitnessBonus(s);
  if (s.phase === 'alive') syncConditionalTimers(s);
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

/** Change the current pet's haircut and mustache (7.3), shown from 30 years. */
export function debugSetLook(s: GameState, now: number, hair: HairStyle, mustache: boolean): SimEvent[] {
  const events = advanceTo(s, now);
  s.hair = hair;
  s.mustache = mustache;
  return events;
}

/** Skip straight to a new generation (reset), optionally with a forced type. */
export function debugNewEgg(s: GameState, now: number, petType?: PetType): SimEvent[] {
  const events = advanceTo(s, now);
  startNextGeneration(s, now, events, petType);
  return events;
}
