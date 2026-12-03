import { describe, expect, it } from 'vitest';
import {
  HOUR_MS,
  MINUTE_MS,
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
  it('15 min, +1.5 Energy at the end, 3 h cooldown', () => {
    const s = pet('regular', { energy: 2 });
    const endsAt = begin(s, at(s, 1), 'powerNap');
    expect(endsAt).toBe(at(s, 16));
    runTo(s, 15);
    expect(s.stats.energy).toBe(2);
    const events = advanceTo(s, endsAt);
    expect(completedChanges(events)).toEqual({ energy: 1.5 });
    expect(s.cooldownUntil.powerNap).toBe(endsAt + 3 * HOUR_MS);
  });

  it('the +1.5 stops at the Energy cap', () => {
    const s = pet('regular', { energy: 3.5 });
    perform(s, at(s, 1), 'powerNap');
    expect(s.stats.energy).toBe(5);
  });

  it('counts as asleep for passive rules: no energy decay, energy regen running, slower hunger', () => {
    const s = pet();
    begin(s, at(s, 1), 'powerNap');
    expect(isAsleep(s)).toBe(true);
    expect(s.inBed).toBe(false);
    expect(s.timers.energyDecay).toBeNull();
    expect(s.timers.energyRegen).toBe(0);
    expect(timerInfo(s, 'hungerDecay').periodMin).toBe(90);
    advanceTo(s, at(s, 16));
    expect(isAsleep(s)).toBe(false);
    expect(s.timers.energyRegen).toBeNull();
    expect(s.timers.energyDecay).toBe(0);
  });

  it('hunger progress is kept across the rate change (45 → 90 → 45 min)', () => {
    const s = pet();
    // Minute 1 awake, minutes 2–16 asleep at half the rate: 8.5 of 45 min done, so 36.5 to go → minute 53.
    perform(s, at(s, 1), 'powerNap');
    runTo(s, 52);
    expect(s.stats.hunger).toBe(2);
    runTo(s, 53);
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
    const s = pet('regular', { energy: 3 });
    begin(s, at(s, 1), 'powerNap');
    const r = cancelAction(s, at(s, 10));
    expect(r.ok).toBe(true);
    expect(isAsleep(s)).toBe(false);
    advanceTo(s, at(s, 20));
    expect(s.stats).toMatchObject({ energy: 3, happiness: 2 });
    expect(s.cooldownUntil).toEqual({});
  });

  it('cancelling at Energy ≤ 2 costs 0.5 Happiness, like waking from bed', () => {
    for (const [energy, happiness] of [
      [0.5, 2.5],
      [2, 2.5],
      [2.5, 3],
      [3.5, 3],
    ] as const) {
      const s = pet('regular', { energy, happiness: 3 });
      begin(s, at(s, 1), 'powerNap');
      expect(cancelAction(s, at(s, 5)).ok).toBe(true);
      expect(s.stats.happiness).toBe(happiness);
    }
  });

  it('a power nap that completes costs no Happiness', () => {
    const s = pet('regular', { energy: 0.5, happiness: 3 });
    perform(s, at(s, 1), 'powerNap');
    expect(s.stats).toMatchObject({ energy: 2, happiness: 3 });
  });

  it('cancelling follows the wake rule: refused at Energy 0', () => {
    const s = pet();
    begin(s, at(s, 1), 'powerNap');
    setStats(s, { energy: 0 });
    expect(cancelAction(s, s.lastSeenAt)).toMatchObject({ ok: false, reason: 'energy-too-low', headShake: true });
    expect(isAsleep(s)).toBe(true);
    expect(s.stats.happiness).toBe(2); // a refused cancel costs nothing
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

  it('its 10 steps split its own length: a shorter bath steps faster, for the same +5 Hygiene', () => {
    const s = pet('regular', { hygiene: 0 });
    const start = at(s, 1);
    begin(s, start, 'bath');
    s.action!.endsAt = start + 25_000; // as if it lasted 25 s
    advanceTo(s, start + 2_499);
    expect(s.stats.hygiene).toBe(0);
    const step1 = advanceTo(s, start + 2_500);
    expect(step1).toContainEqual({ type: 'bathStep', at: start + 2_500, step: 1, hygiene: 0.5 });
    const end = advanceTo(s, start + 25_000);
    expect(end.filter((e) => e.type === 'bathStep')).toHaveLength(9);
    expect(end).toContainEqual(expect.objectContaining({ type: 'actionCompleted', at: start + 25_000 }));
    expect(s.stats.hygiene).toBe(5);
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
    expect(s.stats).toMatchObject({ hygiene: 5, money: 8 });
    expect(s.cooldownUntil).toEqual({});
    expect(startAction(s, s.lastSeenAt, 'bath').ok).toBe(true);
  });

  it('passive hygiene decay still runs during a bath', () => {
    const s = pet('regular', { hygiene: 0 });
    // The hygiene decay fires at minute 90, in the middle of the bath (10 steps of +0.5).
    begin(s, at(s, 90) - 20_000, 'bath');
    advanceTo(s, at(s, 90) + 30_000);
    expect(s.stats.hygiene).toBe(4.5);
  });

  it('passive hygiene decay is every 90 min, H4 every 12 h (see hunger-hygiene and health tests)', () => {
    const s = pet('regular', { hygiene: 0.5 });
    runTo(s, 90);
    expect(s.stats.hygiene).toBe(0);
    expect(timerInfo(s, 'filthy').periodMin).toBe(720);
  });
});

describe('5.5 Wash hands', () => {
  it('3 s, +1 Hygiene at the end, 15 min cooldown', () => {
    const s = pet('regular', { hygiene: 1 });
    const endsAt = begin(s, at(s, 1), 'washHands');
    expect(endsAt).toBe(at(s, 1) + 3_000);
    advanceTo(s, endsAt - 1);
    expect(s.stats.hygiene).toBe(1);
    const events = advanceTo(s, endsAt);
    expect(completedChanges(events)).toEqual({ hygiene: 1 });
    expect(s.cooldownUntil.washHands).toBe(endsAt + 15 * MINUTE_MS);
    expect(actionStatus(s, s.lastSeenAt, 'washHands')).toEqual({ kind: 'cooldown', readyAt: endsAt + 15 * MINUTE_MS });
  });

  it('all-or-nothing: cancelling gives nothing and starts no cooldown', () => {
    const s = pet('regular', { hygiene: 1 });
    begin(s, at(s, 1), 'washHands');
    cancelAction(s, at(s, 1) + 2_000);
    advanceTo(s, at(s, 2));
    expect(s.stats.hygiene).toBe(1);
    expect(s.cooldownUntil).toEqual({});
  });

  it('allowed at full Hygiene, with no effect (the cooldown still starts)', () => {
    const s = pet('regular', { hygiene: 5 });
    expect(actionStatus(s, s.lastSeenAt, 'washHands').kind).toBe('available');
    const events = perform(s, at(s, 1), 'washHands');
    expect(completedChanges(events)).toEqual({});
    expect(s.cooldownUntil.washHands).toBeDefined();
  });

  it('Hygiene 4.5: capped at 5', () => {
    const s = pet('regular', { hygiene: 4.5 });
    perform(s, at(s, 1), 'washHands');
    expect(s.stats.hygiene).toBe(5);
  });

  it('resets the filthy timer (H4)', () => {
    const s = pet('regular', { hygiene: 0 });
    expect(s.timers.filthy).toBe(0);
    perform(s, at(s, 1), 'washHands');
    expect(s.timers.filthy).toBeNull();
  });
});
