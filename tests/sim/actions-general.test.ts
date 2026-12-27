import { describe, expect, it } from 'vitest';
import {
  ACTION_IDS,
  HOUR_MS,
  MINUTE_MS,
  OLD_FROM_AGE,
  READING,
  actionOffered,
  actionStatus,
  advanceTo,
  busyInfo,
  cancelAction,
  createGame,
  debugNewEgg,
  debugSetField,
  deserialize,
  goToBed,
  inCoffeeHaste,
  isAsleep,
  isBusy,
  serialize,
  WALL_CLOCK_FIELDS,
  startAction,
  wakeUp,
} from '../../src/sim';
import type { ActionId, GameState, WallClockField } from '../../src/sim';
import { T0, at, begin, perform, pet, petWithCakes, runTo, setStats, adult } from '../helpers';

describe('5.1 One action at a time, busy state', () => {
  it('an action makes the pet busy until it ends; nothing else can start', () => {
    const s = pet();
    const endsAt = begin(s, at(s, 1), 'reading');
    expect(endsAt).toBe(at(s, 1) + READING.durationMs);
    expect(isBusy(s)).toBe(true);
    expect(actionStatus(s, at(s, 1), 'bath')).toEqual({ kind: 'unavailable', reason: 'busy' });
    expect(startAction(s, at(s, 2), 'bath')).toMatchObject({ ok: false, reason: 'busy', headShake: false });
    expect(goToBed(s, at(s, 3))).toMatchObject({ ok: false, reason: 'busy' });

    advanceTo(s, endsAt - 1);
    expect(isBusy(s)).toBe(true);
    advanceTo(s, endsAt);
    expect(isBusy(s)).toBe(false);
  });

  it('busyInfo gives the remaining time for the pie clock (9.4)', () => {
    const s = pet();
    const start = at(s, 1);
    begin(s, start, 'reading');
    expect(busyInfo(s, start)).toMatchObject({ action: 'reading', remainingMs: 12 * MINUTE_MS, fractionRemaining: 1 });
    expect(busyInfo(s, start + 3 * MINUTE_MS)?.fractionRemaining).toBeCloseTo(0.75);
    advanceTo(s, start + 12 * MINUTE_MS);
    expect(busyInfo(s, start + 12 * MINUTE_MS)).toBeNull();
  });

  it('is timed to the millisecond, not rounded to minutes', () => {
    const s = adult();
    const start = at(s, 1) + 12_345;
    begin(s, start, 'coffee');
    advanceTo(s, start + 4_999);
    expect(s.stats.energy).toBe(2);
    const events = advanceTo(s, start + 5_000);
    expect(s.stats.energy).toBe(3);
    expect(events).toContainEqual(expect.objectContaining({ type: 'actionCompleted', at: start + 5_000 }));
  });

  it('costs and effects apply only when the action completes', () => {
    const s = pet();
    begin(s, at(s, 1), 'burger');
    advanceTo(s, at(s, 1) + 29_999);
    expect(s.stats).toMatchObject({ money: 8, hunger: 2, hygiene: 2 });
    advanceTo(s, at(s, 1) + 30_000);
    expect(s.stats).toMatchObject({ money: 5, hunger: 5, hygiene: 1 });
  });

  it('no actions are available while not alive', () => {
    const s = createGame(1, T0);
    expect(actionStatus(s, T0, 'bath')).toEqual({ kind: 'unavailable', reason: 'not-alive' });
    expect(startAction(s, T0, 'bath')).toMatchObject({ ok: false, reason: 'not-alive', headShake: false });
  });

  it('no actions are available in bed before the adult cake, only Wake up', () => {
    const s = pet();
    goToBed(s, at(s, 1));
    for (const id of ACTION_IDS) {
      if (!actionOffered(s, id)) continue; // not in a young pet's menu at all
      expect(actionStatus(s, at(s, 1), id)).toEqual({ kind: 'unavailable', reason: 'asleep' });
    }
    expect(startAction(s, at(s, 1), 'reading')).toMatchObject({ ok: false, reason: 'asleep', headShake: false });
    expect(wakeUp(s, at(s, 2)).ok).toBe(true);
    expect(startAction(s, at(s, 2), 'reading').ok).toBe(true);
  });
});

