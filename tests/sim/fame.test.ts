import { describe, expect, it } from 'vitest';
import {
  HOUR_MS,
  MINUTE_MS,
  PET_TYPES,
  actionStatus,
  advanceTo,
  cancelAction,
  debugFallIll,
  debugSetField,
  goToBed,
  jobLevel,
  startAction,
  statShown,
  buskingFameChance,
  streamChances,
  streamResult,
} from '../../src/sim';
import type { GameState, SimEvent } from '../../src/sim';
import { TIMER_UNITS, startingStats } from '../../src/sim/constants';
import { inheritedStats } from '../../src/sim/lifecycle';
import {
  adult,
  at,
  begin,
  completedChanges,
  newborn,
  perform,
  performWithRoll,
  pet,
  petWithCakes,
  rigNextRoll,
  rigNextRolls,
  rollsAtCompletion,
  runTo,
  setStats,
  surviveTo,
} from '../helpers';

const FULL = { health: 5, hunger: 5, happiness: 5, hygiene: 5, energy: 5 };

describe('fame (2, 4.11)', () => {
  it('a new pet has fame 0 and no count until the adult cake', () => {
    const s = newborn();
    expect(s.stats.fame).toBe(0);
    expect(s.timers.fameDecay).toBeNull();
    expect(statShown(s, 'fame')).toBe(false);
    const young = petWithCakes('regular', 0, { age: 21 });
    runTo(young, 1);
    expect(young.timers.fameDecay).toBeNull(); // 20 years, but the cake hasn't played
    expect(statShown(young, 'fame')).toBe(false);
    const a = petWithCakes('regular', 1, { age: 21 });
    expect(a.timers.fameDecay).toBe(0); // the cake starts it
    expect(statShown(a, 'fame')).toBe(true);
    runTo(a, 1);
    expect(a.timers.fameDecay).toBe(TIMER_UNITS / 720);
  });

  it('loses 0.5 every 12 h without a stream, down to 0', () => {
    const s = adult('regular', { ...FULL, fame: 3 });
    runTo(s, 719);
    expect(s.stats.fame).toBe(3);
    runTo(s, 720);
    expect(s.stats.fame).toBe(2.5);
    runTo(s, 1440);
    expect(s.stats.fame).toBe(2);

    const none = adult('regular', { ...FULL, fame: 0 });
    runTo(none, 720);
    expect(none.stats.fame).toBe(0);
  });

  it('counts while asleep', () => {
    const s = adult('regular', { ...FULL, energy: 2, fame: 1 });
    expect(goToBed(s, s.lastSeenAt).ok).toBe(true);
    runTo(s, 360);
    expect(s.inBed).toBe(true);
    expect(s.timers.fameDecay).toBe(TIMER_UNITS / 2);
    runTo(s, 720);
    expect(s.stats.fame).toBe(0.5);
  });

  it('a young pet keeps an inherited fame', () => {
    const s = pet('regular', { fame: 1 });
    surviveTo(s, 36 * 60);
    expect(s.phase).toBe('alive');
    expect(s.stats.fame).toBe(1);
    expect(s.timers.fameDecay).toBeNull();
  });

  it('live and offline give the same fame', () => {
    const live = adult('regular', { ...FULL, fame: 4 });
    const offline = structuredClone(live);
    for (let m = 1; m <= 30 * 60; m++) runTo(live, m);
    advanceTo(offline, at(offline, 30 * 60));
    expect(live.stats.fame).toBe(3);
    expect(offline).toEqual(live);
  });

  it('setAge back under 20 turns the count off and hides the row', () => {
    const s = adult('regular', { fame: 2 });
    runTo(s, 10);
    expect(s.timers.fameDecay).not.toBeNull();
    debugSetField(s, s.lastSeenAt, 'age', 10);
    expect(s.timers.fameDecay).toBeNull();
    expect(statShown(s, 'fame')).toBe(false);
    expect(s.stats.fame).toBe(2);
  });

  it('inherited like the other trained stats (8.4)', () => {
    const base = startingStats('regular');
    expect(inheritedStats({ ...base, fame: 3.5 })).not.toHaveProperty('fame');
    expect(inheritedStats({ ...base, fame: 4 }).fame).toBe(0.5);
    expect(inheritedStats({ ...base, fame: 4.5 }).fame).toBe(0.5);
    expect(inheritedStats({ ...base, fame: 5 }).fame).toBe(1);
  });
});

/** A roll that gives nothing at every fame (above viral + climb + bad buzz, 60% at most). */
const NOTHING = 0.99;
const WELL = { health: 5, hunger: 4, happiness: 4, hygiene: 4, energy: 4 };

function completed(events: SimEvent[]) {
  const done = events.filter((e) => e.type === 'actionCompleted');
  return done[done.length - 1]!;
}

