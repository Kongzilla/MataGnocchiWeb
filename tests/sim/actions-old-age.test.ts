import { describe, expect, it } from 'vitest';
import {
  HOUR_MS,
  MINUTE_MS,
  OLD_FROM_AGE,
  actionOffered,
  actionStatus,
  advanceTo,
  cancelAction,
  happinessCap,
  isActivity,
  startAction,
} from '../../src/sim';
import type { ActionId, DebugField, GameState, PetType } from '../../src/sim';
import {
  begin,
  completedChanges,
  perform,
  performWithRoll,
  petWithCakes,
  rollsAtCompletion,
  runTo,
  wallMinute,
} from '../helpers';

/** An old pet with nothing full and no Happiness pace (5.6). */
const old = (type: PetType = 'regular', values: Partial<Record<DebugField, number>> = {}): GameState =>
  petWithCakes(type, 2, {
    age: OLD_FROM_AGE,
    health: 3,
    hunger: 2,
    happiness: 2,
    hygiene: 3,
    energy: 3,
    fitness: 3,
    intelligence: 3,
    ...values,
  });

const OLD_ACTIVITIES = ['gardening', 'meditation'] as const;
/** A type roll that fails for both the depressive (15%) and the nerd (10%). */
const FAIL = 0.5;

describe('5.6 Gardening and meditation', () => {
  it('gardening: 6 min, free, +0.5 Health and +0.5 Happiness, 2 h of cooldown', () => {
    const s = old('regular', { money: 0 });
    const start = s.lastSeenAt;
    expect(completedChanges(perform(s, start, 'gardening'))).toEqual({ health: 0.5, happiness: 0.5 });
    expect(s.cooldownUntil).toEqual({ gardening: start + 6 * MINUTE_MS + 2 * HOUR_MS });
  });

  it('meditation: 20 min, free, +1 Health and +1 Happiness, 3 h of cooldown', () => {
    const s = old('regular', { money: 0 });
    const start = s.lastSeenAt;
    expect(completedChanges(perform(s, start, 'meditation'))).toEqual({ health: 1, happiness: 1 });
    expect(s.cooldownUntil).toEqual({ meditation: start + 20 * MINUTE_MS + 3 * HOUR_MS });
  });

  it('are activities', () => {
    for (const id of OLD_ACTIVITIES) expect(isActivity(id), id).toBe(true);
  });

  it.each(OLD_ACTIVITIES)('%s is not offered before the old cake', (id) => {
    const waiting = petWithCakes('regular', 1, { age: OLD_FROM_AGE });
    expect(actionOffered(waiting, id)).toBe(false);
    expect(startAction(waiting, waiting.lastSeenAt, id)).toMatchObject({ reason: 'too-young', headShake: false });
    expect(actionOffered(old(), id)).toBe(true);
  });

  it.each(OLD_ACTIVITIES)('%s is allowed at full stats, and does nothing when cancelled', (id) => {
    const full = old('regular', { health: 5, happiness: 5 });
    expect(actionStatus(full, full.lastSeenAt, id)).toEqual({ kind: 'available' });
    const s = old();
    begin(s, s.lastSeenAt, id);
    cancelAction(s, s.lastSeenAt + 5 * MINUTE_MS);
    expect(s.stats).toMatchObject({ health: 3, happiness: 2 });
    expect(s.cooldownUntil).toEqual({});
  });

  // Minutes at Happiness < 2, 2 to 3.5, ≥ 4: the spec 5.6 table.
  const TABLE = [
    ['regular', 'gardening', [8, 6, 4]],
    ['regular', 'meditation', [26, 20, 15]],
    ['nerd', 'gardening', [15, 11, 8]],
    ['nerd', 'meditation', [33, 25, 18]],
  ] as const;
  it.each(TABLE)('%s %s: the Happiness pace gives %j min', (type, id, minutes) => {
    const bands = [
      [0, 1.5],
      [2, 3.5],
      [4, 5],
    ];
    bands.forEach((band, i) => {
      for (const happiness of band) {
        const s = old(type, { happiness });
        expect(begin(s, s.lastSeenAt, id) - s.lastSeenAt, `Happiness ${happiness}`).toBe(minutes[i]! * MINUTE_MS);
      }
    });
  });

  it('the coffee haste halves them', () => {
    for (const [id, minutes] of [
      ['gardening', 3],
      ['meditation', 10],
    ] as const) {
      const s = old('regular', { money: 20 });
      perform(s, s.lastSeenAt, 'coffee');
      const start = s.lastSeenAt;
      expect(begin(s, start, id) - start, id).toBe(minutes * MINUTE_MS);
    }
  });

  it.each(['regular', 'artistic'] as const)('%s: both are refused at Hygiene 0', (type) => {
    for (const id of OLD_ACTIVITIES) {
      const s = old(type, { hygiene: 0 });
      expect(startAction(s, s.lastSeenAt, id), id).toMatchObject({ reason: 'too-dirty', headShake: true });
    }
  });

  it('the active type refuses meditation above Energy 3, never gardening', () => {
    const s = old('active', { energy: 3.5 });
    expect(actionStatus(s, s.lastSeenAt, 'meditation')).toEqual({ kind: 'refused', reason: 'too-energetic' });
    expect(actionStatus(s, s.lastSeenAt, 'gardening')).toEqual({ kind: 'available' });
    const calm = old('active', { energy: 3 });
    expect(actionStatus(calm, calm.lastSeenAt, 'meditation')).toEqual({ kind: 'available' });
  });

  it('gardening isn’t exercise: the Fitness loss goes on', () => {
    const s = old();
    runTo(s, wallMinute(s) + 60);
    const progress = s.timers.fitnessDecay!;
    expect(progress).toBeGreaterThan(0);
    perform(s, s.lastSeenAt, 'gardening');
    expect(s.timers.fitnessDecay).toBeGreaterThan(progress);
  });
});

