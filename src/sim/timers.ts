import { currentPeriod, isPaused } from './conditions';
import { TIMER_UNITS } from './constants';
import type { ConditionalTimerKey, GameState, TimerKey, Timers } from './types';

export const UNCONDITIONAL_TIMERS = ['hungerDecay', 'hygieneDecay', 'fitnessDecay', 'happinessDecay'] as const;
export const CONDITIONAL_TIMERS: readonly ConditionalTimerKey[] = [
  'energyDecay',
  'starving',
  'filthy',
  'miserable',
  'lowEnergy',
  'intelligenceDecay',
  'fameDecay',
  'illnessCount',
  'illnessLoss',
  'energyRegen',
  'happinessRegen',
  'healthRegen',
  'randomSleep',
];
export const ALL_TIMERS: readonly TimerKey[] = [...UNCONDITIONAL_TIMERS, ...CONDITIONAL_TIMERS];

export function freshTimers(): Timers {
  return {
    hungerDecay: 0,
    hygieneDecay: 0,
    fitnessDecay: 0,
    happinessDecay: 0,
    energyDecay: null,
    starving: null,
    filthy: null,
    miserable: null,
    lowEnergy: null,
    intelligenceDecay: null,
    fameDecay: null,
    illnessCount: null,
    illnessLoss: null,
    energyRegen: null,
    happinessRegen: null,
    healthRegen: null,
    randomSleep: null,
  };
}

/** Progress added per minute for a period, as a whole number of units. */
export function unitsPerMinute(periodMin: number): number {
  const step = TIMER_UNITS / periodMin;
  if (!Number.isInteger(step)) throw new Error(`Period ${periodMin} min does not divide TIMER_UNITS`);
  return step;
}

function timerSlots(s: GameState): Record<TimerKey, number | null> {
  return s.timers as unknown as Record<TimerKey, number | null>;
}

/**
 * Advance one timer by one simulated minute, using the live state for its condition and rate.
 * - Condition false: the timer resets (null).
 * - Condition seen true for the first time: the timer starts at 0 and gains nothing this minute,
 *   so the first effect lands exactly one full period after the condition became true.
 * - Paused: the timer keeps its progress and gains nothing.
 * Returns true when the effect fires.
 */
export function stepTimer(s: GameState, key: TimerKey): boolean {
  const slots = timerSlots(s);
  const period = currentPeriod(s, key);
  if (period === null) {
    slots[key] = null;
    return false;
  }
  const current = slots[key];
  if (current === null) {
    slots[key] = 0;
    return false;
  }
  if (isPaused(s, key)) return false;
  const next = current + unitsPerMinute(period);
  if (next >= TIMER_UNITS) {
    slots[key] = next - TIMER_UNITS;
    return true;
  }
  slots[key] = next;
  return false;
}

/**
 * Start or reset conditional timers to match the current state.
 * Runs after every tick and every command, so timers start/reset at the moment a condition changes.
 */
export function syncConditionalTimers(s: GameState): void {
  const slots = timerSlots(s);
  for (const key of CONDITIONAL_TIMERS) {
    const period = currentPeriod(s, key);
    if (period === null) slots[key] = null;
    else if (slots[key] === null) slots[key] = 0;
  }
}

export interface TimerInfo {
  key: TimerKey;
  /** null = conditional timer inactive. */
  progress: number | null;
  /** Current period in minutes, null when the condition is false. */
  periodMin: number | null;
  /** Fraction of the period completed (0–1). */
  fraction: number | null;
  /** Minutes until it fires at the current rate (ignoring future rate changes), null while inactive or paused. */
  minutesUntilFire: number | null;
}

export function timerInfo(s: GameState, key: TimerKey): TimerInfo {
  const progress = timerSlots(s)[key];
  const periodMin = currentPeriod(s, key);
  if (progress === null || periodMin === null) {
    return { key, progress, periodMin, fraction: null, minutesUntilFire: null };
  }
  return {
    key,
    progress,
    periodMin,
    fraction: progress / TIMER_UNITS,
    minutesUntilFire: isPaused(s, key) ? null : Math.ceil((TIMER_UNITS - progress) / unitsPerMinute(periodMin)),
  };
}