describe('5.1 Cooldowns', () => {
  it('start when the action completes and last exactly their duration', () => {
    const s = pet();
    perform(s, at(s, 1), 'reading');
    const completedAt = at(s, 1) + READING.durationMs;
    expect(s.cooldownUntil.reading).toBe(completedAt + 4 * HOUR_MS);
    expect(actionStatus(s, completedAt, 'reading')).toEqual({ kind: 'cooldown', readyAt: completedAt + 4 * HOUR_MS });
    expect(startAction(s, completedAt + 1000, 'reading')).toMatchObject({
      ok: false,
      reason: 'cooldown',
      headShake: false,
    });
    advanceTo(s, completedAt + 4 * HOUR_MS - 1);
    expect(actionStatus(s, completedAt + 4 * HOUR_MS - 1, 'reading').kind).toBe('cooldown');
    advanceTo(s, completedAt + 4 * HOUR_MS);
    expect(actionStatus(s, completedAt + 4 * HOUR_MS, 'reading').kind).toBe('available');
  });

  it('each action has its own cooldown', () => {
    const s = pet();
    perform(s, at(s, 1), 'reading');
    expect(actionStatus(s, at(s, 10), 'videoGames').kind).toBe('available');
    expect(actionStatus(s, at(s, 10), 'deskJob').kind).toBe('available');
  });

  it('a cooldown is shown before any refusal', () => {
    const s = pet('regular', { health: 4, money: 20 });
    perform(s, at(s, 1), 'doctor');
    expect(s.stats.health).toBe(5);
    expect(actionStatus(s, at(s, 20), 'doctor').kind).toBe('cooldown');
  });
});

describe('5.1 Cancelling', () => {
  it('gives no effect, charges nothing and starts no cooldown', () => {
    const s = pet('regular', { money: 20 });
    begin(s, at(s, 1), 'doctor');
    const before = { ...s.stats };
    const r = cancelAction(s, at(s, 5));
    expect(r.ok).toBe(true);
    expect(r.events).toContainEqual({ type: 'actionCancelled', at: at(s, 5), action: 'doctor' });
    expect(s.stats).toEqual(before);
    expect(s.action).toBeNull();
    expect(s.cooldownUntil).toEqual({});
    expect(actionStatus(s, at(s, 5), 'doctor').kind).toBe('available');
    // Nothing happens at the original end time either.
    advanceTo(s, at(s, 12));
    expect(s.stats.health).toBe(2);
    expect(s.stats.money).toBe(20);
  });

  it('is refused when nothing is in progress', () => {
    const s = pet();
    expect(cancelAction(s, at(s, 1))).toMatchObject({ ok: false, reason: 'not-busy', headShake: false });
  });
});

