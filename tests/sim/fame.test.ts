import { describe, expect, it } from 'vitest';
import { advanceTo, debugSetField, goToBed, statShown } from '../../src/sim';
import { TIMER_UNITS, startingStats } from '../../src/sim/constants';
import { inheritedStats } from '../../src/sim/lifecycle';
import { adult, at, newborn, pet, petWithCakes, runTo, surviveTo } from '../helpers';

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
