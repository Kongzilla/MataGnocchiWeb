import { describe, expect, it } from 'vitest';
import {
  ADULT_FROM_AGE,
  HOUR_MS,
  MINUTE_MS,
  OLD_FROM_AGE,
  TIMER_UNITS,
  actionOffered,
  actionStatus,
  advanceTo,
  cancelAction,
  debugNewEgg,
  isProtected,
  startAction,
  timerInfo,
} from '../../src/sim';
import type { DebugField, GameState } from '../../src/sim';
import { unitsPerMinute } from '../../src/sim/timers';
import {
  adult,
  begin,
  completedChanges,
  perform,
  petWithCakes,
  runTo,
  setStats,
  surviveTo,
  wallMinute,
} from '../helpers';

/** An adult with 20 coins, well enough that no Health rule runs on its own (Hunger 2: no regen). */
const patient = (values: Partial<Record<DebugField, number>> = {}): GameState =>
  adult('regular', { money: 20, health: 3, hunger: 2, happiness: 3, hygiene: 3, energy: 3, ...values });

/** What the doctor and the hospital give besides the Health. */
const OTHERS = { happiness: 0.5, hunger: 0.5, hygiene: 0.5, energy: 0.5 };

describe('5.7 Vitamins', () => {
  it('5 s, 6 coins, +1 Health, then 6 h of cooldown and of protection from the completion', () => {
    const s = patient();
    const start = s.lastSeenAt;
    const events = perform(s, start, 'vitamins');
    expect(completedChanges(events)).toEqual({ health: 1, money: -6 });
    expect(events[0]).toMatchObject({ at: start + 5_000 });
    expect(s.cooldownUntil).toEqual({ vitamins: start + 5_000 + 6 * HOUR_MS });
    expect(s.protectedUntil).toBe(start + 5_000 + 6 * HOUR_MS);
  });

  it('cost the same from the old cake, and are greyed out without the money', () => {
    const old = petWithCakes('regular', 2, { age: OLD_FROM_AGE, money: 6, health: 3 });
    expect(completedChanges(perform(old, old.lastSeenAt, 'vitamins')).money).toBe(-6);
    const broke = patient({ money: 5 });
    expect(actionStatus(broke, broke.lastSeenAt, 'vitamins')).toEqual({ kind: 'unaffordable', cost: 6 });
  });

  it('are not offered before the adult cake', () => {
    const s = petWithCakes('regular', 0, { age: ADULT_FROM_AGE, money: 20 });
    expect(actionOffered(s, 'vitamins')).toBe(false);
    expect(startAction(s, s.lastSeenAt, 'vitamins')).toMatchObject({ reason: 'too-young', headShake: false });
    expect(actionOffered(adult(), 'vitamins')).toBe(true);
  });

  it('are never refused: full Health, sad, dirty or starving', () => {
    for (const values of [{ health: 5 }, { happiness: 0 }, { hygiene: 0 }, { hunger: 0 }, { energy: 0.5 }]) {
      const s = patient(values);
      expect(actionStatus(s, s.lastSeenAt, 'vitamins'), JSON.stringify(values)).toEqual({ kind: 'available' });
    }
    const full = patient({ health: 5 });
    expect(completedChanges(perform(full, full.lastSeenAt, 'vitamins'))).toEqual({ money: -6 });
    expect(isProtected(full)).toBe(true);
  });

  it('cancelled: no Health, no price, no cooldown, no protection', () => {
    const s = patient();
    begin(s, s.lastSeenAt, 'vitamins');
    cancelAction(s, s.lastSeenAt + 4_000);
    expect(s.stats).toMatchObject({ health: 3, money: 20 });
    expect(s.cooldownUntil).toEqual({});
    expect(s.protectedUntil).toBeNull();
  });

  it('the coffee haste halves them', () => {
    const s = patient();
    perform(s, s.lastSeenAt, 'coffee');
    const start = s.lastSeenAt;
    expect(begin(s, start, 'vitamins') - start).toBe(2_500);
  });

  it('can’t wait in the queue behind themselves', () => {
    const s = patient();
    begin(s, s.lastSeenAt, 'vitamins');
    expect(actionStatus(s, s.lastSeenAt, 'vitamins')).toEqual({ kind: 'unavailable', reason: 'already-queued' });
    expect(actionStatus(s, s.lastSeenAt, 'doctor')).toEqual({ kind: 'available' });
  });
});