describe('5.1 Collapse after an action', () => {
  it('an action that drains Energy to 0 completes, then the pet collapses at that moment', () => {
    const s = pet('regular', { energy: 0.5, hunger: 3 });
    const endsAt = begin(s, at(s, 1), 'workout');
    const events = advanceTo(s, endsAt);
    expect(s.stats.energy).toBe(0);
    expect(s.stats.fitness).toBe(0.5); // the workout's effects applied
    expect(s.stats.health).toBe(1); // H5
    expect(s.inBed).toBe(true);
    const types = events.map((e) => e.type);
    expect(types.indexOf('actionCompleted')).toBeLessThan(types.indexOf('collapsed'));
    expect(events).toContainEqual({ type: 'collapsed', at: endsAt });
  });

  it('Energy decaying to 0 during an action waits for the action to complete', () => {
    const s = pet('regular', { energy: 0.5 });
    // The energy decay timer started at birth fires at minute 90.
    const endsAt = begin(s, at(s, 85), 'deskJob');
    runTo(s, 91);
    expect(s.stats.energy).toBe(0);
    expect(s.pendingCollapse).toBe(true);
    expect(s.inBed).toBe(false);
    const events = advanceTo(s, endsAt);
    expect(events).toContainEqual({ type: 'collapsed', at: endsAt });
    expect(s.stats.money).toBe(10); // the desk job still paid
    expect(s.inBed).toBe(true);
  });

  it('cancelling an action with a collapse waiting collapses right away', () => {
    const s = pet('regular', { energy: 0.5 });
    begin(s, at(s, 85), 'deskJob');
    runTo(s, 91);
    const r = cancelAction(s, at(s, 92));
    expect(r.events).toContainEqual({ type: 'collapsed', at: at(s, 92) });
    expect(s.inBed).toBe(true);
  });
});

describe('5.1 Death during an action', () => {
  it('a health death interrupts the action: no effect, no cooldown', () => {
    const s = pet('regular', { health: 0.5, hunger: 0, energy: 5, hygiene: 5 });
    // Starving (H3) fires 4 h after Hunger reached 0.
    begin(s, at(s, 235), 'reading');
    const events = runTo(s, 250);
    expect(s.phase).toBe('dead');
    expect(events).toContainEqual({
      type: 'actionInterrupted',
      at: at(s, 240),
      action: 'reading',
      cause: 'diedOfHealth',
    });
    expect(s.action).toBeNull();
    expect(s.stats.intelligence).toBe(0);
    expect(s.cooldownUntil).toEqual({});
  });

  it('a natural death interrupts the action', () => {
    const s = pet('regular', { age: 60, health: 5 });
    runTo(s, 1);
    expect(s.naturalDeathAtMinute).not.toBeNull();
    s.naturalDeathAtMinute = s.minutesAlive + 3;
    begin(s, at(s, 1), 'reading');
    const events = runTo(s, 10);
    expect(s.phase).toBe('departed');
    expect(events).toContainEqual(expect.objectContaining({ type: 'actionInterrupted', cause: 'departed' }));
    expect(s.stats.intelligence).toBe(0);
  });
});

describe('5.1 Actions complete while the game is closed', () => {
  function closeDuringDeskJob(stepped: boolean): GameState {
    const s = pet('regular', { intelligence: 2 });
    const start = at(s, 3) + 7_777;
    begin(s, start, 'deskJob');
    // The game is closed right after starting and reopened 10 hours later.
    const reopen = start + 10 * HOUR_MS;
    if (stepped) for (let t = start; t < reopen; t += 4_321) advanceTo(s, t);
    advanceTo(s, reopen);
    return s;
  }

  it('the action completes at its exact time during the catch-up, and its cooldown runs from there', () => {
    const s = pet('regular', { intelligence: 2 });
    const start = at(s, 3) + 7_777;
    begin(s, start, 'deskJob');
    const events = advanceTo(s, start + 10 * HOUR_MS);
    const done = events.find((e) => e.type === 'actionCompleted');
    expect(done).toMatchObject({ at: start + 15 * MINUTE_MS, action: 'deskJob', changes: { money: 4, energy: -0.5 } });
    expect(s.cooldownUntil.deskJob).toBe(start + 15 * MINUTE_MS + 4 * HOUR_MS);
    expect(isBusy(s)).toBe(false);
  });

  it('gives the same result as staying open', () => {
    expect(closeDuringDeskJob(false)).toEqual(closeDuringDeskJob(true));
  });

  it('an action in progress survives a save and load', () => {
    const s = pet();
    begin(s, at(s, 1), 'reading');
    const loaded = deserialize(serialize(s))!;
    expect(loaded.action).toEqual(s.action);
    advanceTo(loaded, at(s, 13));
    expect(loaded.stats.intelligence).toBe(0.5);
    expect(loaded.cooldownUntil.reading).toBe(at(s, 13) + 4 * HOUR_MS);
  });

  it('a malformed action in a save is rejected', () => {
    const s = pet();
    begin(s, at(s, 1), 'reading');
    const text = serialize(s).replace('"id":"reading"', '"id":"juggling"');
    expect(deserialize(text)).toBeNull();
  });
});

