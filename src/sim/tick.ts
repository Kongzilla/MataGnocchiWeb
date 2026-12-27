import { startNextQueued } from './actions';
import { healthRegenAmount, isPerfumed } from './conditions';
import { DECAY_STEP, MEAL_HYGIENE, MINUTE_MS, PERFUME } from './constants';
import { checkIllness } from './illness';
import { checkHealthDeath, checkNaturalDeath } from './lifecycle';
import { trimQueue } from './queue';
import { checkAutoWake, checkAwayBedtime, checkCollapse, checkRandomSleep } from './sleep';
import { changeStat } from './stats';
import { stepTimer, syncConditionalTimers } from './timers';
import type { GameState, SimEvent } from './types';

/**
 * Simulate one minute of a living pet, in the order of spec 3.3.
 * Each rule reads the live state at the moment it is processed.
 */
export function tick(s: GameState, events: SimEvent[]): void {
  s.lastTickAt += MINUTE_MS;
  s.minutesAlive += 1;
  const at = s.lastTickAt;

  // 1. Complete any action whose timer has ended: advanceTo processes action events due
  //    at or before this minute before calling tick().

  // 2. Passive losses.
  // Passive Hunger and Energy decays stop at 0 (no overflow, 4.0); reaching 0 still collapses.
  if (stepTimer(s, 'hungerDecay') && s.stats.hunger > 0) changeStat(s, 'hunger', -DECAY_STEP);
  if (stepTimer(s, 'hygieneDecay')) changeStat(s, 'hygiene', -DECAY_STEP);
  applyDueMealHygiene(s, at);
  if (stepTimer(s, 'energyDecay') && s.stats.energy > 0) changeStat(s, 'energy', -DECAY_STEP);
  if (stepTimer(s, 'happinessDecay')) changeStat(s, 'happiness', -DECAY_STEP);
  if (stepTimer(s, 'fitnessDecay')) changeStat(s, 'fitness', -DECAY_STEP);
  if (stepTimer(s, 'intelligenceDecay')) changeStat(s, 'intelligence', -DECAY_STEP);
  if (stepTimer(s, 'fameDecay')) changeStat(s, 'fame', -DECAY_STEP); // 4.11, stops at 0
  if (stepTimer(s, 'starving')) changeStat(s, 'health', -DECAY_STEP); // H3
  if (stepTimer(s, 'filthy')) changeStat(s, 'health', -DECAY_STEP); // H4
  if (stepTimer(s, 'miserable')) changeStat(s, 'health', -DECAY_STEP); // H6
  if (stepTimer(s, 'lowEnergy')) changeStat(s, 'health', -DECAY_STEP); // H7
  if (stepTimer(s, 'illnessLoss')) changeStat(s, 'health', -DECAY_STEP); // 4.10

  // 3. Passive gains. The Happiness one first: the Energy cap it lifts (4.5) applies to this
  // minute's energy regen. It stops at 2, below every type cap (4.3), so it needs no gainHappiness.
  if (stepTimer(s, 'happinessRegen')) changeStat(s, 'happiness', DECAY_STEP);
  if (stepTimer(s, 'energyRegen')) changeStat(s, 'energy', DECAY_STEP);
  if (stepTimer(s, 'healthRegen')) changeStat(s, 'health', healthRegenAmount(s)); // H1 / H1b / H2

  // 4. State checks: illness, energy collapse, away bedtime, auto-wake, random sleep, health death, natural death.
  checkIllness(s, at, events);
  checkCollapse(s, at, events);
  checkAwayBedtime(s, at, events);
  checkAutoWake(s, at, events);
  checkRandomSleep(s, at, events);
  if (checkHealthDeath(s, at, events)) return; // everything freezes
  checkNaturalDeath(s, at, events);

  trimQueue(s, at, events);
  syncConditionalTimers(s);
  startNextQueued(s, at, events); // after an auto-wake (5.1)
}

/**
 * The meals' delayed Hygiene losses (4.4) due by the end of this minute: −0.5 each (nothing at
 * Hygiene 0, which doesn't overflow, nor when it falls due while the pet is perfumed), then forgotten.
 * A perfume used later in the same minute doesn't save the ones due before it.
 */
function applyDueMealHygiene(s: GameState, at: number): void {
  if (!s.mealHygieneDue.some((t) => t <= at)) return;
  const perfumedFrom = s.perfumedUntil === null ? Infinity : s.perfumedUntil - PERFUME.protectionMs;
  for (const t of s.mealHygieneDue) {
    if (t <= at && !(t >= perfumedFrom && isPerfumed(s, t))) changeStat(s, 'hygiene', -MEAL_HYGIENE.delayedCost);
  }
  s.mealHygieneDue = s.mealHygieneDue.filter((t) => t > at);
}
