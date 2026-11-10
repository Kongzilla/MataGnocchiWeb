import { describe, expect, it } from 'vitest';
import {
  HOUR_MS,
  actionStatus,
  advanceTo,
  cancelAction,
  goToBed,
  isAsleep,
  startAction,
  timerInfo,
  wakeUp,
} from '../../src/sim';
import { at, begin, completedChanges, perform, pet, runTo, setStats } from '../helpers';

describe('5.4 Power nap', () => {
  it('15 min, +1 Energy at the end, 3 h cooldown', () => {
    const s = pet('regular', { energy: 2 });
    const endsAt = begin(s, at(s, 1), 'powerNap');
    expect(endsAt).toBe(at(s, 16));
    runTo(s, 15);
    expect(s.stats.energy).toBe(2);
    const events = advanceTo(s, endsAt);
    expect(completedChanges(events)).toEqual({ energy: 1 });
    expect(s.cooldownUntil.powerNap).toBe(endsAt + 3 * HOUR_MS);
  });

  it('counts as asleep for passive rules: no energy decay, energy regen running, slower hunger', () => {
    const s = pet();
    begin(s, at(s, 1), 'powerNap');
    expect(isAsleep(s)).toBe(true);
    expect(s.inBed).toBe(false);
    expect(s.timers.energyDecay).toBeNull();
    expect(s.timers.energyRegen).toBe(0);
    expect(timerInfo(s, 'hungerDecay').periodMin).toBe(180);
    advanceTo(s, at(s, 16));
    expect(isAsleep(s)).toBe(false);
    expect(s.timers.energyRegen).toBeNull();
    expect(s.timers.energyDecay).toBe(0);
  });

  it('hunger progress is kept across the rate change (60 → 180 → 60 min)', () => {
    const s = pet();
    perform(s, at(s, 1), 'powerNap'); // minutes 2–16 asleep: 15 min at a third of the rate
    runTo(s, 69);
    expect(s.stats.hunger).toBe(2);
    runTo(s, 70);
    expect(s.stats.hunger).toBe(1.5);
  });

  it('is refused at Energy ≥ 4 (head shake)', () => {
    const tired = pet('regular', { energy: 4 });
    expect(startAction(tired, tired.lastSeenAt, 'powerNap')).toMatchObject({
      ok: false,
      reason: 'nap-energy-too-high',
      headShake: true,
    });
    const s = pet('regular', { energy: 3.5 });
    expect(startAction(s, s.lastSeenAt, 'powerNap').ok).toBe(true);
  });

  it('bed rules do not apply: no Wake up, no going to bed during a nap', () => {
    const s = pet();
    begin(s, at(s, 1), 'powerNap');
    expect(wakeUp(s, at(s, 2))).toMatchObject({ ok: false, reason: 'not-in-bed' });
    expect(goToBed(s, at(s, 2))).toMatchObject({ ok: false, reason: 'busy' });
    expect(actionStatus(s, at(s, 2), 'reading')).toEqual({ kind: 'unavailable', reason: 'busy' });
  });

  it('cancelling wakes the pet with no effect and no cooldown', () => {
    const s = pet();
    begin(s, at(s, 1), 'powerNap');
    const r = cancelAction(s, at(s, 10));
    expect(r.ok).toBe(true);
    expect(isAsleep(s)).toBe(false);
    advanceTo(s, at(s, 20));
    expect(s.stats.energy).toBe(2);
    expect(s.cooldownUntil).toEqual({});
  });

  it('cancelling follows the wake rule: refused at Energy 0', () => {
    const s = pet();
    begin(s, at(s, 1), 'powerNap');
    setStats(s, { energy: 0 });
    expect(cancelAction(s, s.lastSeenAt)).toMatchObject({ ok: false, reason: 'energy-too-low', headShake: true });
    expect(isAsleep(s)).toBe(true);
  });
});

describe('5.5 Bathing', () => {
  it('+0.5 Hygiene for every full 5 s, applied as it goes, stops after 50 s', () => {
    const s = pet('regular', { hygiene: 0 });
    const start = at(s, 1) + 2_000;
    const endsAt = begin(s, start, 'bath');
    expect(endsAt).toBe(start + 50_000);

    advanceTo(s, start + 4_999);
    expect(s.stats.hygiene).toBe(0);
    const step1 = advanceTo(s, start + 5_000);
    expect(s.stats.hygiene).toBe(0.5);
    expect(step1).toContainEqual({ type: 'bathStep', at: start + 5_000, step: 1, hygiene: 0.5 });
    advanceTo(s, start + 24_999);
    expect(s.stats.hygiene).toBe(2);

    const end = advanceTo(s, endsAt);
    expect(s.stats.hygiene).toBe(5);
    expect(end).toContainEqual(expect.objectContaining({ type: 'actionCompleted', at: endsAt, action: 'bath' }));
    expect(s.action).toBeNull();
  });

  it('the filthy timer (H4) resets at the first step', () => {
    const s = pet('regular', { hygiene: 0 });
    expect(s.timers.filthy).toBe(0);
    begin(s, at(s, 1), 'bath');
    advanceTo(s, at(s, 1) + 5_000);
    expect(s.timers.filthy).toBeNull();
  });

  it('cancelling keeps the Hygiene already earned', () => {
    const s = pet('regular', { hygiene: 1 });
    begin(s, at(s, 1), 'bath');
    cancelAction(s, at(s, 1) + 12_000);
    expect(s.stats.hygiene).toBe(2);
    advanceTo(s, at(s, 2));
    expect(s.stats.hygiene).toBe(2);
  });

  it('no cost, no cooldown, allowed at full Hygiene with no effect', () => {
    const s = pet('regular', { hygiene: 5 });
    expect(actionStatus(s, at(s, 0), 'bath').kind).toBe('available');
    perform(s, at(s, 1), 'bath');
    expect(s.stats).toMatchObject({ hygiene: 5, money: 5 });
    expect(s.cooldownUntil).toEqual({});
    expect(startAction(s, s.lastSeenAt, 'bath').ok).toBe(true);
  });

  it('passive hygiene decay still runs during a bath', () => {
    const s = pet('regular', { hygiene: 0 });
    // The hygiene decay fires at minute 60, in the middle of the bath (10 steps of +0.5).
    begin(s, at(s, 60) - 20_000, 'bath');
    advanceTo(s, at(s, 60) + 30_000);
    expect(s.stats.hygiene).toBe(4.5);
  });
});