describe('3.1 Clock moved backward during an action', () => {
  it("shifts the action, cooldowns, bonus times, the coffee and cake logs, the coffee rush, the vitamins' protection, the unpaired busk and overeat, and the meals' delayed Hygiene back", () => {
    const s = adult('regular', { money: 20 });
    s.unpairedBuskAt = at(s, 0);
    s.unpairedOvereatAt = at(s, 0) + 1;
    s.coffeeRushUntil = at(s, 300);
    s.protectedUntil = at(s, 200);
    s.perfumedUntil = at(s, 180);
    s.pettingReadyAt = at(s, 150);
    s.sneezing = { strikesAt: at(s, 100), seen: true };
    s.walkConsolationAt = at(s, 0) + 2;
    perform(s, at(s, 1), 'cake');
    perform(s, at(s, 1) + 20_000, 'coffee');
    perform(s, at(s, 2), 'reading');
    begin(s, at(s, 20), 'deskJob');
    advanceTo(s, at(s, 25));
    const before = structuredClone(s);
    const rewoundNow = at(s, 25) - HOUR_MS;
    advanceTo(s, rewoundNow);
    expect(s.action!.endsAt).toBe(before.action!.endsAt - HOUR_MS);
    expect(s.action!.startedAt).toBe(before.action!.startedAt - HOUR_MS);
    expect(s.cooldownUntil.reading).toBe(before.cooldownUntil.reading! - HOUR_MS);
    expect(s.cakeBonusAt).toBe(before.cakeBonusAt! - HOUR_MS);
    expect(s.walkConsolationAt).toBe(before.walkConsolationAt! - HOUR_MS);
    expect(s.coffeeLog).toEqual([at(s, 1) + 25_000]);
    expect(before.coffeeLog).toEqual([at(s, 1) + 25_000 + HOUR_MS]);
    expect(s.cakeLog).toEqual([at(s, 1) + 10_000]);
    expect(before.cakeLog).toEqual([at(s, 1) + 10_000 + HOUR_MS]);
    expect(s.mealHygieneDue).toEqual([at(s, 31) + 10_000]); // the cake's
    expect(before.mealHygieneDue).toEqual([at(s, 31) + 10_000 + HOUR_MS]);
    expect(s.unpairedBuskAt).toBe(before.unpairedBuskAt! - HOUR_MS);
    expect(s.unpairedOvereatAt).toBe(before.unpairedOvereatAt! - HOUR_MS);
    expect(s.coffeeRushUntil).toBe(before.coffeeRushUntil! - HOUR_MS);
    expect(s.protectedUntil).toBe(before.protectedUntil! - HOUR_MS);
    expect(s.perfumedUntil).toBe(at(s, 180));
    expect(s.pettingReadyAt).toBe(at(s, 150));
    expect(s.sneezing).toEqual({ strikesAt: before.sneezing!.strikesAt - HOUR_MS, seen: true });
    // The remaining time is unchanged.
    expect(busyInfo(s, rewoundNow)!.remainingMs).toBe(10 * MINUTE_MS);
  });

  it('moves the burger’s cut with the workout cooldown, so the cut cooldown still can’t be cut again', () => {
    const s = pet('regular', { money: 20 });
    setStats(s, { hunger: 3, energy: 4, hygiene: 4 });
    advanceTo(s, begin(s, at(s, 1), 'workout'));
    advanceTo(s, at(s, 60));
    setStats(s, { hunger: 1 });
    advanceTo(s, begin(s, s.lastSeenAt, 'burger'));
    const before = structuredClone(s);
    const rewoundNow = s.lastSeenAt - HOUR_MS;
    advanceTo(s, rewoundNow);
    expect(s.cooldownUntil.workout).toBe(before.cooldownUntil.workout! - HOUR_MS);
    expect(s.workoutCutCooldownEnd).toBe(before.workoutCutCooldownEnd! - HOUR_MS);
    setStats(s, { hunger: 1 });
    advanceTo(s, begin(s, rewoundNow, 'burger'));
    expect(s.cooldownUntil.workout).toBe(before.cooldownUntil.workout! - HOUR_MS);
    expect(s.workoutCutStored).toBe(false);
  });

  it('moves a running minigame back, and keeps its game and its seed', () => {
    const s = pet();
    const startedAt = at(s, 1) + 500;
    s.minigame = { id: 'boardGames', game: 'rockPaperScissors', seed: 42, startedAt };
    advanceTo(s, at(s, 10));
    advanceTo(s, s.lastSeenAt - HOUR_MS);
    expect(s.minigame).toEqual({
      id: 'boardGames',
      game: 'rockPaperScissors',
      seed: 42,
      startedAt: startedAt - HOUR_MS,
    });
  });

  it('classifies every field of the state: a new one fails here until it says whether it holds a time', () => {
    const special = ['action', 'cooldownUntil', 'craving', 'lastSeenAt', 'minigame', 'sneezing'];
    const notTimes = [
      'rng',
      'generation',
      'petType',
      'hair',
      'mustache',
      'phase',
      'minutesAlive',
      'stats',
      'inBed',
      'timers',
      'pendingCollapse',
      'autoWakeAtMinute',
      'fitnessBonusActive',
      'naturalDeathAtMinute',
      'hatchAnimationPending',
      'birthdaysCelebrated',
      'workoutCutStored',
      'queue',
      'away',
      'ill',
      'wantedBoardGame',
    ];
    const classified = [...WALL_CLOCK_FIELDS, ...special, ...notTimes].sort();
    expect(new Set(classified).size).toBe(classified.length);
    expect(Object.keys(createGame(1, T0)).sort()).toEqual(classified);
  });

  it('moves every wall-clock field back by the rewind', () => {
    const s = pet();
    const t = at(s, 10);
    const times: Record<WallClockField, number | null | number[]> = s;
    for (const field of WALL_CLOCK_FIELDS) times[field] = Array.isArray(times[field]) ? [t] : t;
    advanceTo(s, t);
    const before = structuredClone(s);
    advanceTo(s, t - HOUR_MS);
    for (const field of WALL_CLOCK_FIELDS) {
      const was = (before as Record<WallClockField, number | null | number[]>)[field];
      const expected = Array.isArray(was) ? was.map((v) => v - HOUR_MS) : was! - HOUR_MS;
      expect(times[field], field).toEqual(expected);
    }
  });
});