describe('6 The types and the old pet’s activities', () => {
  it('meditation goes past the depressive and hyperphagic caps, gardening doesn’t', () => {
    expect(happinessCap('depressive', 'meditation')).toBe(5);
    expect(happinessCap('hyperphagic', 'meditation')).toBe(5);
    for (const [type, cap] of [
      ['depressive', 3],
      ['hyperphagic', 4],
    ] as const) {
      const calm = old(type, { happiness: cap });
      performWithRoll(calm, calm.lastSeenAt, 'meditation', FAIL);
      expect(calm.stats.happiness, type).toBe(cap + 1);
      const gardener = old(type, { happiness: cap });
      performWithRoll(gardener, gardener.lastSeenAt, 'gardening', FAIL);
      expect(gardener.stats, type).toMatchObject({ happiness: cap, health: 3.5 });
    }
  });

  it.each(OLD_ACTIVITIES)('%s: the depressive 15% and the nerd 10% rolls, its only ones', (id) => {
    const gains = { gardening: 0.5, meditation: 1 }[id];
    const roll = (type: PetType, value: number): Partial<Record<string, number>> => {
      const s = old(type);
      return completedChanges(performWithRoll(s, s.lastSeenAt, id, value));
    };
    expect(roll('depressive', 0.149).happiness).toBe(gains + 0.5);
    expect(roll('depressive', 0.15).happiness).toBe(gains);
    expect(roll('nerd', 0.099).intelligence).toBe(0.5);
    expect(roll('nerd', 0.1).intelligence).toBeUndefined();
    for (const [type, rolls] of [
      ['regular', 0],
      ['depressive', 1],
      ['nerd', 1],
    ] as const) {
      const s = old(type);
      expect(rollsAtCompletion(s, s.lastSeenAt, id), type).toBe(rolls);
    }
  });
});

describe('4.7 The old pet’s Intelligence loss', () => {
  const afterAnHour = (type: PetType, id: ActionId, roll: number): { before: number; s: GameState } => {
    const s = old(type);
    runTo(s, wallMinute(s) + 60);
    const before = s.timers.intelligenceDecay!;
    expect(before).toBeGreaterThan(0);
    performWithRoll(s, s.lastSeenAt, id, roll);
    return { before, s };
  };

  it('a completed meditation restarts it, gardening doesn’t', () => {
    expect(afterAnHour('regular', 'meditation', FAIL).s.timers.intelligenceDecay).toBe(0);
    const { before, s } = afterAnHour('regular', 'gardening', FAIL);
    expect(s.timers.intelligenceDecay).toBeGreaterThan(before);
  });

  it('a cancelled meditation doesn’t', () => {
    const s = old();
    runTo(s, wallMinute(s) + 60);
    begin(s, s.lastSeenAt, 'meditation');
    cancelAction(s, s.lastSeenAt + MINUTE_MS);
    advanceTo(s, s.lastSeenAt + MINUTE_MS);
    expect(s.timers.intelligenceDecay).toBeGreaterThan(0);
  });

  it('a nerd’s lucky roll after gardening restarts it', () => {
    expect(afterAnHour('nerd', 'gardening', 0.05).s.timers.intelligenceDecay).toBe(0);
    expect(afterAnHour('nerd', 'gardening', FAIL).s.timers.intelligenceDecay).toBeGreaterThan(0);
  });
});
