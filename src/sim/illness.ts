import { ILLNESS, LIFESPAN_BONUS_YEARS } from './constants';
import { ageYears, lifespanBonuses, lifespanYears } from './lifecycle';
import { randomInt } from './rng';
import { changeStat, cutToCaps } from './stats';
import { ILLNESS_STATS } from './types';
import type { BarStat, GameState, IllnessStat, SimEvent } from './types';

// The illness (4.10, 5.7): what the strike takes, and the cure. Its Health loss is a timer (`illnessLoss`),
// its cap is one of the stats' caps (stats.ts).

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

/** A completed visit (5.7) heals an ill pet, which is then immune for a while. A healthy one gets nothing. */
export function cureIllness(s: GameState, by: 'doctor' | 'hospital', at: number, events: SimEvent[]): void {
  if (s.ill === null) return;
  s.ill = null;
  s.immuneUntil = at + ILLNESS.immuneMs;
  events.push({ type: 'cured', at, by });
}