describe('4.3 Random sleep and being busy', () => {
  it('being busy does not reset the timer; a roll that lands during an action is skipped', () => {
    const s = pet('regular', { happiness: 0.5, energy: 3 });
    expect(s.timers.randomSleep).toBe(0);
    runTo(s, 50);
    const progress = s.timers.randomSleep;
    begin(s, at(s, 50), 'bath'); // 50 s
    expect(s.timers.randomSleep).toBe(progress);
    advanceTo(s, at(s, 50) + 30_000);
    begin(s, at(s, 51), 'powerNap'); // asleep: resets the timer
    expect(s.timers.randomSleep).toBeNull();
  });

  it('no roll (no random number drawn) when the timer fires during an action', () => {
    const s = pet('regular', { happiness: 0.5, energy: 4, money: 50 });
    begin(s, at(s, 55), 'reading'); // until minute 67, across the roll at minute 60
    runTo(s, 59);
    const rng = s.rng;
    const events = runTo(s, 61);
    expect(s.rng).toBe(rng);
    expect(events.some((e) => e.type === 'fellAsleep')).toBe(false);
    expect(s.timers.randomSleep).not.toBeNull();
  });
});

describe('5.2 Head shake', () => {
  it('refusals other than busy, asleep, cooldown and not alive play the head shake', () => {
    const s = pet('regular', { hunger: 5 });
    const r = startAction(s, at(s, 1), 'burger');
    expect(r).toMatchObject({ ok: false, reason: 'hunger-full', headShake: true });
    expect(s.action).toBeNull();
    expect(goToBed(pet('regular', { energy: 4 }), at(s, 1))).toMatchObject({ headShake: true });
  });

  it('a refused action changes nothing', () => {
    const s = pet('regular', { money: 0 });
    const before = structuredClone(s);
    startAction(s, s.lastSeenAt, 'burger');
    expect(s).toEqual(before);
  });
});

