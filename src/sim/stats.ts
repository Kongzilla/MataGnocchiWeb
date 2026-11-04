import { STAT_MAX, STAT_MIN, STAT_STEP } from './constants';
import type { BarStat, GameState } from './types';

/** Clamp to 0–5 and snap to the 0.5 grid. */
export function clampStat(value: number): number {
  const snapped = Math.round(value / STAT_STEP) * STAT_STEP;
  return Math.min(STAT_MAX, Math.max(STAT_MIN, snapped));
}

/**
 * Change a bar stat by `delta`, clamped. Intelligence never decreases.
 * Energy reaching 0 flags a pending collapse (handled at the next state check).
 */
export function changeStat(s: GameState, stat: BarStat, delta: number): void {
  const before = s.stats[stat];
  let after = clampStat(before + delta);
  if (stat === 'intelligence' && after < before) after = before;
  setStatRaw(s, stat, before, after);
}

/** Set a bar stat directly (debug tools). Same side effects as changeStat, but may lower intelligence. */
export function setStat(s: GameState, stat: BarStat, value: number): void {
  setStatRaw(s, stat, s.stats[stat], clampStat(value));
}

function setStatRaw(s: GameState, stat: BarStat, before: number, after: number): void {
  s.stats[stat] = after;
  if (stat === 'energy' && before > 0 && after === 0) s.pendingCollapse = true;
}