describe('the influencer (5.8)', () => {
  it('the chances by fame', () => {
    expect(streamChances(0)).toEqual({ viral: 5, climb: 15, badBuzz: 0 });
    expect(streamChances(0.5)).toEqual({ viral: 6, climb: 17, badBuzz: 0 });
    expect(streamChances(1)).toEqual({ viral: 7, climb: 19, badBuzz: 10 });
    expect(streamChances(4.5)).toEqual({ viral: 14, climb: 33, badBuzz: 10 });
    expect(streamChances(5)).toEqual({ viral: 15, climb: 35, badBuzz: 10 });
  });

  it('one roll, the lowest rolls best', () => {
    expect(streamResult(2, 0.0899)).toBe('viral');
    expect(streamResult(2, 0.09)).toBe('climb');
    expect(streamResult(2, 0.3199)).toBe('climb');
    expect(streamResult(2, 0.32)).toBe('badBuzz');
    expect(streamResult(2, 0.4199)).toBe('badBuzz');
    expect(streamResult(2, 0.42)).toBeNull();
    expect(streamResult(0.5, 0.22)).toBe('climb');
    expect(streamResult(0.5, 0.23)).toBeNull(); // no bad buzz below fame 1
  });

  it('pays floor(fame), read before the roll', () => {
    const s = adult('regular', { ...WELL, fame: 2.5, money: 0 });
    performWithRoll(s, s.lastSeenAt, 'influencer', 0.05); // viral: 10% at 2.5
    expect(s.stats).toMatchObject({ money: 2, fame: 3.5 });
    const t = adult('regular', { ...WELL, fame: 4.5, money: 0 });
    performWithRoll(t, t.lastSeenAt, 'influencer', NOTHING);
    expect(t.stats).toMatchObject({ money: 4, fame: 4.5 });
    const u = adult('regular', { ...WELL, fame: 0.5, money: 0 });
    performWithRoll(u, u.lastSeenAt, 'influencer', NOTHING);
    expect(u.stats.money).toBe(0);
  });

  it('the pay reads the fame at completion', () => {
    const s = adult('regular', { ...WELL, fame: 3, money: 0 });
    const end = begin(s, s.lastSeenAt, 'influencer');
    advanceTo(s, end - MINUTE_MS);
    setStats(s, { fame: 2 });
    advanceTo(s, end - 1);
    expect(s.action?.id).toBe('influencer');
    performNothing(s, end);
    expect(s.stats.money).toBe(2);
  });

  it('costs 0.5 Hunger and 0.5 Hygiene, no Energy', () => {
    const s = adult('regular', { ...WELL, fame: 0 });
    expect(completedChanges(performWithRoll(s, s.lastSeenAt, 'influencer', NOTHING))).toEqual({
      hunger: -0.5,
      hygiene: -0.5,
    });
  });

  it.each(PET_TYPES)('%s: no Happiness cost and no extra roll (6)', (type) => {
    const s = adult(type, { ...WELL, fame: 0 });
    expect(completedChanges(performWithRoll(s, s.lastSeenAt, 'influencer', NOTHING))).toEqual({
      hunger: -0.5,
      hygiene: -0.5,
    });
    const t = adult(type, { ...WELL, fame: 0 });
    expect(rollsAtCompletion(t, t.lastSeenAt, 'influencer')).toBe(1);
  });

  it('burnout at fame 5, read before the roll', () => {
    const s = adult('regular', { ...WELL, fame: 5 });
    performWithRoll(s, s.lastSeenAt, 'influencer', NOTHING);
    expect(s.stats).toMatchObject({ fame: 5, happiness: 3.5 });
    const climbed = adult('regular', { ...WELL, fame: 4.5 });
    performWithRoll(climbed, climbed.lastSeenAt, 'influencer', 0.01); // viral: 14%
    expect(climbed.stats).toMatchObject({ fame: 5, happiness: 4 });
    const buzz = adult('regular', { ...WELL, fame: 5 });
    performWithRoll(buzz, buzz.lastSeenAt, 'influencer', 0.55); // bad buzz: 50% to 60%
    expect(buzz.stats).toMatchObject({ fame: 4.5, happiness: 3.5 });
    const sad = adult('regular', { ...WELL, happiness: 0, intelligence: 2, fame: 5 });
    performWithRoll(sad, sad.lastSeenAt, 'influencer', NOTHING);
    expect(sad.stats).toMatchObject({ happiness: 0, intelligence: 1.5 }); // the overdraft (4.3)
  });

  it('only a completed stream starts the count over', () => {
    const s = adult('regular', { ...WELL, fame: 2 });
    runTo(s, 700);
    const counted = s.timers.fameDecay!;
    expect(counted).toBe((700 * TIMER_UNITS) / 720);
    startAction(s, s.lastSeenAt, 'influencer');
    runTo(s, 702);
    cancelAction(s, s.lastSeenAt);
    expect(s.timers.fameDecay).toBe((702 * TIMER_UNITS) / 720);
    performWithRoll(s, s.lastSeenAt, 'influencer', NOTHING);
    expect(s.timers.fameDecay).toBe(0);
    runTo(s, 725);
    expect(s.stats.fame).toBe(2); // no loss at 720: the count started over
  });

  it('8 min, 1 h cooldown, no coffee haste', () => {
    const s = adult('regular', { ...WELL, hunger: 3 });
    perform(s, s.lastSeenAt, 'coffee');
    const start = s.lastSeenAt;
    const end = begin(s, start, 'influencer');
    expect(end - start).toBe(8 * MINUTE_MS);
    advanceTo(s, end);
    expect(s.cooldownUntil.influencer).toBe(end + HOUR_MS);
  });

  it('from the adult cake; refused at Hygiene 0 by every type; a sick pet can stream', () => {
    const young = pet('regular', { ...WELL });
    expect(actionStatus(young, young.lastSeenAt, 'influencer')).toEqual({ kind: 'unavailable', reason: 'too-young' });
    const dirty = adult('artistic', { ...WELL, hygiene: 0 });
    expect(actionStatus(dirty, dirty.lastSeenAt, 'influencer')).toEqual({ kind: 'refused', reason: 'too-dirty' });
    const ill = adult('regular', { ...WELL });
    debugFallIll(ill, ill.lastSeenAt, 'happiness');
    expect(actionStatus(ill, ill.lastSeenAt, 'influencer')).toEqual({ kind: 'available' });
  });

  it('the event carries the result', () => {
    const s = adult('regular', { ...WELL, fame: 2 });
    expect(completed(performWithRoll(s, s.lastSeenAt, 'influencer', 0.05))).toMatchObject({ fame: 'viral' });
    const t = adult('regular', { ...WELL, fame: 2 });
    expect(completed(performWithRoll(t, t.lastSeenAt, 'influencer', NOTHING))).not.toHaveProperty('fame');
  });

  it('always one roll', () => {
    const s = adult('regular', { ...WELL, fame: 5 });
    expect(rollsAtCompletion(s, s.lastSeenAt, 'influencer')).toBe(1);
  });

  it('job level = fame × 2', () => {
    expect(jobLevel(adult('regular', { fame: 3 }), 'influencer')).toBe(6);
  });

  it('waits in the queue and starts at its turn whatever the fame', () => {
    const s = adult('regular', { ...WELL, fame: 1, money: 0 });
    const readEnd = begin(s, s.lastSeenAt, 'reading');
    expect(startAction(s, s.lastSeenAt, 'influencer').ok).toBe(true);
    expect(s.queue).toEqual(['influencer']);
    setStats(s, { fame: 0.5 });
    advanceTo(s, readEnd);
    expect(s.action?.id).toBe('influencer');
    performNothing(s, s.action!.endsAt);
    expect(s.stats.money).toBe(0);
  });
});