describe('debug setters during an action', () => {
  it('setting a stat does not end the action', () => {
    const s = pet();
    begin(s, at(s, 1), 'reading');
    debugSetField(s, at(s, 2), 'hunger', 4);
    expect(isBusy(s)).toBe(true);
    expect(isAsleep(s)).toBe(false);
    setStats(s, { energy: 4 });
    expect(s.action?.id).toBe('reading');
  });
});

describe('5.1 Coffee haste: actions started within 1.5 h of a coffee take half the time', () => {
  /** Drink a coffee started at `start`; returns its completion. */
  const drink = (s: GameState, start: number): number => {
    const endsAt = begin(s, start, 'coffee');
    advanceTo(s, endsAt);
    return endsAt;
  };
  /** How long `id` takes when started at `start` (then cancelled: no effect, no cooldown). */
  const lengthOf = (s: GameState, start: number, id: ActionId): number => {
    const endsAt = begin(s, start, id);
    cancelAction(s, start);
    return endsAt - start;
  };
  const READY = { health: 3, hunger: 2, happiness: 3, hygiene: 3, energy: 3, money: 100 };

  it('from the completion of a coffee until 1 ms before 1.5 h later; exactly 1.5 h later it is over', () => {
    const s = adult('regular', READY);
    const c = drink(s, at(s, 1));
    expect(inCoffeeHaste(s, c)).toBe(true);
    expect(lengthOf(s, c, 'burger')).toBe(15_000);
    expect(lengthOf(s, c + 90 * MINUTE_MS - 1, 'burger')).toBe(15_000);
    setStats(s, { hunger: 1 });
    expect(inCoffeeHaste(s, c + 90 * MINUTE_MS)).toBe(false);
    expect(lengthOf(s, c + 90 * MINUTE_MS, 'burger')).toBe(30_000);
  });

  it('halves every action but work (desk job, manual labor, busking, influencer), compared with a pet without coffee', () => {
    // An old pet: every action is offered.
    const s = petWithCakes('regular', 2, { age: OLD_FROM_AGE, ...READY });
    const plain = petWithCakes('regular', 2, { age: OLD_FROM_AGE, ...READY });
    const c = drink(s, at(s, 1));
    const start = c + MINUTE_MS;
    advanceTo(plain, start);
    for (const id of ACTION_IDS) {
      setStats(s, READY);
      setStats(plain, READY);
      const full = lengthOf(plain, start, id);
      const work = id === 'deskJob' || id === 'manualLabor' || id === 'busking' || id === 'influencer';
      expect(lengthOf(s, start, id), id).toBe(work ? full : full / 2);
    }
  });

  it('applies last, after the type durations and the Happiness pace, in exact ms (no rounding)', () => {
    for (const [type, happiness, id, ms] of [
      ['nerd', 1, 'reading', 23 * MINUTE_MS], // 12 + 5 = 17, × 1.3 rounded up = 23
      ['nerd', 4, 'reading', 12 * MINUTE_MS], // 17 × 0.75 rounded down = 12
      ['nerd', 3, 'walk', 8 * MINUTE_MS],
      ['active', 3, 'workout', 3 * MINUTE_MS],
      ['artistic', 1, 'arts', 20 * MINUTE_MS],
    ] as const) {
      const s = adult(type, { ...READY, energy: 2 });
      const c = drink(s, at(s, 1)); // at Happiness 3: a sad pet would refuse it
      setStats(s, { happiness, energy: 2, hunger: 2 }); // Hunger 2: enough to work out
      expect(lengthOf(s, c, id), `${type} ${id} at Happiness ${happiness}`).toBe(ms / 2);
    }
  });

  it('a later coffee (itself hasted) restarts the 1.5 h', () => {
    const s = adult('regular', READY);
    const c1 = drink(s, at(s, 1));
    const start2 = c1 + HOUR_MS;
    const c2 = drink(s, start2);
    expect(c2 - start2).toBe(2_500);
    setStats(s, READY);
    expect(lengthOf(s, c1 + 2 * HOUR_MS, 'walk')).toBe(1.5 * MINUTE_MS);
    expect(lengthOf(s, c2 + 90 * MINUTE_MS, 'walk')).toBe(3 * MINUTE_MS);
  });

  it('measured at the start: an action running past the window stays halved; cooldowns and effects are unchanged', () => {
    const s = adult('regular', { ...READY, hygiene: 0, energy: 2 });
    const c = drink(s, at(s, 1));
    const start = c + 90 * MINUTE_MS - 1_000;
    const endsAt = begin(s, start, 'powerNap');
    expect(endsAt - start).toBe(7.5 * MINUTE_MS);
    const before = s.stats.energy;
    advanceTo(s, endsAt);
    expect(s.stats.energy).toBe(before + 1.5);
    expect(s.cooldownUntil.powerNap).toBe(endsAt + 3 * HOUR_MS);

    const t = adult('regular', { ...READY, hygiene: 0 });
    const d = drink(t, at(t, 1));
    const bathEnd = begin(t, d, 'bath');
    expect(bathEnd - d).toBe(25_000); // 10 steps of 2.5 s, the same +5 Hygiene
    advanceTo(t, bathEnd);
    expect(t.stats.hygiene).toBe(5);
    const washEnd = begin(t, bathEnd, 'washHands');
    expect(washEnd - bathEnd).toBe(1_500);
    advanceTo(t, washEnd);
    expect(t.cooldownUntil.washHands).toBe(washEnd + 15 * MINUTE_MS);
  });

  it('a new pet starts without it (reset clears the coffee log)', () => {
    const s = adult('regular', READY);
    drink(s, at(s, 1));
    debugNewEgg(s, s.lastSeenAt);
    advanceTo(s, s.lastSeenAt + 31_000);
    expect(s.phase).toBe('alive');
    expect(inCoffeeHaste(s, s.lastSeenAt)).toBe(false);
  });

  it('moves with the coffee log when the clock moves back', () => {
    const s = adult('regular', READY);
    const c = drink(s, at(s, 1));
    const rewound = c - 2 * HOUR_MS;
    advanceTo(s, rewound);
    expect(inCoffeeHaste(s, rewound + 90 * MINUTE_MS - 1)).toBe(true);
    expect(inCoffeeHaste(s, rewound + 90 * MINUTE_MS)).toBe(false);
  });

  it('the busy pie follows the halved length', () => {
    const s = adult('regular', READY);
    const c = drink(s, at(s, 1));
    begin(s, c, 'burger');
    expect(busyInfo(s, c + 7_500)).toMatchObject({ remainingMs: 7_500, fractionRemaining: 0.5 });
  });
});