describe('5.7 The doctor and the hospital care for every vital', () => {
  it.each([
    ['doctor', { ...OTHERS, health: 2, money: -7 }], // Health 3, cut at 5
    ['hospital', { ...OTHERS, health: 1 }],
  ] as const)('%s: +0.5 in the four other vitals', (id, changes) => {
    const s = patient();
    expect(completedChanges(perform(s, s.lastSeenAt, id))).toEqual(changes);
    expect(s.mealHygieneDue).toEqual([]); // not a meal
  });

  it('the depressive Happiness cap holds, and the Hunger at 5 costs nothing', () => {
    const s = adult('depressive', { money: 20, health: 2, happiness: 3, hunger: 5, hygiene: 3, energy: 3, fitness: 2 });
    const events = perform(s, s.lastSeenAt, 'doctor');
    expect(s.stats).toMatchObject({ happiness: 3, fitness: 2 });
    expect(events.some((e) => e.type === 'overate')).toBe(false);
  });
});

describe('5.7 Hospital', () => {
  it('1 h, free, +1 Health and +0.5 in the four other vitals, 9 h of cooldown from the completion', () => {
    const s = patient({ money: 0 });
    const start = s.lastSeenAt;
    const events = perform(s, start, 'hospital');
    expect(completedChanges(events)).toEqual({ ...OTHERS, health: 1 });
    expect(events.find((e) => e.type === 'actionCompleted')).toMatchObject({ at: start + HOUR_MS });
    expect(s.cooldownUntil).toEqual({ hospital: start + 10 * HOUR_MS });
  });

  it('is refused at Health 5 with a head shake, allowed at 4.5', () => {
    const full = patient({ health: 5 });
    expect(startAction(full, full.lastSeenAt, 'hospital')).toMatchObject({ reason: 'health-full', headShake: true });
    const hurt = patient({ health: 4.5 });
    expect(completedChanges(perform(hurt, hurt.lastSeenAt, 'hospital'))).toEqual({ ...OTHERS, health: 0.5 });
  });

  it('is never refused for being dirty, sad or tired', () => {
    for (const values of [{ happiness: 0 }, { hygiene: 0 }, { hunger: 0 }, { energy: 0.5 }]) {
      const s = patient(values);
      expect(actionStatus(s, s.lastSeenAt, 'hospital'), JSON.stringify(values)).toEqual({ kind: 'available' });
    }
  });

  it('is not offered before the adult cake', () => {
    const s = petWithCakes('regular', 0, { age: ADULT_FROM_AGE, health: 3 });
    expect(actionOffered(s, 'hospital')).toBe(false);
    expect(startAction(s, s.lastSeenAt, 'hospital')).toMatchObject({ reason: 'too-young', headShake: false });
    expect(actionOffered(adult(), 'hospital')).toBe(true);
  });

  it('cancelled: no Health, no cooldown', () => {
    const s = patient();
    const start = s.lastSeenAt;
    begin(s, start, 'hospital');
    cancelAction(s, start + 59 * MINUTE_MS);
    expect(s.stats.health).toBe(3);
    expect(s.cooldownUntil).toEqual({});
  });

  it('takes the same time at every Happiness, and half under the coffee haste', () => {
    for (const happiness of [1, 3, 5]) {
      const s = patient({ happiness });
      expect(begin(s, s.lastSeenAt, 'hospital') - s.lastSeenAt, `Happiness ${happiness}`).toBe(HOUR_MS);
    }
    const s = patient();
    perform(s, s.lastSeenAt, 'coffee');
    const start = s.lastSeenAt;
    expect(begin(s, start, 'hospital') - start).toBe(30 * MINUTE_MS);
  });
});

