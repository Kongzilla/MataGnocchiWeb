import { describe, expect, it } from 'vitest';
import {
  HOUR_MS,
  MINUTE_MS,
  advanceTo,
  debugFallIll,
  debugResetCooldowns,
  debugSetField,
  debugSetVitals,
} from '../../src/sim';
import { adult, begin, perform, setStats } from '../helpers';

// The debug tools' shortcuts (spec 1). The older setters are tested with the rules they touch.

describe('debugSetVitals', () => {
  it.each([3, 5])('sets the five vitals to %d, up and down', (v) => {
    const s = adult('regular', { health: 1, hunger: 1, hygiene: 5, happiness: 0, energy: 1, fitness: 2 });
    debugSetVitals(s, s.lastSeenAt, v);
    expect(s.stats).toMatchObject({ health: v, hunger: v, hygiene: v, happiness: v, energy: v, fitness: 2 });
  });
  it('sets the Happiness first: an anorexic pet at Happiness 0 gets its Hunger too', () => {
    const s = adult('anorexic', { happiness: 0, hunger: 1 });
    debugSetVitals(s, s.lastSeenAt, 5);
    expect(s.stats).toMatchObject({ happiness: 5, hunger: 5 });
  });
  it('keeps the illness cap', () => {
    const s = adult();
    debugFallIll(s, s.lastSeenAt, 'hunger');
    debugSetVitals(s, s.lastSeenAt, 5);
    expect(s.stats).toMatchObject({ hunger: 3, happiness: 5, hygiene: 5, energy: 5, health: 5 });
  });
  it('drops a collapse that was waiting', () => {
    const s = adult('regular', { energy: 1, health: 3 });
    const end = begin(s, s.lastSeenAt, 'doctor');
    setStats(s, { energy: 0 });
    expect(s.pendingCollapse).toBe(true);
    debugSetVitals(s, s.lastSeenAt, 5);
    expect(advanceTo(s, end).some((e) => e.type === 'collapsed')).toBe(false);
  });
});

describe('debugResetCooldowns', () => {
  it('clears the cooldowns and the hidden waits', () => {
    const s = adult('regular', { hunger: 0, health: 2, money: 50 });
    perform(s, s.lastSeenAt, 'cake');
    perform(s, s.lastSeenAt, 'salad');
    perform(s, s.lastSeenAt, 'doctor');
    s.walkConsolationAt = s.lastSeenAt;
    s.pettingReadyAt = s.lastSeenAt + HOUR_MS;
    s.workoutCutCooldownEnd = s.lastSeenAt + 1;
    s.craving = { recipe: 'spaghetti', metAt: s.lastSeenAt };
    debugResetCooldowns(s, s.lastSeenAt);
    expect(s).toMatchObject({
      cooldownUntil: {},
      cakeBonusAt: null,
      saladBonusAt: null,
      walkConsolationAt: null,
      pettingReadyAt: null,
      workoutCutCooldownEnd: null,
      craving: { recipe: 'spaghetti', metAt: s.lastSeenAt - 6 * HOUR_MS }, // due, and the next dish is another
    });
  });
  it('keeps a craving still wanted, the penalties and what is running', () => {
    const s = adult('regular', { hunger: 0, money: 50 });
    perform(s, s.lastSeenAt, 'cake');
    perform(s, s.lastSeenAt, 'coffee');
    s.craving = { recipe: 'burger', metAt: null };
    s.workoutCutStored = true;
    s.perfumedUntil = s.lastSeenAt + HOUR_MS;
    const kept = structuredClone({
      perfumedUntil: s.perfumedUntil,
      cakeLog: s.cakeLog,
      coffeeLog: s.coffeeLog,
      coffeeRushUntil: s.coffeeRushUntil,
      craving: s.craving,
      workoutCutStored: s.workoutCutStored,
      unpairedBuskAt: s.unpairedBuskAt,
      unpairedOvereatAt: s.unpairedOvereatAt,
    });
    debugResetCooldowns(s, s.lastSeenAt);
    expect(s).toMatchObject(kept);
  });
});

describe('debugSetField, the age', () => {
  it.each([
    [100, 62],
    [62, 100],
  ])('draws the natural death again, from %d to %d years', (before, after) => {
    const s = adult('regular', { happiness: 3, intelligence: 0, fitness: 0 });
    debugSetField(s, s.lastSeenAt, 'age', before);
    advanceTo(s, s.lastSeenAt + MINUTE_MS);
    expect(s.naturalDeathAtMinute).not.toBeNull();
    debugSetField(s, s.lastSeenAt, 'age', after);
    const from = s.minutesAlive;
    advanceTo(s, s.lastSeenAt + MINUTE_MS);
    expect(s.phase).toBe('alive');
    // Within the 24 h that follow the new age (4.8), not at the moment drawn for the old one.
    expect(s.naturalDeathAtMinute).toBeGreaterThan(from);
    expect(s.naturalDeathAtMinute).toBeLessThanOrEqual(from + 1 + 24 * 60);
  });
});