/** Run to `end`, rigging the stream's roll at completion to give nothing. */
function performNothing(s: GameState, end: number): void {
  advanceTo(s, end - 1);
  rigNextRoll(s, NOTHING);
  advanceTo(s, end);
}

describe('busking raises fame (5.8)', () => {
  const PAY = 0.5; // any pay

  it('the chance by Art', () => {
    expect(buskingFameChance(0)).toBe(5);
    expect(buskingFameChance(2.5)).toBe(15);
    expect(buskingFameChance(5)).toBe(25);
  });

  it('a young busker draws only its pay', () => {
    const young = pet('regular', { ...WELL });
    expect(rollsAtCompletion(young, young.lastSeenAt, 'busking')).toBe(1);
    const grown = adult('regular', { ...WELL });
    expect(rollsAtCompletion(grown, grown.lastSeenAt, 'busking')).toBe(2);
  });

  it('a hit gives 0.5 fame and the climb look', () => {
    const s = adult('regular', { ...WELL, art: 5, fame: 1 });
    const hit = completed(performWithRoll(s, s.lastSeenAt, 'busking', [PAY, 0.248]));
    expect(s.stats.fame).toBe(1.5);
    expect(hit).toMatchObject({ fame: 'climb' });
    const t = adult('regular', { ...WELL, art: 5, fame: 1 });
    const miss = completed(performWithRoll(t, t.lastSeenAt, 'busking', [PAY, 0.25]));
    expect(t.stats.fame).toBe(1);
    expect(miss).not.toHaveProperty('fame');
  });

  it('at fame 5 a hit still shows', () => {
    const s = adult('regular', { ...WELL, art: 5, fame: 5 });
    expect(completed(performWithRoll(s, s.lastSeenAt, 'busking', [PAY, 0.01]))).toMatchObject({ fame: 'climb' });
    expect(s.stats.fame).toBe(5);
  });

  it('busking leaves the decay count alone', () => {
    const s = adult('regular', { ...WELL, art: 5, fame: 2 });
    runTo(s, 100);
    const end = begin(s, s.lastSeenAt, 'busking');
    advanceTo(s, end - 1);
    rigNextRolls(s, [PAY, 0.01]);
    const before = s.timers.fameDecay!;
    advanceTo(s, end);
    expect(s.stats.fame).toBe(2.5);
    expect(s.timers.fameDecay).toBeGreaterThan(before);
  });
});