describe('5.7 No death at the hospital', () => {
  const dying = () => {
    const s = patient({ health: 0.5, hunger: 0, hygiene: 0, happiness: 0, energy: 0.5 });
    begin(s, s.lastSeenAt, 'hospital');
    s.timers.starving = TIMER_UNITS - 1; // Health due in the first minute
    return s;
  };

  it('Health stays at 0.5 during the visit, and the lost points are forgotten', () => {
    const s = dying();
    const end = s.action!.endsAt;
    advanceTo(s, end - 1);
    expect(s).toMatchObject({ phase: 'alive', stats: { health: 0.5 } });
    advanceTo(s, end);
    expect(s.stats.health).toBe(1.5);
  });

  it('a collapse at the end of a completed visit is survived', () => {
    const s = dying();
    setStats(s, { energy: 0 });
    expect(advanceTo(s, s.action!.endsAt).some((e) => e.type === 'collapsed')).toBe(true);
    expect(s).toMatchObject({ phase: 'alive', inBed: true, stats: { health: 0.5 } });
  });

  it('cancelling ends the protection: the collapse kills', () => {
    const s = dying();
    setStats(s, { energy: 0 });
    cancelAction(s, s.lastSeenAt + MINUTE_MS);
    expect(s.phase).toBe('dead');
  });

  it('the doctor protects from nothing', () => {
    const s = patient({ health: 0.5, hunger: 0 });
    begin(s, s.lastSeenAt, 'doctor');
    s.timers.starving = TIMER_UNITS - 1;
    advanceTo(s, s.lastSeenAt + MINUTE_MS);
    expect(s.phase).toBe('dead');
  });

  /** An old pet at the hospital, a drink waiting, its natural death due 10 min into the visit. */
  const leaving = () => {
    const s = petWithCakes('regular', 2, { age: 95, health: 3, hunger: 3, hygiene: 3, happiness: 3, energy: 3 });
    runTo(s, 1);
    begin(s, s.lastSeenAt, 'hospital');
    expect(startAction(s, s.lastSeenAt, 'water').ok).toBe(true);
    s.naturalDeathAtMinute = s.minutesAlive + 10;
    return s;
  };

  it('an old pet leaves at the end of the visit, before anything waiting starts', () => {
    const s = leaving();
    const end = s.action!.endsAt;
    advanceTo(s, end - 1);
    expect(s.phase).toBe('alive');
    const events = advanceTo(s, end);
    expect(s).toMatchObject({ phase: 'departed', endedAt: end, action: null, queue: [] });
    expect(events.some((e) => e.type === 'actionStarted')).toBe(false);
  });

  it.each([
    [3, 'departed'],
    [3.5, 'alive'],
  ])('at Happiness %d, the 12 years of Happiness 4 decide: %s', (happiness, phase) => {
    const s = petWithCakes('regular', 2, { age: 61, health: 3, hunger: 3, hygiene: 3, happiness, energy: 3 });
    runTo(s, 1);
    begin(s, s.lastSeenAt, 'hospital');
    expect(startAction(s, s.lastSeenAt, 'water').ok).toBe(true);
    s.naturalDeathAtMinute = s.minutesAlive + 10;
    const events = advanceTo(s, s.action!.endsAt);
    const saved = phase === 'alive';
    expect(s.phase).toBe(phase);
    expect(events.some((e) => e.type === 'naturalDeathCancelled')).toBe(saved);
    expect(s.action?.id).toBe(saved ? 'water' : undefined);
    if (saved) expect(s.naturalDeathAtMinute).toBeNull();
  });

  it('or at once when the visit is cancelled after its moment', () => {
    const s = leaving();
    cancelAction(s, s.lastSeenAt + 30 * MINUTE_MS);
    expect(s.phase).toBe('departed');
  });

  it.each([dying, leaving])('minute by minute or in one go: the same end', (make) => {
    const live = make();
    const offline = structuredClone(live);
    const until = live.action!.endsAt + HOUR_MS;
    for (let t = live.lastSeenAt; t < until; t += MINUTE_MS) advanceTo(live, t);
    advanceTo(live, until);
    advanceTo(offline, until);
    expect(live).toEqual(offline);
  });
});

