import { describe, expect, it } from 'vitest';
import { FOOD, HOUR_MS, actionStatus, advanceTo, cancelAction, startAction } from '../../src/sim';
import type { ActionId, GameState } from '../../src/sim';
import { at, begin, completedChanges, perform, pet, setStats, surviveTo } from '../helpers';

const FOODS = ['burger', 'cake', 'salad', 'coffee', 'water', 'ketchup'] as const;
const MEALS = ['burger', 'cake', 'salad', 'ketchup'] as const;
const DRINKS = ['coffee', 'water'] as const;

describe('5.3 Feeding: each item', () => {
  it('burger: 30 s, 3 coins, +3.5 Hunger, −0.5 Hygiene', () => {
    const s = pet('regular', { hunger: 1 });
    const events = perform(s, at(s, 1), 'burger');
    expect(s.action).toBeNull();
    expect(completedChanges(events)).toEqual({ hunger: 3.5, hygiene: -0.5, money: -3 });
    expect(events[0]).toMatchObject({ at: at(s, 1) + 30_000 });
  });

  it('cake: 10 s, 2 coins, +1.5 Hunger, −0.5 Hygiene, +0.5 Happiness (first cake)', () => {
    const s = pet();
    const events = perform(s, at(s, 1), 'cake');
    expect(completedChanges(events)).toEqual({ hunger: 1.5, hygiene: -0.5, happiness: 0.5, money: -2 });
    expect(events[0]).toMatchObject({ at: at(s, 1) + 10_000 });
  });

  it('salad: 20 s, 1 coin, +2.5 Hunger, −0.5 Hygiene, +0.5 Health (first salad)', () => {
    const s = pet();
    const events = perform(s, at(s, 1), 'salad');
    expect(completedChanges(events)).toEqual({ hunger: 2.5, hygiene: -0.5, health: 0.5, money: -1 });
    expect(events[0]).toMatchObject({ at: at(s, 1) + 20_000 });
  });

  it('coffee: 5 s, 5 coins, +0.5 Hunger, +1 Energy, no Hygiene cost', () => {
    const s = pet();
    const events = perform(s, at(s, 1), 'coffee');
    expect(completedChanges(events)).toEqual({ hunger: 0.5, energy: 1, money: -5 });
    expect(events[0]).toMatchObject({ at: at(s, 1) + 5_000 });
  });

  it('water: 5 s, free, +0.5 Hunger, no Hygiene cost, 4 h cooldown', () => {
    const s = pet();
    const events = perform(s, at(s, 1), 'water');
    expect(completedChanges(events)).toEqual({ hunger: 0.5 });
    expect(events[0]).toMatchObject({ at: at(s, 1) + 5_000 });
    expect(s.cooldownUntil.water).toBe(at(s, 1) + 5_000 + 4 * HOUR_MS);
    expect(actionStatus(s, s.lastSeenAt, 'water')).toEqual({ kind: 'cooldown', readyAt: s.cooldownUntil.water });
  });

  it('ketchup: 5 s, free, +1 Hunger, −1 Happiness, −0.5 Hygiene (a meal), no cooldown', () => {
    const s = pet('regular', { happiness: 3 });
    const events = perform(s, at(s, 1), 'ketchup');
    expect(completedChanges(events)).toEqual({ hunger: 1, happiness: -1, hygiene: -0.5 });
    expect(events[0]).toMatchObject({ at: at(s, 1) + 5_000 });
    expect(s.cooldownUntil).toEqual({});
  });

  it('meals and coffee have no cooldown', () => {
    for (const id of ['burger', 'cake', 'salad', 'coffee', 'ketchup'] as const) {
      const s = pet('regular', { money: 20, hunger: 0, happiness: 4 });
      perform(s, at(s, 1), id);
      expect(s.cooldownUntil).toEqual({});
      expect(actionStatus(s, s.lastSeenAt, id).kind).toBe('available');
    }
  });

  it('cancelling a meal has no effect and costs nothing', () => {
    const s = pet();
    begin(s, at(s, 1), 'burger');
    cancelAction(s, at(s, 1) + 29_000);
    advanceTo(s, at(s, 2));
    expect(s.stats).toMatchObject({ hunger: 2, money: 5, hygiene: 2 });
  });

  it('eating resets the starving timer (H3) once Hunger is above 0', () => {
    const s = pet('regular', { hunger: 0 });
    advanceTo(s, at(s, 30));
    expect(s.timers.starving).not.toBeNull();
    perform(s, at(s, 30), 'salad');
    expect(s.timers.starving).toBeNull();
  });
});

