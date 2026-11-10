import {
  EGG_DURATION_MS,
  MINUTE_MS,
  advanceTo,
  createGame,
  debugSetField,
  startAction,
} from '../src/sim';
import type { ActionId, DebugField, GameState, PetType, SimEvent } from '../src/sim';
import { randomFloat } from '../src/sim/rng';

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

/** A newborn of the given type with some stats set (at minute 0). */
export function pet(type: PetType = 'regular', values: Partial<Record<DebugField, number>> = {}): GameState {
  const s = newborn({ type });
  setStats(s, values);
  return s;
}

/** Start an action at `now` (must be accepted). Returns the time it ends. */
export function begin(s: GameState, now: number, id: ActionId): number {
  const r = startAction(s, now, id);
  if (!r.ok) throw new Error(`${id} refused: ${r.reason}`);
  return s.action!.endsAt;
}

/** Start an action at `now` and run until it ends. Returns the events from the end. */
export function perform(s: GameState, now: number, id: ActionId): SimEvent[] {
  const endsAt = begin(s, now, id);
  return advanceTo(s, endsAt);
}

/** Stat deltas reported by the last actionCompleted event. */
export function completedChanges(events: SimEvent[]): Record<string, number> {
  const done = events.filter((e) => e.type === 'actionCompleted');
  const last = done[done.length - 1];
  if (!last || last.type !== 'actionCompleted') throw new Error('no action completed');
  return last.changes;
}

/**
 * Rig the seeded RNG so that its next roll (randomFloat) lands in [value, value + 0.001).
 * A roll succeeds when it is below the chance, so rigging `chance - 0.001` succeeds and `chance` fails.
 */
export function rigNextRoll(s: GameState, value: number): void {
  for (let r = 0; r < 2 ** 32; r++) {
    const f = randomFloat({ rng: r });
    if (f >= value && f < value + 0.001) {
      s.rng = r;
      return;
    }
  }
  throw new Error(`no RNG state rolls ${value}`);
}

/** Start `id` at `now`, rig the roll made at completion, and run to the end. */
export function performWithRoll(s: GameState, now: number, id: ActionId, roll: number): SimEvent[] {
  const endsAt = begin(s, now, id);
  advanceTo(s, endsAt - 1);
  rigNextRoll(s, roll);
  return advanceTo(s, endsAt);
}