describe('4.1 The vitamins’ protection', () => {
  it('lasts as long as a minute ends before its end', () => {
    const s = patient();
    expect(isProtected(s)).toBe(false);
    s.protectedUntil = s.lastTickAt + 1;
    expect(isProtected(s)).toBe(true);
    s.protectedUntil = s.lastTickAt;
    expect(isProtected(s)).toBe(false);
  });

  const LOSSES = [
    { timer: 'starving', values: { hunger: 0 }, period: 4 * 60 },
    { timer: 'filthy', values: { hygiene: 0 }, period: 6 * 60 },
    { timer: 'miserable', values: { happiness: 0 }, period: 9 * 60 },
    { timer: 'lowEnergy', values: { energy: 1 }, period: 6 * 60 },
  ] as const;

  for (const { timer, values, period } of LOSSES) {
    it(`pauses ${timer}, which then goes on from its progress`, () => {
      const s = patient(values);
      // Two minutes left before it costs Health.
      const almost = TIMER_UNITS - 2 * unitsPerMinute(period);
      s.timers[timer] = almost;
      perform(s, s.lastSeenAt, 'vitamins');
      const minute = wallMinute(s);
      runTo(s, minute + 30);
      expect(s.timers[timer]).toBe(almost);
      expect(s.stats.health).toBe(4);
      expect(timerInfo(s, timer)).toMatchObject({ periodMin: period, minutesUntilFire: null });

      s.protectedUntil = s.lastTickAt;
      expect(timerInfo(s, timer).minutesUntilFire).toBe(2);
      runTo(s, minute + 31);
      expect(s.stats.health).toBe(4);
      runTo(s, minute + 32);
      expect(s.stats.health).toBe(3.5);
    });
  }

  it('stops no other timer: the decays and the regen go on', () => {
    const s = patient({ hunger: 4 });
    perform(s, s.lastSeenAt, 'vitamins');
    const before = structuredClone(s.timers);
    runTo(s, wallMinute(s) + 10);
    for (const timer of [
      'hungerDecay',
      'hygieneDecay',
      'fitnessDecay',
      'happinessDecay',
      'energyDecay',
      'healthRegen',
    ] as const)
      expect(s.timers[timer], timer).toBeGreaterThan(before[timer]!);
  });

  const STARVED = { hunger: 0, happiness: 4, hygiene: 4, energy: 4 };

  it('gives exactly 6 h: a starving pet loses its Health 6 h later than without', () => {
    const s = patient(STARVED);
    surviveTo(s, 100, STARVED);
    perform(s, s.lastSeenAt, 'vitamins'); // 100 min of the 4 h done
    surviveTo(s, 599, STARVED);
    expect(s.stats.health).toBe(4);
    surviveTo(s, 600, STARVED);
    expect(s.stats.health).toBe(3.5);
  });

  it('a loss that begins under it starts from zero when it ends', () => {
    const s = patient();
    perform(s, s.lastSeenAt, 'vitamins');
    runTo(s, 60);
    setStats(s, STARVED);
    expect(s.timers.starving).toBe(0);
    surviveTo(s, 360, STARVED);
    expect(s.timers.starving).toBe(0);
    surviveTo(s, 599, STARVED);
    expect(s.stats.health).toBe(4);
    surviveTo(s, 600, STARVED);
    expect(s.stats.health).toBe(3.5);
  });

  it('a loss whose cause goes away under it still resets', () => {
    const s = patient({ hunger: 0 });
    runTo(s, 30);
    perform(s, s.lastSeenAt, 'vitamins');
    setStats(s, { hunger: 2 });
    expect(s.timers.starving).toBeNull();
  });

  it('doesn’t stop the overflow into Health nor the collapse', () => {
    const empty = patient({ energy: 0, hygiene: 5 });
    empty.protectedUntil = empty.lastTickAt + 6 * HOUR_MS;
    expect(completedChanges(perform(empty, empty.lastSeenAt, 'deskJob')).health).toBe(-0.5);

    const tired = patient({ energy: 0.5, hygiene: 5 });
    tired.protectedUntil = tired.lastTickAt + 6 * HOUR_MS;
    const events = perform(tired, tired.lastSeenAt, 'deskJob');
    expect(events.some((e) => e.type === 'collapsed')).toBe(true);
    expect(tired.stats.health).toBe(2);
  });

  it('gives the same result live and offline', () => {
    const play = (step: number): GameState => {
      const s = patient({ hunger: 0, hygiene: 0, energy: 1.5 });
      runTo(s, 50);
      begin(s, s.lastSeenAt + 12_345, 'vitamins');
      const end = s.lastSeenAt + 11 * HOUR_MS;
      for (let t = s.lastSeenAt; t < end; t += step) advanceTo(s, t);
      advanceTo(s, end);
      return s;
    };
    expect(play(7 * MINUTE_MS + 321)).toEqual(play(12 * HOUR_MS));
  });

  it('ends with the life', () => {
    const s = patient();
    perform(s, s.lastSeenAt, 'vitamins');
    debugNewEgg(s, s.lastSeenAt);
    expect(s.protectedUntil).toBeNull();
  });
});