describe('5.2 Food refusals (head shake)', () => {
  function refusal(s: GameState, id: ActionId) {
    return startAction(s, s.lastSeenAt, id);
  }

  it('Hunger 5: meals (ketchup included) are refused', () => {
    for (const id of MEALS) {
      expect(refusal(pet('regular', { hunger: 5, money: 99 }), id)).toMatchObject({
        ok: false,
        reason: 'hunger-full',
        headShake: true,
      });
    }
  });

  it('Hunger 5: drinks (coffee, water) are allowed, and Hunger stays at 5', () => {
    for (const id of DRINKS) {
      const s = pet('regular', { hunger: 5, money: 99, fitness: 2 });
      const events = perform(s, at(s, 1), id);
      expect(s.stats.hunger).toBe(5);
      expect(s.stats.fitness).toBe(2); // +0.5 over the maximum is not overeating
      expect(events.some((e) => e.type === 'overate')).toBe(false);
    }
    const c = pet('regular', { hunger: 5, energy: 2 });
    perform(c, at(c, 1), 'coffee');
    expect(c.stats.energy).toBe(3);
  });

  it('drinks are still refused for the other food reasons', () => {
    for (const id of DRINKS) {
      expect(refusal(pet('regular', { hunger: 5, happiness: 1.5, money: 99 }), id)).toMatchObject({
        reason: 'too-sad-to-eat',
      });
      expect(refusal(pet('anorexic', { hunger: 3, happiness: 3, money: 99 }), id)).toMatchObject({
        reason: 'anorexic-hunger',
      });
    }
    expect(refusal(pet('regular', { hunger: 5, money: 4 }), 'coffee')).toMatchObject({ reason: 'not-enough-money' });
  });

  it('Happiness < 2: all food is refused; Happiness 2 is enough', () => {
    for (const id of FOODS) {
      expect(refusal(pet('regular', { happiness: 1.5, money: 99 }), id)).toMatchObject({ reason: 'too-sad-to-eat' });
      expect(refusal(pet('regular', { happiness: 2, money: 99 }), id).ok).toBe(true);
    }
  });

  it('not enough money', () => {
    for (const id of ['burger', 'cake', 'salad', 'coffee'] as const) {
      const cost = FOOD[id].cost;
      expect(refusal(pet('regular', { money: cost - 1 }), id)).toMatchObject({
        reason: 'not-enough-money',
        headShake: true,
      });
      expect(refusal(pet('regular', { money: cost }), id).ok).toBe(true);
    }
    for (const id of ['water', 'ketchup'] as const) {
      expect(FOOD[id].cost).toBe(0);
      expect(refusal(pet('regular', { money: 0 }), id).ok).toBe(true);
    }
  });

  it('money is charged when the meal completes, not when it starts', () => {
    const s = pet('regular', { money: 3 });
    begin(s, at(s, 1), 'burger');
    expect(s.stats.money).toBe(3);
    advanceTo(s, at(s, 2));
    expect(s.stats.money).toBe(0);
  });
});

describe('4.2 Overeating', () => {
  it('a meal pushing Hunger at least 1 above 5 costs 0.5 Fitness, Hunger is clamped to 5', () => {
    const s = pet('regular', { hunger: 2.5, fitness: 2 });
    const events = perform(s, at(s, 1), 'burger'); // 6.0
    expect(s.stats.hunger).toBe(5);
    expect(s.stats.fitness).toBe(1.5);
    expect(events).toContainEqual({ type: 'overate', at: at(s, 1) + 30_000, fitnessLoss: 0.5 });
  });

  it('less than 1 above the maximum is not overeating', () => {
    const s = pet('regular', { hunger: 2, fitness: 2 });
    const events = perform(s, at(s, 1), 'burger'); // 5.5
    expect(s.stats.hunger).toBe(5);
    expect(s.stats.fitness).toBe(2);
    expect(events.some((e) => e.type === 'overate')).toBe(false);
  });

  it('hyperphagic: overeating costs 1 Fitness', () => {
    const s = pet('hyperphagic', { hunger: 4, fitness: 2, happiness: 4 });
    perform(s, at(s, 1), 'cake'); // 5.5: not overeating
    expect(s.stats.fitness).toBe(2);
    setStats(s, { hunger: 4 });
    perform(s, s.lastSeenAt, 'salad'); // 6.5
    expect(s.stats.fitness).toBe(1);
    expect(s.stats.hunger).toBe(5);
  });
});

