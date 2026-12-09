import {
  EGG_DURATION_MS,
  MINUTE_MS,
  advanceTo,
  ageStepsReached,
  celebrateBirthday,
  createGame,
  debugSetField,
  startAction,
} from '../src/sim';
import type { ActionId, DebugField, GameState, PetType, SimEvent } from '../src/sim';
import { ADULT_FROM_AGE } from '../src/sim/constants';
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

/**
 * A newborn of the given type with some stats set (at minute 0). Its Energy is set to 2, a middle
 * value the action tests build on (a real newborn starts at 5), unless `values` sets it. A pet given
 * an age has had the birthday cakes of the steps it reached (8.5), so it shows the look of its age.
 */
export function pet(type: PetType = 'regular', values: Partial<Record<DebugField, number>> = {}): GameState {
  const s = newborn({ type });
  setStats(s, { energy: 2, ...values });
  if (values.age !== undefined) s.birthdaysCelebrated = ageStepsReached(s);
  return s;
}

/**
 * `pet` with only the first `cakes` birthday cakes played (8.5): the cakes of the steps it reached
 * beyond them are still waiting. Each cake plays through `celebrateBirthday`, at the current time.
 */
export function petWithCakes(
  type: PetType,
  cakes: number,
  values: Partial<Record<DebugField, number>> & { age: number },
): GameState {
  const s = pet(type, values);
  s.birthdaysCelebrated = 0;
  for (let i = 0; i < cakes; i++) {
    const r = celebrateBirthday(s, s.lastSeenAt);
    if (!r.ok) throw new Error(`cake ${i + 1} refused: ${r.reason}`);
  }
  return s;
}

/** `pet` at 20 years, its adult birthday cake played (8.5): adult food (5.3) is offered. */
export function adult(type: PetType = 'regular', values: Partial<Record<DebugField, number>> = {}): GameState {
  return petWithCakes(type, 1, { age: ADULT_FROM_AGE, ...values });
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
  if (last?.type !== 'actionCompleted') throw new Error('no action completed');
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

/**
 * Rig the seeded RNG so that its next rolls land in [value, value + 0.001), in order
 * (e.g. an action's own roll, then the type's extra activity roll). At most 2 values (search cost).
 */
export function rigNextRolls(s: GameState, values: number[]): void {
  if (values.length === 1) {
    rigNextRoll(s, values[0]!);
    return;
  }
  if (values.length !== 2) throw new Error('rigNextRolls supports 1 or 2 rolls');
  const [a, b] = values as [number, number];
  for (let r = 0; r < 2 ** 32; r++) {
    const h = { rng: r };
    const f = randomFloat(h);
    if (f < a || f >= a + 0.001) continue;
    const g = randomFloat(h);
    if (g >= b && g < b + 0.001) {
      s.rng = r;
      return;
    }
  }
  throw new Error(`no RNG state rolls ${values.join(', ')}`);
}

/** How many random numbers were drawn to go from RNG state `from` to `to` (up to 20). */
export function drawsBetween(from: number, to: number): number {
  const h = { rng: from };
  for (let n = 0; n <= 20; n++) {
    if (h.rng === to) return n;
    randomFloat(h);
  }
  throw new Error('more than 20 draws');
}

/** Start `id` at `now`, run to its end, and return how many random numbers its completion drew. */
export function rollsAtCompletion(s: GameState, now: number, id: ActionId): number {
  const endsAt = begin(s, now, id);
  advanceTo(s, endsAt - 1);
  const rng = s.rng;
  advanceTo(s, endsAt);
  return drawsBetween(rng, s.rng);
}

/** Start `id` at `now`, rig the roll(s) made at completion, and run to the end. */
export function performWithRoll(s: GameState, now: number, id: ActionId, roll: number | number[]): SimEvent[] {
  const endsAt = begin(s, now, id);
  advanceTo(s, endsAt - 1);
  rigNextRolls(s, Array.isArray(roll) ? roll : [roll]);
  return advanceTo(s, endsAt);
}
