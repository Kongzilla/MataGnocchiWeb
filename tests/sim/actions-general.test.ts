import { describe, expect, it } from 'vitest';
import {
  ACTION_IDS,
  HOUR_MS,
  MINUTE_MS,
  READING,
  actionStatus,
  advanceTo,
  busyInfo,
  cancelAction,
  createGame,
  debugSetField,
  deserialize,
  goToBed,
  isAsleep,
  isBusy,
  serialize,
  startAction,
  wakeUp,
} from '../../src/sim';
import type { GameState } from '../../src/sim';
import { T0, at, begin, perform, pet, runTo, setStats } from '../helpers';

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
    const s = pet();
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

  it('no actions are available in bed, only Wake up', () => {
    const s = pet();
    goToBed(s, at(s, 1));
    for (const id of ACTION_IDS) {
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
  it("shifts the action, cooldowns, bonus times, the coffee and cake logs, the coffee rush, the unpaired busk and overeat, and the meals' delayed Hygiene back", () => {
    const s = pet('regular', { money: 20 });
    s.unpairedBuskAt = at(s, 0);
    s.unpairedOvereatAt = at(s, 0) + 1;
    s.coffeeRushUntil = at(s, 300);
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
    expect(s.coffeeLog).toEqual([at(s, 1) + 25_000]);
    expect(before.coffeeLog).toEqual([at(s, 1) + 25_000 + HOUR_MS]);
    expect(s.cakeLog).toEqual([at(s, 1) + 10_000]);
    expect(before.cakeLog).toEqual([at(s, 1) + 10_000 + HOUR_MS]);
    expect(s.mealHygieneDue).toEqual([at(s, 31) + 10_000]); // the cake's
    expect(before.mealHygieneDue).toEqual([at(s, 31) + 10_000 + HOUR_MS]);
    expect(s.unpairedBuskAt).toBe(before.unpairedBuskAt! - HOUR_MS);
    expect(s.unpairedOvereatAt).toBe(before.unpairedOvereatAt! - HOUR_MS);
    expect(s.coffeeRushUntil).toBe(before.coffeeRushUntil! - HOUR_MS);
    // The remaining time is unchanged.
    expect(busyInfo(s, rewoundNow)!.remainingMs).toBe(10 * MINUTE_MS);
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