describe('Anorexic and ketchup', () => {
  it('the Hunger maximum is the Happiness before the ketchup lowers it', () => {
    const s = pet('anorexic', { hunger: 2, happiness: 3 });
    perform(s, at(s, 1), 'ketchup');
    expect(s.stats).toMatchObject({ hunger: 3, happiness: 2 });
    // Now Hunger ≥ Happiness: food is refused.
    expect(startAction(s, s.lastSeenAt, 'ketchup')).toMatchObject({ reason: 'anorexic-hunger' });
  });
});

describe('5.3 Once-per-24 h bonuses', () => {
  const refill = { health: 4, hunger: 2, hygiene: 4, energy: 4, happiness: 3, money: 50 };

  it('cake: +0.5 Happiness at most once per 24 h, counted from the cake that got it', () => {
    const s = pet('regular', { money: 50 });
    perform(s, at(s, 1), 'cake');
    const bonusAt = s.cakeBonusAt!;
    expect(bonusAt).toBe(at(s, 1) + 10_000);
    expect(s.stats.happiness).toBe(2.5);

    setStats(s, { hunger: 2 });
    const second = perform(s, s.lastSeenAt, 'cake');
    expect(completedChanges(second).happiness).toBeUndefined();
    expect(s.cakeBonusAt).toBe(bonusAt);
    expect(actionStatus(s, s.lastSeenAt, 'cake').kind).toBe('available'); // the cake stays available

    surviveTo(s, 24 * 60, refill);
    // Completes 1 ms before the 24 h are up: no bonus.
    perform(s, bonusAt + 24 * HOUR_MS - 10_001, 'cake');
    expect(s.stats.happiness).toBe(3);
    // Completes after the 24 h: bonus.
    setStats(s, { hunger: 2 });
    perform(s, s.lastSeenAt, 'cake');
    expect(s.stats.happiness).toBe(3.5);
    expect(s.cakeBonusAt).toBe(bonusAt + 24 * HOUR_MS + 9_999);
  });

  it('cake: exactly 24 h later gets the bonus again', () => {
    const s = pet('regular', { money: 50 });
    perform(s, at(s, 1), 'cake');
    const bonusAt = s.cakeBonusAt!;
    surviveTo(s, 24 * 60, refill);
    perform(s, bonusAt + 24 * HOUR_MS - 10_000, 'cake');
    expect(s.stats.happiness).toBe(3.5);
    expect(s.cakeBonusAt).toBe(bonusAt + 24 * HOUR_MS);
  });

  it('salad: +0.5 Health at most once per 24 h', () => {
    const s = pet('regular', { money: 50 });
    perform(s, at(s, 1), 'salad');
    expect(s.stats.health).toBe(2.5);
    const bonusAt = s.saladBonusAt!;
    setStats(s, { hunger: 2 });
    perform(s, s.lastSeenAt, 'salad');
    expect(s.stats.health).toBe(2.5);

    surviveTo(s, 24 * 60, refill);
    perform(s, bonusAt + 24 * HOUR_MS - 20_000, 'salad');
    expect(s.stats.health).toBe(4.5);
  });

  it('the bonus is used up even when the stat is already at its maximum', () => {
    const s = pet('regular', { health: 5 });
    perform(s, at(s, 1), 'salad');
    expect(s.saladBonusAt).toBe(at(s, 1) + 20_000);
    setStats(s, { health: 3, hunger: 2 });
    perform(s, s.lastSeenAt, 'salad');
    expect(s.stats.health).toBe(3);

    const d = pet('depressive', { happiness: 3.5 });
    perform(d, at(d, 1), 'cake');
    expect(d.stats.happiness).toBe(3.5);
    expect(d.cakeBonusAt).toBe(at(d, 1) + 10_000);
  });
});
