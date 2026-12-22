import { ADULT_FROM_AGE, ILLNESS, LIFESPAN_BONUS_YEARS, MINUTE_MS } from './constants';
import { ageYears, lifespanBonuses, lifespanYears } from './lifecycle';
import { randomFloat, randomInt } from './rng';
import { changeStat, cutToCaps } from './stats';
import { stepTimer } from './timers';
import { ILLNESS_STATS } from './types';
import type { BarStat, GameState, IllnessStat, SimEvent } from './types';

// The illness (4.10, 5.7): how the pet catches it, what the strike takes, and the cure. The count and the Health
// loss are timers (`illnessCount`, `illnessLoss`), the cap is one of the stats' caps (stats.ts).

/** The chance that a full count gives an illness (4.10): it grows with the age in years. */
export function illnessChance(age: number): number {
  const steps = Math.floor(Math.max(0, age - ADULT_FROM_AGE) / ILLNESS.stepYears);
  return ILLNESS.chance + steps * ILLNESS.chancePerStep;
}

/** The pet has caught it: it sneezes until the illness strikes, one random number later. */
export function startSneezing(s: GameState, at: number, events: SimEvent[]): void {
  const minutes = randomInt(s, ILLNESS.sneezeMin.min, ILLNESS.sneezeMin.max);
  s.sneezing = { strikesAt: at + minutes * MINUTE_MS, seen: !s.away };
  events.push({ type: 'sneezing', at });
}

/**
 * The minute's illness check (4.10): the strike when its moment has come, for a pet the player has seen
 * sneezing, else the count, and a roll each time it is full.
 */
export function checkIllness(s: GameState, at: number, events: SimEvent[]): void {
  if (s.sneezing?.seen && at >= s.sneezing.strikesAt) strike(s, at, events);
  else if (stepTimer(s, 'illnessCount') && randomFloat(s) < illnessChance(ageYears(s))) startSneezing(s, at, events);
}

/** The player is back (4.10): from the first return on, a pet that sneezes can fall ill, an hour later at the soonest. */
export function seeSneezing(s: GameState, now: number): void {
  if (!s.sneezing || s.sneezing.seen) return;
  s.sneezing = { strikesAt: Math.max(s.sneezing.strikesAt, now + ILLNESS.returnMs), seen: true };
}

/** The vitamins and the doctor stop the sneezing (5.7), so the illness never strikes. False when there was none. */
export function stopSneezing(s: GameState, by: 'doctor' | 'vitamins', at: number, events: SimEvent[]): boolean {
  if (!s.sneezing) return false;
  s.sneezing = null;
  events.push({ type: 'sneezingStopped', at, by });
  return true;
}

/**
 * The Happiness lifespan bonus is all that keeps the pet alive (4.8): without it, its age would reach its
 * lifespan. The illness then leaves the Happiness alone.
 */
export function happinessKeepsAlive(s: GameState): boolean {
  return lifespanBonuses(s).happiness && ageYears(s) >= lifespanYears(s) - LIFESPAN_BONUS_YEARS;
}

/** A loss that stops at `floor`: it never overflows, and a stat already at or below it doesn't change. */
function lose(s: GameState, stat: BarStat, amount: number, floor: number): void {
  const value = s.stats[stat];
  if (value > floor) changeStat(s, stat, Math.max(floor, value - amount) - value);
}

const floorOf = (stat: IllnessStat): number => (stat === 'energy' ? ILLNESS.energyFloor : 0);

/**
 * The illness strikes (4.10): Health, two of the four stats a little, then the main one, which it caps until
 * the cure. It draws the main stat, then which of the three others is spared (nothing when the Happiness is
 * protected: there are only two). It never kills, and never makes the pet collapse. `forced`: the main stat, for the debug tools.
 */
export function strike(s: GameState, at: number, events: SimEvent[], forced?: IllnessStat): void {
  const open = happinessKeepsAlive(s) ? ILLNESS_STATS.filter((k) => k !== 'happiness') : ILLNESS_STATS;
  const above = open.filter((k) => s.stats[k] > ILLNESS.above);
  const pool = above.length > 0 ? above : open;
  const stat = forced ?? pool[randomInt(s, 0, pool.length - 1)]!;
  let others = open.filter((k) => k !== stat);
  if (others.length > ILLNESS.others.count) {
    const spared = randomInt(s, 0, others.length - 1);
    others = others.filter((_, i) => i !== spared);
  }

  lose(s, 'health', ILLNESS.health, ILLNESS.healthFloor);
  for (const k of others) lose(s, k, ILLNESS.others.loss, floorOf(k));
  lose(s, stat, ILLNESS.main, floorOf(stat));
  s.sneezing = null;
  s.ill = stat;
  cutToCaps(s);
  events.push({ type: 'fellIll', at, stat, others });
}

/**
 * A completed visit (5.7) heals an ill pet, and the doctor's also stops the sneezing. Either way the pet is then
 * immune for a while. A healthy one gets nothing.
 */
export function cureIllness(s: GameState, by: 'doctor' | 'hospital', at: number, events: SimEvent[]): void {
  if (s.ill !== null) {
    s.ill = null;
    events.push({ type: 'cured', at, by });
  } else if (by === 'hospital' || !stopSneezing(s, by, at, events)) return;
  s.immuneUntil = at + ILLNESS.immuneMs;
}
