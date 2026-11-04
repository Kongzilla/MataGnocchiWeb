import {
  EGG_DURATION_MS,
  MINUTE_MS,
  advanceTo,
  createGame,
  debugSetField,
} from '../src/sim';
import type { DebugField, GameState, PetType, SimEvent } from '../src/sim';

export const T0 = Date.UTC(2026, 0, 1, 12, 0, 0);

/** A pet that has just hatched (minute 0). */
export function newborn(opts: { seed?: number; type?: PetType } = {}): GameState {
  const s = createGame(opts.seed ?? 1, T0, opts.type);
  advanceTo(s, T0 + EGG_DURATION_MS);
  return s;
}

/** Wall-clock ms of a given minute after birth. */
export function at(s: GameState, minute: number): number {
  if (s.bornAt === null) throw new Error('not born');
  return s.bornAt + minute * MINUTE_MS;
}

/** Simulate up to `minute` after birth (of the current pet). */
export function runTo(s: GameState, minute: number): SimEvent[] {
  return advanceTo(s, at(s, minute));
}

/** Set stats at the current simulation time, through the debug path (timers and bonuses follow). */
export function setStats(s: GameState, values: Partial<Record<DebugField, number>>): void {
  for (const [field, value] of Object.entries(values)) {
    debugSetField(s, s.lastSeenAt, field as DebugField, value);
  }
}

/** Wall-clock minutes since birth that have been simulated (differs from minutesAlive if age was edited). */
export function wallMinute(s: GameState): number {
  if (s.bornAt === null) throw new Error('not born');
  return Math.floor((s.lastTickAt - s.bornAt) / MINUTE_MS);
}

/**
 * Life support for long tests: run to `minute` (wall-clock minutes since birth),
 * refilling the given stats every hour.
 */
export function surviveTo(
  s: GameState,
  minute: number,
  refill: Partial<Record<DebugField, number>> = { health: 5, hunger: 4, hygiene: 4, energy: 4 },
): SimEvent[] {
  const events: SimEvent[] = [];
  let m = wallMinute(s);
  while (m < minute && s.phase === 'alive') {
    m = Math.min(minute, (Math.floor(m / 60) + 1) * 60);
    events.push(...runTo(s, m));
    if (s.phase === 'alive') setStats(s, refill);
  }
  return events;
}

/** Stat value after running to a given minute. */
export function statAt(s: GameState, minute: number, stat: keyof GameState['stats']): number {
  runTo(s, minute);
  return s.stats[stat];
}
