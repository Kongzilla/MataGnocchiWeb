import { ENERGY_CAP, STAT_MAX, STAT_MIN, STAT_STEP } from './constants';
import type { BarStat, GameState } from './types';

/** Clamp to 0–5 and snap to the 0.5 grid. */
export function clampStat(value: number): number {
  const snapped = Math.round(value / STAT_STEP) * STAT_STEP;
  return Math.min(STAT_MAX, Math.max(STAT_MIN, snapped));
}

/** The most Energy the pet can have at this Happiness (4.5): 3 at 0, up to 5 from 2. */
export function energyCapAt(happiness: number): number {
  return happiness >= ENERGY_CAP.fullFromHappiness ? STAT_MAX : (ENERGY_CAP.byHappiness[happiness] ?? STAT_MAX);
}

/** The pet's Energy cap right now (4.5). */
export function energyCap(s: GameState): number {
  return energyCapAt(s.stats.happiness);
}

/** Overflow (4.0): a decrease below 0 passes the remainder on to the next stat. */
const OVERFLOW_INTO: Partial<Record<BarStat, BarStat>> = { hunger: 'energy', energy: 'health' };

/** Stats that never decrease. Intelligence only decreases through the Happiness overdraft (4.3). */
const NEVER_DECREASES: ReadonlySet<BarStat> = new Set<BarStat>(['art']);

/**
 * Change a bar stat by `delta`, clamped. Art never decreases.
 * A decrease below 0 of Hunger overflows into Energy, and of Energy into Health.
 * Energy going from above 0 to 0 flags a pending collapse (handled at the next state check).
 * The caps apply (see setStatRaw).
 */
export function changeStat(s: GameState, stat: BarStat, delta: number): void {
  const before = s.stats[stat];
  let after = clampStat(before + delta);
  if (NEVER_DECREASES.has(stat) && after < before) after = before;
  setStatRaw(s, stat, before, after);
  const next = OVERFLOW_INTO[stat];
  const remainder = before + delta;
  if (next && remainder < 0) changeStat(s, next, remainder);
}

/** Set a bar stat directly (debug tools). Same side effects as changeStat, without overflow; may lower any stat. */
export function setStat(s: GameState, stat: BarStat, value: number): void {
  setStatRaw(s, stat, s.stats[stat], clampStat(value));
}

/**
 * Every stat write goes through here, so the caps always hold: Energy never goes above its cap
 * (the excess is lost), and a Happiness change cuts Energy down to the new cap (4.5). The cut is not
 * a decrease that overflows, and the cap is at least 3, so it never collapses.
 */
function setStatRaw(s: GameState, stat: BarStat, before: number, after: number): void {
  s.stats[stat] = stat === 'energy' ? Math.min(after, energyCap(s)) : after;
  if (stat === 'energy' && before > 0 && s.stats.energy === 0) s.pendingCollapse = true;
  if (stat === 'happiness') s.stats.energy = Math.min(s.stats.energy, energyCap(s));
}
