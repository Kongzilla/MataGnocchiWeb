import { describe, expect, it } from 'vitest';
import {
  FOOD,
  HOUR_MS,
  MINUTE_MS,
  PET_TYPES,
  actionCost,
  actionOffered,
  actionStatus,
  advanceTo,
  bonusReadyAt,
  cancelAction,
  celebrateBirthday,
  debugNewEgg,
  debugSetField,
  goToBed,
  recentCoffees,
  sendGhostToHeaven,
  startAction,
  timerInfo,
  workoutCutState,
} from '../../src/sim';
import type { ActionId, GameState, PetType } from '../../src/sim';
import { ADULT_FROM_AGE, AGE_STEP_YEARS, OLD_FROM_AGE } from '../../src/sim/constants';
import { at, begin, completedChanges, perform, pet, petWithCakes, runTo, setStats, surviveTo, adult } from '../helpers';

const FOODS = ['burger', 'cake', 'salad', 'coffee', 'water', 'ketchup'] as const;
const MEALS = ['burger', 'cake', 'salad', 'ketchup'] as const;
const DRINKS = ['coffee', 'water'] as const;

describe('5.3 Feeding: each item', () => {
  it('burger: 30 s, 3 coins, +3.5 Hunger, −1 Hygiene', () => {
    const s = pet('regular', { hunger: 1 });
    const events = perform(s, at(s, 1), 'burger');
    expect(s.action).toBeNull();
    expect(completedChanges(events)).toEqual({ hunger: 3.5, hygiene: -1, money: -3 });
    expect(events[0]).toMatchObject({ at: at(s, 1) + 30_000 });
  });

  it('cake: 10 s, 2 coins, +1.5 Hunger, −1 Hygiene, +1 Happiness (first cake)', () => {
    const s = pet();
    const events = perform(s, at(s, 1), 'cake');
    expect(completedChanges(events)).toEqual({ hunger: 1.5, hygiene: -1, happiness: 1, money: -2 });
    expect(events[0]).toMatchObject({ at: at(s, 1) + 10_000 });
  });

  it('salad: 20 s, 1 coin, +2.5 Hunger, −1 Hygiene, +0.5 Health (first salad)', () => {
    const s = pet();
    const events = perform(s, at(s, 1), 'salad');
    expect(completedChanges(events)).toEqual({ hunger: 2.5, hygiene: -1, health: 0.5, money: -1 });
    expect(events[0]).toMatchObject({ at: at(s, 1) + 20_000 });
  });

  it('coffee: 5 s, 5 coins, +0.5 Hunger, +1 Energy, no Hygiene cost', () => {
    const s = adult();
    const events = perform(s, at(s, 1), 'coffee');
    expect(completedChanges(events)).toEqual({ hunger: 0.5, energy: 1, money: -5 });
    expect(events[0]).toMatchObject({ at: at(s, 1) + 5_000 });
  });

  it('water: 5 s, free, +1 Hunger, no Hygiene cost, 4 h cooldown', () => {
    const s = pet();
    const events = perform(s, at(s, 1), 'water');
    expect(completedChanges(events)).toEqual({ hunger: 1 });
    expect(events[0]).toMatchObject({ at: at(s, 1) + 5_000 });
    expect(s.cooldownUntil.water).toBe(at(s, 1) + 5_000 + 4 * HOUR_MS);
    expect(actionStatus(s, s.lastSeenAt, 'water')).toEqual({ kind: 'cooldown', readyAt: s.cooldownUntil.water });
  });

  it('ketchup: 5 s, free, +1 Hunger, −0.5 Happiness, −1 Hygiene (a meal), no cooldown', () => {
    const s = pet('regular', { happiness: 3 });
    const events = perform(s, at(s, 1), 'ketchup');
    expect(completedChanges(events)).toEqual({ hunger: 1, happiness: -0.5, hygiene: -1 });
    expect(events[0]).toMatchObject({ at: at(s, 1) + 5_000 });
    expect(s.cooldownUntil).toEqual({});
  });

  it('meals and coffee have no cooldown', () => {
    for (const id of ['burger', 'cake', 'salad', 'coffee', 'ketchup'] as const) {
      const s = adult('regular', { money: 20, hunger: 0, happiness: 4 });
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
    expect(s.stats).toMatchObject({ hunger: 2, money: 8, hygiene: 2 });
  });

  it('eating resets the starving timer (H3) once Hunger is above 0', () => {
    const s = pet('regular', { hunger: 0 });
    advanceTo(s, at(s, 30));
    expect(s.timers.starving).not.toBeNull();
    perform(s, at(s, 30), 'salad');
    expect(s.timers.starving).toBeNull();
  });
});

describe('4.4 Meals: −1 Hygiene, then −0.5 more 30 min later', () => {
  it('the delayed loss lands in the minute step whose end reaches completion + 30 min', () => {
    const s = pet();
    perform(s, at(s, 1), 'burger'); // completes at minute 1 + 30 s
    expect(s.stats.hygiene).toBe(1);
    expect(s.mealHygieneDue).toEqual([at(s, 31) + 30_000]);
    runTo(s, 31);
    expect(s.stats.hygiene).toBe(1);
    runTo(s, 32);
    expect(s.stats.hygiene).toBe(0.5);
    expect(s.mealHygieneDue).toEqual([]);
  });

  it('due exactly on a minute boundary: that minute step applies it', () => {
    const s = pet();
    perform(s, at(s, 1) - 5_000, 'ketchup'); // completes exactly at minute 1, after its step
    expect(s.mealHygieneDue).toEqual([at(s, 31)]);
    advanceTo(s, at(s, 31) - 1);
    expect(s.stats.hygiene).toBe(1);
    advanceTo(s, at(s, 31));
    expect(s.stats.hygiene).toBe(0.5);
  });

  it('each meal has its own; two due in the same minute both apply', () => {
    const s = pet('regular', { hygiene: 5, hunger: 0, money: 20 });
    perform(s, at(s, 1), 'cake'); // due at 31 min + 10 s
    perform(s, at(s, 1) + 20_000, 'salad'); // due at 31 min + 40 s
    perform(s, at(s, 10), 'ketchup'); // due at 40 min + 5 s
    expect(s.stats.hygiene).toBe(2);
    runTo(s, 32);
    expect(s.stats.hygiene).toBe(1);
    runTo(s, 41);
    expect(s.stats.hygiene).toBe(0.5);
  });

  it('drinks have none, and a cancelled meal schedules nothing', () => {
    const s = adult('regular', { money: 20 });
    perform(s, at(s, 1), 'coffee');
    perform(s, at(s, 2), 'water');
    begin(s, at(s, 3), 'burger');
    cancelAction(s, at(s, 3) + 10_000);
    expect(s.mealHygieneDue).toEqual([]);
    runTo(s, 40);
    expect(s.stats.hygiene).toBe(2);
  });

  it('applies asleep too', () => {
    const s = pet();
    perform(s, at(s, 1), 'salad');
    goToBed(s, at(s, 2));
    runTo(s, 32);
    expect(s.inBed).toBe(true);
    expect(s.stats.hygiene).toBe(0.5);
  });

  it('at Hygiene 0 it does nothing (no overflow) and is still used up', () => {
    const s = pet('regular', { hygiene: 1, health: 4 });
    perform(s, at(s, 1), 'burger');
    expect(s.stats.hygiene).toBe(0);
    runTo(s, 32);
    expect(s.stats).toMatchObject({ hygiene: 0, health: 4 });
    expect(s.mealHygieneDue).toEqual([]);
  });

  it('a new egg (reset, 8.4) clears the pending losses', () => {
    const s = pet();
    perform(s, at(s, 1), 'burger');
    debugNewEgg(s, at(s, 2));
    expect(s.mealHygieneDue).toEqual([]);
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

  it('water at Hunger 4 to 5 fills Hunger to 5 and never costs Fitness, even 1 over (drinks never overeat)', () => {
    for (const hunger of [4, 4.5, 5]) {
      const s = pet('regular', { hunger, fitness: 2 });
      const events = perform(s, at(s, 1), 'water');
      expect(s.stats.hunger, `Hunger ${hunger}`).toBe(5);
      expect(s.stats.fitness, `Hunger ${hunger}`).toBe(2);
      expect(events.some((e) => e.type === 'overate')).toBe(false);
    }
    // A meal reaching the margin still overeats (here the second of a pair, which costs Fitness).
    const m = pet('regular', { hunger: 4, fitness: 2 });
    m.unpairedOvereatAt = at(m, 0);
    perform(m, at(m, 1), 'burger'); // 4 + 3.5 = 7.5
    expect(m.stats.fitness).toBe(1.5);
  });

  it('Hunger 5: drinks (coffee, water) are allowed, and Hunger stays at 5', () => {
    for (const id of DRINKS) {
      const s = adult('regular', { hunger: 5, money: 99, fitness: 2 });
      const events = perform(s, at(s, 1), id);
      expect(s.stats.hunger).toBe(5);
      expect(s.stats.fitness).toBe(2); // drinks are never overeating
      expect(events.some((e) => e.type === 'overate')).toBe(false);
    }
    const c = adult('regular', { hunger: 5, energy: 2 });
    perform(c, at(c, 1), 'coffee');
    expect(c.stats.energy).toBe(3);
  });

  it('drinks are still refused for the other food reasons', () => {
    for (const id of DRINKS) {
      expect(refusal(adult('regular', { hunger: 5, happiness: 1, money: 99 }), id)).toMatchObject({
        reason: 'too-sad-to-eat',
      });
      expect(refusal(adult('anorexic', { hunger: 3, happiness: 3, money: 99 }), id)).toMatchObject({
        reason: 'anorexic-hunger',
      });
    }
    expect(refusal(adult('regular', { hunger: 5, money: 4 }), 'coffee')).toMatchObject({
      reason: 'not-enough-money',
      headShake: false,
    });
  });

  it('Happiness ≤ 1 and Hunger ≥ 1: all food is refused; Happiness 1.5 is enough', () => {
    for (const id of FOODS) {
      for (const [happiness, hunger] of [
        [1, 1],
        [0, 4.5],
      ]) {
        expect(refusal(adult('regular', { happiness, hunger, money: 99 }), id)).toMatchObject({
          reason: 'too-sad-to-eat',
          headShake: true,
        });
      }
      expect(refusal(adult('regular', { happiness: 1.5, hunger: 1, money: 99 }), id).ok).toBe(true);
    }
  });

  it('Hunger < 1: the pet eats whatever its Happiness', () => {
    for (const id of FOODS) {
      for (const happiness of [0, 0.5, 1]) {
        expect(refusal(adult('regular', { happiness, hunger: 0.5, money: 99 }), id).ok).toBe(true);
      }
    }
  });

  it('anorexic: its cap is never below 2, so at Hunger < 1 it eats even at Happiness 0', () => {
    for (const id of FOODS) {
      expect(refusal(adult('anorexic', { happiness: 0, hunger: 0, money: 99 }), id).ok).toBe(true);
      expect(refusal(adult('anorexic', { happiness: 1, hunger: 0.5, money: 99 }), id).ok).toBe(true);
      // Hunger 2 at Happiness 1.5: at the cap (2), refused.
      expect(refusal(adult('anorexic', { happiness: 1.5, hunger: 2, money: 99 }), id)).toMatchObject({
        reason: 'anorexic-hunger',
      });
    }
  });

  it('not enough money: greyed out with no head shake', () => {
    for (const id of ['burger', 'cake', 'salad', 'coffee'] as const) {
      const cost = actionCost(adult(), id);
      const poor = adult('regular', { money: cost - 1 });
      expect(actionStatus(poor, poor.lastSeenAt, id)).toEqual({ kind: 'unaffordable', cost });
      expect(refusal(poor, id)).toMatchObject({ reason: 'not-enough-money', headShake: false });
      expect(refusal(adult('regular', { money: cost }), id).ok).toBe(true);
    }
    for (const id of ['water', 'ketchup'] as const) {
      expect(actionCost(adult(), id)).toBe(0);
      expect(refusal(adult('regular', { money: 0 }), id).ok).toBe(true);
    }
  });

  it('an adult with 3 coins can’t afford a burger (greyed out, no head shake)', () => {
    const s = petWithCakes('regular', 1, { age: ADULT_FROM_AGE, money: 3 });
    expect(actionStatus(s, s.lastSeenAt, 'burger')).toEqual({ kind: 'unaffordable', cost: 4 });
    expect(refusal(s, 'burger')).toMatchObject({ reason: 'not-enough-money', headShake: false });
  });

  it('not enough money wins over the refusals: greyed out, not a head shake', () => {
    const full = pet('regular', { hunger: 5, money: 0 });
    expect(actionStatus(full, full.lastSeenAt, 'burger')).toEqual({ kind: 'unaffordable', cost: 3 });
    const sad = adult('regular', { happiness: 0, hunger: 2, money: 0 });
    expect(actionStatus(sad, sad.lastSeenAt, 'coffee')).toEqual({ kind: 'unaffordable', cost: 5 });
    const anorexic = pet('anorexic', { happiness: 2, hunger: 3, money: 1 });
    expect(refusal(anorexic, 'cake')).toMatchObject({ reason: 'not-enough-money', headShake: false });
  });

  it('money is charged when the meal completes, not when it starts', () => {
    const s = pet('regular', { money: 3 });
    begin(s, at(s, 1), 'burger');
    expect(s.stats.money).toBe(3);
    advanceTo(s, at(s, 2));
    expect(s.stats.money).toBe(0);
  });
});

describe('4.2 Overeating: in pairs, the second within 6 h costs 0.5 Fitness', () => {
  /** Burger from Hunger 2.5 (6: 1 over 5, an overeat) completing at `endsAt`. Returns its Fitness loss. */
  const overeatAt = (s: GameState, endsAt: number): number => {
    const start = endsAt - FOOD.burger.durationMs;
    advanceTo(s, start);
    setStats(s, { hunger: 2.5 });
    const events = perform(s, start, 'burger');
    const overate = events.find((e) => e.type === 'overate');
    if (overate?.type !== 'overate') throw new Error('no overeat');
    return overate.fitnessLoss;
  };

  it('a meal pushing Hunger at least 1 above 5 is an overeat; Hunger is clamped to 5; the first is free', () => {
    const s = pet('regular', { hunger: 2.5, fitness: 2 });
    const events = perform(s, at(s, 1), 'burger'); // 6.0
    expect(s.stats.hunger).toBe(5);
    expect(s.stats.fitness).toBe(2);
    expect(events).toContainEqual({ type: 'overate', at: at(s, 1) + 30_000, fitnessLoss: 0 });
    expect(s.unpairedOvereatAt).toBe(at(s, 1) + 30_000);
  });

  it('the next one within 6 h costs 0.5 Fitness and pairs with it; the one after is free again', () => {
    const s = pet('regular', { fitness: 2, money: 50 });
    expect(overeatAt(s, at(s, 2))).toBe(0);
    expect(overeatAt(s, at(s, 300))).toBe(0.5);
    expect(s.stats.fitness).toBe(1.5);
    expect(s.unpairedOvereatAt).toBeNull();
    expect(overeatAt(s, at(s, 310))).toBe(0);
    expect(s.unpairedOvereatAt).toBe(at(s, 310));
    expect(overeatAt(s, at(s, 320))).toBe(0.5);
    expect(s.stats.fitness).toBe(1);
  });

  it('exactly 6 h after the unpaired one counts as free (and becomes the unpaired one); 1 ms less pairs', () => {
    const s = pet('regular', { fitness: 2 });
    expect(overeatAt(s, at(s, 2))).toBe(0);
    surviveTo(s, 361);
    expect(overeatAt(s, at(s, 362))).toBe(0);
    expect(s.unpairedOvereatAt).toBe(at(s, 362));
    expect(s.stats.fitness).toBe(2);

    const t = pet('regular', { fitness: 2 });
    expect(overeatAt(t, at(t, 2))).toBe(0);
    surviveTo(t, 361);
    expect(overeatAt(t, at(t, 362) - 1)).toBe(0.5);
  });

  it('a meal that is not an overeat leaves the unpaired one as it is', () => {
    const s = pet('regular', { fitness: 2, money: 50 });
    expect(overeatAt(s, at(s, 2))).toBe(0);
    setStats(s, { hunger: 2 });
    perform(s, at(s, 3), 'burger'); // 5.5: not overeating
    expect(s.unpairedOvereatAt).toBe(at(s, 2));
    expect(overeatAt(s, at(s, 10))).toBe(0.5);
  });

  it('a new egg (reset, 8.4) clears the unpaired one', () => {
    const s = pet();
    overeatAt(s, at(s, 2));
    debugNewEgg(s, at(s, 3));
    expect(s.unpairedOvereatAt).toBeNull();
  });

  it('less than 1 above the maximum is not overeating', () => {
    const s = pet('regular', { hunger: 2, fitness: 2 });
    const events = perform(s, at(s, 1), 'burger'); // 5.5
    expect(s.stats.hunger).toBe(5);
    expect(s.stats.fitness).toBe(2);
    expect(events.some((e) => e.type === 'overate')).toBe(false);
  });

  it('hyperphagic: overeating pairs and costs Fitness like every type', () => {
    const s = pet('hyperphagic', { hunger: 4, fitness: 2, happiness: 4, money: 20 });
    perform(s, at(s, 1), 'cake'); // 5.5: not overeating
    expect(s.unpairedOvereatAt).toBeNull();
    setStats(s, { hunger: 4 });
    perform(s, s.lastSeenAt, 'salad'); // 6.5: free
    expect(s.stats.fitness).toBe(2);
    setStats(s, { hunger: 4 });
    perform(s, s.lastSeenAt, 'salad'); // 6.5: paired
    expect(s.stats.fitness).toBe(1.5);
    expect(s.stats.hunger).toBe(5);
  });
});

describe('Anorexic and ketchup', () => {
  it('the meal uses the cap from before the ketchup, then its −0.5 Happiness cuts Hunger, at no Fitness', () => {
    const s = pet('anorexic', { hunger: 3, happiness: 4, fitness: 2 });
    perform(s, at(s, 1), 'ketchup'); // exactly the cap of 4: no overflow
    expect(s.stats).toMatchObject({ hunger: 3.5, happiness: 3.5, fitness: 2 }); // cut to the new cap, 3.5
    // Now Hunger is at its cap: food is refused.
    expect(startAction(s, s.lastSeenAt, 'ketchup')).toMatchObject({ reason: 'anorexic-hunger' });
  });
});

describe('5.3 Cake overindulgence: from the 3rd cake within 6 h, −0.5 Fitness each', () => {
  // Hunger 0 and +1.5 per cake: three cakes stay under 5, so no overeating penalty.
  const refill = { health: 4, hunger: 0, hygiene: 4, energy: 2, happiness: 3 };

  /** Eat `n` cakes from `start`, `gapMs` apart (back to back by default). Returns each completion time. */
  function cakes(s: GameState, start: number, n: number, gapMs = 0): number[] {
    const done: number[] = [];
    let t = start;
    for (let i = 0; i < n; i++) {
      t = begin(s, t, 'cake');
      advanceTo(s, t);
      done.push(t);
      t += gapMs;
    }
    return done;
  }

  it('the first 2 are free, the 3rd and later cost 0.5 Fitness each', () => {
    const s = pet('regular', { hunger: 0, fitness: 3, money: 100 });
    const done = cakes(s, at(s, 1), 2);
    expect(s.stats.fitness).toBe(3);
    expect(s.cakeLog).toEqual(done);
    const third = completedChanges(perform(s, s.lastSeenAt, 'cake'));
    expect(third).toMatchObject({ hunger: 1.5, money: -2, fitness: -0.5 });
    expect(s.cakeLog).toHaveLength(3);
  });

  it('stacks with the overeating penalty, and is never refused', () => {
    const s = pet('regular', { hunger: 0, fitness: 3, money: 100 });
    cakes(s, at(s, 1), 3); // Hunger 4.5, Fitness 2.5
    expect(actionStatus(s, s.lastSeenAt, 'cake')).toEqual({ kind: 'available' });
    s.unpairedOvereatAt = at(s, 1); // so this overeat is the costly second of a pair
    const fourth = completedChanges(perform(s, s.lastSeenAt, 'cake')); // 6 is 1 over 5: overeating
    expect(fourth.fitness).toBe(-1);
    expect(s.stats.fitness).toBe(1.5);
  });

  it('a cake leaves the window exactly 6 h after it completed', () => {
    const s = pet('regular', { hunger: 0, fitness: 3, money: 100 });
    const [first] = cakes(s, at(s, 1), 2);
    surviveTo(s, 360, refill);
    setStats(s, { fitness: 3 });
    // Completes 1 ms before the first cake is 6 h old: it still counts.
    perform(s, first! + 6 * HOUR_MS - 10_001, 'cake');
    expect(s.stats.fitness).toBe(2.5);

    const t = pet('regular', { hunger: 0, fitness: 3, money: 100 });
    const [first2] = cakes(t, at(t, 1), 2, 60_000);
    surviveTo(t, 360, refill);
    setStats(t, { fitness: 3 });
    // Completes exactly 6 h after the first: only 1 left in the window, free.
    perform(t, first2! + 6 * HOUR_MS - 10_000, 'cake');
    expect(t.stats.fitness).toBe(3);
    expect(t.cakeLog).toHaveLength(2); // the first one was pruned
    // That makes 2 again: the next one costs.
    perform(t, t.lastSeenAt, 'cake');
    expect(t.stats.fitness).toBe(2.5);
  });

  it('costly cakes count in the window too, and a cancelled cake does not', () => {
    const s = pet('regular', { hunger: 0, fitness: 3, money: 100 });
    cakes(s, at(s, 1), 3); // the 3rd costs
    begin(s, s.lastSeenAt, 'cake');
    cancelAction(s, s.lastSeenAt + 1_000);
    expect(s.cakeLog).toHaveLength(3);
    expect(s.stats.money).toBe(94);
  });

  it('at Fitness 0 the 3rd cake costs 0.5 Health instead', () => {
    const s = pet('regular', { hunger: 0, fitness: 0, health: 3, money: 100 });
    cakes(s, at(s, 1), 2);
    expect(s.stats.health).toBe(3);
    const third = completedChanges(perform(s, s.lastSeenAt, 'cake'));
    expect(third.health).toBe(-0.5);
    expect(third).not.toHaveProperty('fitness');
  });

  it('which can kill, like the 5th coffee', () => {
    const s = pet('regular', { hunger: 0, fitness: 0, health: 3, money: 100 });
    cakes(s, at(s, 1), 2);
    setStats(s, { health: 0.5 });
    perform(s, s.lastSeenAt, 'cake');
    expect(s.phase).toBe('dead');
  });

  it('an overeat that takes the last Fitness leaves the cake to cost Health', () => {
    const s = pet('regular', { hunger: 4.5, fitness: 0.5, health: 3, money: 100 });
    s.cakeLog = [s.lastSeenAt, s.lastSeenAt];
    s.unpairedOvereatAt = s.lastSeenAt;
    expect(completedChanges(perform(s, s.lastSeenAt, 'cake'))).toMatchObject({ fitness: -0.5, health: -0.5 });
  });

  it('one cake every 4 h never costs anything, and always gives its Happiness', () => {
    const s = pet('regular', { fitness: 2, money: 100 });
    for (let i = 0; i < 4; i++) {
      surviveTo(s, 1 + i * 241);
      setStats(s, { hunger: 2, happiness: 3, fitness: 2 });
      const changes = completedChanges(perform(s, s.lastSeenAt, 'cake'));
      expect(changes.happiness, `cake ${i + 1}`).toBe(1);
      expect(changes, `cake ${i + 1}`).not.toHaveProperty('fitness');
    }
  });

  it('a new pet starts with an empty log', () => {
    const s = pet('regular', { hunger: 0, money: 100 });
    cakes(s, at(s, 0), 2);
    setStats(s, { health: 0 }); // the pet dies at the next minute
    runTo(s, 1);
    expect(s.phase).toBe('dead');
    sendGhostToHeaven(s, s.lastSeenAt);
    expect(s.cakeLog).toEqual([]);
  });
});

describe('5.3 Too much coffee: from the 5th coffee within 24 h, −0.5 Health each', () => {
  const refill = { health: 4, hunger: 2, hygiene: 4, energy: 2, happiness: 3 };

  /** Drink `n` coffees from `start`, `gapMs` apart (back to back by default). Returns each completion time. */
  function coffees(s: GameState, start: number, n: number, gapMs = 0): number[] {
    const done: number[] = [];
    let t = start;
    for (let i = 0; i < n; i++) {
      t = begin(s, t, 'coffee');
      advanceTo(s, t);
      done.push(t);
      t += gapMs;
    }
    return done;
  }

  it('the first 4 are free, the 5th and later cost 0.5 Health each', () => {
    const s = adult('regular', { health: 4, money: 100 });
    const done = coffees(s, at(s, 1), 4);
    expect(s.stats.health).toBe(4);
    expect(s.coffeeLog).toEqual(done);
    const fifth = completedChanges(perform(s, s.lastSeenAt, 'coffee'));
    expect(fifth).toMatchObject({ hunger: 0.5, money: -5, health: -0.5 });
    perform(s, s.lastSeenAt, 'coffee');
    expect(s.stats.health).toBe(3);
    expect(s.coffeeLog).toHaveLength(6);
  });

  it('coffee is never refused for it', () => {
    const s = adult('regular', { money: 100 });
    coffees(s, at(s, 1), 6);
    expect(actionStatus(s, s.lastSeenAt, 'coffee')).toEqual({ kind: 'available' });
  });

  it('a coffee leaves the window exactly 24 h after it completed', () => {
    const s = adult('regular', { health: 4, money: 100 });
    const [first] = coffees(s, at(s, 1), 4);
    surviveTo(s, 1440, refill);
    // Completes 1 ms before the first coffee is 24 h old: it still counts.
    perform(s, first! + 24 * HOUR_MS - 5_001, 'coffee');
    expect(s.stats.health).toBe(3.5);

    const t = adult('regular', { health: 4, money: 100 });
    const [first2] = coffees(t, at(t, 1), 4, 60_000);
    surviveTo(t, 1440, refill);
    // Completes exactly 24 h after the first: only 3 left in the window, free.
    perform(t, first2! + 24 * HOUR_MS - 5_000, 'coffee');
    expect(t.stats.health).toBe(4);
    expect(t.coffeeLog).toHaveLength(4); // the first one was pruned
    // That makes 4 again: the next one costs.
    perform(t, t.lastSeenAt, 'coffee');
    expect(t.stats.health).toBe(3.5);
  });

  it('coffees that cost Health count in the window too', () => {
    const s = adult('regular', { health: 5, money: 100 });
    const done = coffees(s, at(s, 1), 6); // the 5th and 6th cost
    expect(s.stats.health).toBe(4);
    surviveTo(s, 1441, { ...refill, health: 5 });
    // 24 h after the 2nd: the 1st and 2nd are out, the 3rd to 6th (two of them paid in Health) are in.
    perform(s, done[1]! + 24 * HOUR_MS - 5_000, 'coffee');
    expect(s.stats.health).toBe(4.5);
  });

  it('a cancelled coffee does not count', () => {
    const s = adult('regular', { health: 4, money: 100 });
    coffees(s, at(s, 1), 4);
    begin(s, s.lastSeenAt, 'coffee');
    cancelAction(s, s.lastSeenAt + 1_000);
    expect(s.coffeeLog).toHaveLength(4);
    expect(s.stats.money).toBe(80);
  });

  it('the Health loss can kill the pet', () => {
    const s = adult('regular', { health: 0.5, money: 100 });
    coffees(s, at(s, 0), 4);
    expect(s.phase).toBe('alive');
    const events = perform(s, s.lastSeenAt, 'coffee');
    expect(s.stats.health).toBe(0);
    expect(s.phase).toBe('dead');
    expect(events.map((e) => e.type)).toEqual(['actionCompleted', 'diedOfHealth']);
  });

  it('a new pet starts with an empty log and no coffee rush', () => {
    const s = adult('regular', { health: 0.5, money: 100 });
    coffees(s, at(s, 0), 5);
    expect(s.phase).toBe('dead');
    expect(s.coffeeRushUntil).not.toBeNull();
    sendGhostToHeaven(s, s.lastSeenAt);
    expect(s.coffeeLog).toEqual([]);
    expect(s.coffeeRushUntil).toBeNull();
  });

  describe('the coffee rush: from the 4th coffee within 24 h, the energy decay is 15 min faster for 6 h', () => {
    it('the 4th coffee starts it, 6 h from its completion; the first 3 do not', () => {
      const s = adult('regular', { money: 100 });
      const done = coffees(s, at(s, 1), 3);
      expect(s.coffeeRushUntil).toBeNull();
      const [fourth] = coffees(s, done[2]!, 1);
      expect(s.coffeeRushUntil).toBe(fourth! + 6 * HOUR_MS);
      expect(s.stats.health).toBe(2); // Health is only from the 5th
      expect(timerInfo(s, 'energyDecay').periodMin).toBe(90);
    });

    it('takes the awake decay from every 105 min to every 90, and back after 6 h', () => {
      const fed = { health: 5, hunger: 4, hygiene: 4, happiness: 4 };
      const energyAt = (minute: number) => {
        surviveTo(s, minute, fed);
        return s.stats.energy;
      };
      const s = adult('regular', { ...fed, energy: 4, money: 100 });
      expect(energyAt(35)).toBe(4); // a third of 105
      coffees(s, at(s, 35), 4); // done within a minute: the rush covers the minutes up to 395
      expect(s.stats.energy).toBe(5);
      // The last two thirds take 60 min at 90.
      expect(energyAt(94)).toBe(5);
      expect(energyAt(95)).toBe(4.5);
      expect(energyAt(394)).toBe(3); // the 4th at minute 365
      // At 395 the timer is a third of the way again: the rest takes 70 min at 105 (not 60 at 90).
      expect(energyAt(464)).toBe(3);
      expect(energyAt(465)).toBe(2.5);
    });

    it('a minute ending exactly 6 h after the coffee is no longer faster', () => {
      const s = adult('regular', { energy: 5, hunger: 4, money: 100 });
      coffees(s, at(s, 1) - 12_500, 4); // 5 s, then 3 hasted coffees of 2.5 s: the 4th completes exactly at minute 1
      expect(s.coffeeRushUntil).toBe(at(s, 361));
      runTo(s, 360);
      expect(timerInfo(s, 'energyDecay').periodMin).toBe(90);
      runTo(s, 361);
      expect(timerInfo(s, 'energyDecay').periodMin).toBe(105);
    });

    it('each further coffee in the window restarts the full 6 h from its own completion', () => {
      const s = adult('regular', { health: 4, money: 100 });
      coffees(s, at(s, 1), 4);
      surviveTo(s, 120, refill);
      const [fifth] = coffees(s, at(s, 120), 1);
      expect(s.coffeeRushUntil).toBe(fifth! + 6 * HOUR_MS);
    });

    it('the window is the same as for the Health cost: a coffee exactly 24 h old no longer counts', () => {
      const s = adult('regular', { money: 100 });
      const done = coffees(s, at(s, 1), 4, 60_000);
      const rush = s.coffeeRushUntil;
      surviveTo(s, 1441, refill);
      // 24 h after the 1st: only 3 left in the window, so this one is the 4th and restarts it.
      const [late] = coffees(s, done[0]! + 24 * HOUR_MS - 5_000, 1);
      expect(s.coffeeRushUntil).toBe(late! + 6 * HOUR_MS);
      expect(rush).toBe(done[3]! + 6 * HOUR_MS);
      // 2 h after the 3rd is 24 h old: only the late one is left, so this one restarts nothing.
      surviveTo(s, 1442 + 120, refill);
      coffees(s, done[2]! + 24 * HOUR_MS + 2 * HOUR_MS, 1);
      expect(s.coffeeRushUntil).toBe(late! + 6 * HOUR_MS);
    });

    it('stacks with Hunger 0: 105 → 90 → 75 min, or 120 → 105 → 90 at Fitness 5', () => {
      const s = adult('regular', { money: 100 });
      coffees(s, at(s, 1), 4);
      setStats(s, { hunger: 0 });
      expect(timerInfo(s, 'energyDecay').periodMin).toBe(75);
      setStats(s, { fitness: 5 });
      expect(timerInfo(s, 'energyDecay').periodMin).toBe(90);
      setStats(s, { hunger: 2 });
      expect(timerInfo(s, 'energyDecay').periodMin).toBe(105);
    });

    it('the player can put the pet to bed or start a power nap only below Energy 1 (head shake)', () => {
      const s = adult('regular', { money: 100 });
      coffees(s, at(s, 1), 4);
      for (const energy of [2.5, 1]) {
        setStats(s, { energy });
        expect(goToBed(s, s.lastSeenAt)).toMatchObject({ ok: false, reason: 'energy-too-high', headShake: true });
        expect(actionStatus(s, s.lastSeenAt, 'powerNap')).toEqual({ kind: 'refused', reason: 'nap-energy-too-high' });
        expect(startAction(s, s.lastSeenAt, 'powerNap')).toMatchObject({ ok: false, headShake: true });
      }
      setStats(s, { energy: 0.5 });
      expect(actionStatus(s, s.lastSeenAt, 'powerNap')).toEqual({ kind: 'available' });
      expect(goToBed(s, s.lastSeenAt).ok).toBe(true);
    });

    it('once the rush is over, the usual limits are back (bed < 3, nap < 4)', () => {
      const s = adult('regular', { money: 100 });
      coffees(s, at(s, 1), 4);
      surviveTo(s, 362, refill); // the 4th coffee completed 20 s after minute 1: the rush ends in minute 362
      expect(s.coffeeRushUntil).toBeLessThanOrEqual(s.lastTickAt);
      setStats(s, { energy: 3.5 });
      expect(actionStatus(s, s.lastSeenAt, 'powerNap')).toEqual({ kind: 'available' });
      setStats(s, { energy: 2.5 });
      expect(goToBed(s, s.lastSeenAt).ok).toBe(true);
    });

    it('a collapse still puts the pet in bed during the rush', () => {
      const s = adult('regular', { money: 100 });
      const [, , , fourth] = coffees(s, at(s, 1), 4);
      setStats(s, { energy: 0.5 });
      const minute = Math.ceil((fourth! - s.bornAt!) / 60_000) + 90; // the decay, every 90 min
      const events = runTo(s, minute);
      expect(events).toContainEqual(expect.objectContaining({ type: 'fellAsleep', cause: 'collapse' }));
      expect(s.inBed).toBe(true);
    });

    it('a cancelled coffee does not start it', () => {
      const s = adult('regular', { money: 100 });
      coffees(s, at(s, 1), 3);
      begin(s, s.lastSeenAt, 'coffee');
      cancelAction(s, s.lastSeenAt + 1_000);
      expect(s.coffeeRushUntil).toBeNull();
    });
  });

  it('recentCoffees counts what the next coffee depends on', () => {
    const s = adult('regular', { money: 100 });
    const [first] = coffees(s, at(s, 1), 3);
    expect(recentCoffees(s, s.lastSeenAt)).toBe(3);
    expect(recentCoffees(s, first! + 24 * HOUR_MS - 1)).toBe(3);
    expect(recentCoffees(s, first! + 24 * HOUR_MS)).toBe(2);
  });
});

describe('5.3 The bonuses of the cake, once per 4 h, and of the salad, once per 6 h', () => {
  const refill = { health: 4, hunger: 2, hygiene: 4, energy: 4, happiness: 3, money: 50 };

  it('bonusReadyAt: null (ready now) when never given, otherwise the last time plus the window', () => {
    expect(bonusReadyAt(null, HOUR_MS)).toBeNull();
    expect(bonusReadyAt(1000, HOUR_MS)).toBe(1000 + HOUR_MS);
  });

  it('cake: +1 Happiness at most once per 4 h, counted from the cake that got it', () => {
    const s = pet('regular', { money: 50 });
    perform(s, at(s, 1), 'cake');
    const bonusAt = s.cakeBonusAt!;
    expect(bonusAt).toBe(at(s, 1) + 10_000);
    expect(s.stats.happiness).toBe(3);

    setStats(s, { hunger: 2 });
    const second = perform(s, s.lastSeenAt, 'cake');
    expect(completedChanges(second).happiness).toBeUndefined();
    expect(s.cakeBonusAt).toBe(bonusAt);
    expect(actionStatus(s, s.lastSeenAt, 'cake').kind).toBe('available'); // the cake stays available

    surviveTo(s, 4 * 60, refill);
    // Completes 1 ms before the 4 h are up: no bonus.
    perform(s, bonusAt + 4 * HOUR_MS - 10_001, 'cake');
    expect(s.stats.happiness).toBe(3);
    // Completes after the 4 h: bonus.
    setStats(s, { hunger: 2 });
    perform(s, s.lastSeenAt, 'cake');
    expect(s.stats.happiness).toBe(4);
    expect(s.cakeBonusAt).toBe(bonusAt + 4 * HOUR_MS + 9_999);
  });

  it('cake: exactly 4 h later gets the bonus again', () => {
    const s = pet('regular', { money: 50 });
    perform(s, at(s, 1), 'cake');
    const bonusAt = s.cakeBonusAt!;
    surviveTo(s, 4 * 60, refill);
    perform(s, bonusAt + 4 * HOUR_MS - 10_000, 'cake');
    expect(s.stats.happiness).toBe(4);
    expect(s.cakeBonusAt).toBe(bonusAt + 4 * HOUR_MS);
  });

  it('salad: +0.5 Health at most once per 6 h', () => {
    const s = pet('regular', { money: 50 });
    perform(s, at(s, 1), 'salad');
    expect(s.stats.health).toBe(2.5);
    const bonusAt = s.saladBonusAt!;
    setStats(s, { hunger: 2 });
    perform(s, s.lastSeenAt, 'salad');
    expect(s.stats.health).toBe(2.5);

    surviveTo(s, 6 * 60, refill);
    perform(s, bonusAt + 6 * HOUR_MS - 20_000, 'salad');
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

describe('5.3 Food prices follow the birthday cakes', () => {
  /** What `perform` takes for `id` (money 10, Hunger low so every meal is accepted). */
  function paid(s: GameState, id: ActionId): number {
    const before = s.stats.money;
    perform(s, s.lastSeenAt, id);
    return before - s.stats.money;
  }

  it('burger, cake and salad: 1 coin more from the adult cake, also after the old one', () => {
    for (const [cakes, burger, cake, salad] of [
      [0, 3, 2, 1],
      [1, 4, 3, 2],
      [2, 4, 3, 2],
    ] as const) {
      for (const [id, cost] of [
        ['burger', burger],
        ['cake', cake],
        ['salad', salad],
      ] as const) {
        const s = petWithCakes('regular', cakes, { age: OLD_FROM_AGE, money: 10, hunger: 0 });
        expect(actionCost(s, id), `${id}, ${cakes} cakes`).toBe(cost);
        expect(paid(s, id), `${id}, ${cakes} cakes`).toBe(cost);
      }
    }
  });

  it('a pet past 20 whose cake is waiting pays the young prices', () => {
    const s = petWithCakes('regular', 0, { age: 25 });
    expect(['burger', 'cake', 'salad'].map((id) => actionCost(s, id as ActionId))).toEqual([3, 2, 1]);
  });

  it('coffee, water and ketchup: the same price after every cake', () => {
    for (const cakes of [0, 1, 2]) {
      const s = petWithCakes('regular', cakes, { age: OLD_FROM_AGE });
      expect(
        ['coffee', 'water', 'ketchup'].map((id) => actionCost(s, id as ActionId)),
        `${cakes} cakes`,
      ).toEqual([5, 0, 0]);
    }
  });

  it('food: one price per age step', () => {
    // actionCost's `!` on FOOD[id].costByAgeStep[s.birthdaysCelebrated] relies on this length.
    for (const food of Object.values(FOOD)) expect(food.costByAgeStep).toHaveLength(AGE_STEP_YEARS.length + 1);
  });
});

describe('5.3 burger and the workout cooldown', () => {
  const CUT_COOLDOWN = 4 * HOUR_MS;
  const FULL_COOLDOWN = 6 * HOUR_MS;

  /** Run to `minute` (stats kept up), then eat a burger. Returns its completion. */
  function burger(s: GameState, minute: number): number {
    surviveTo(s, minute);
    setStats(s, { hunger: 1, happiness: 4, money: 20 });
    const end = begin(s, s.lastSeenAt, 'burger');
    advanceTo(s, end);
    return end;
  }

  /** Run to `minute` (stats kept up), then work out. Returns its completion. */
  function workout(s: GameState, minute: number): number {
    surviveTo(s, minute);
    setStats(s, { hunger: 3, energy: 4, hygiene: 4, happiness: 4 });
    const end = begin(s, s.lastSeenAt, 'workout');
    advanceTo(s, end);
    return end;
  }

  it('no workout cooldown: a burger makes the next workout’s cooldown 4 h', () => {
    const s = pet();
    burger(s, 1);
    expect(s.workoutCutStored).toBe(true);
    expect(workoutCutState(s, s.lastSeenAt)).toBe('stored');
    const end = workout(s, 2);
    expect(s.cooldownUntil.workout).toBe(end + CUT_COOLDOWN);
    expect(s.workoutCutStored).toBe(false);
    expect(workoutCutState(s, end)).toBe('used');
    expect(workoutCutState(s, end + CUT_COOLDOWN)).toBe('none');
  });

  it('a second burger before the workout stores nothing more', () => {
    const s = pet();
    burger(s, 1);
    burger(s, 2);
    const end = workout(s, 3);
    expect(s.cooldownUntil.workout).toBe(end + CUT_COOLDOWN);
  });

  it('the stored cut is used once', () => {
    const s = pet();
    burger(s, 1);
    workout(s, 2);
    const end = workout(s, 2 + 5 * 60);
    expect(s.cooldownUntil.workout).toBe(end + FULL_COOLDOWN);
    expect(workoutCutState(s, end)).toBe('none');
  });

  it('a burger during a running 6 h cooldown ends it 2 h earlier, a second one does nothing', () => {
    const s = pet();
    const end = workout(s, 1);
    burger(s, 60);
    expect(s.cooldownUntil.workout).toBe(end + CUT_COOLDOWN);
    expect(workoutCutState(s, s.lastSeenAt)).toBe('used');
    burger(s, 120);
    expect(s.cooldownUntil.workout).toBe(end + CUT_COOLDOWN);
    expect(s.workoutCutStored).toBe(false);
  });

  it('a burger during the 4 h cooldown from a stored cut does nothing', () => {
    const s = pet();
    burger(s, 1);
    const end = workout(s, 2);
    burger(s, 60);
    expect(s.cooldownUntil.workout).toBe(end + CUT_COOLDOWN);
    expect(s.workoutCutStored).toBe(false);
  });

  it('a burger with less than 2 h left makes the workout available at its completion, and stores nothing', () => {
    const s = pet();
    workout(s, 1); // its cooldown ends near minute 371
    const burgerEnd = burger(s, 300);
    expect(s.cooldownUntil.workout).toBe(burgerEnd);
    expect(actionStatus(s, burgerEnd, 'workout').kind).toBe('available');
    expect(s.workoutCutStored).toBe(false);
    const end = workout(s, 301);
    expect(s.cooldownUntil.workout).toBe(end + FULL_COOLDOWN);
  });

  it('a burger after the cooldown has run out stores a cut', () => {
    const s = pet();
    workout(s, 1);
    burger(s, 400);
    expect(s.workoutCutStored).toBe(true);
    const end = workout(s, 401);
    expect(s.cooldownUntil.workout).toBe(end + CUT_COOLDOWN);
  });

  it('a cancelled burger does nothing; a cancelled workout keeps the stored cut', () => {
    const idle = pet();
    setStats(idle, { hunger: 1, money: 20 });
    begin(idle, at(idle, 1), 'burger');
    cancelAction(idle, at(idle, 1) + 10_000);
    expect(idle.workoutCutStored).toBe(false);

    const cooling = pet();
    const end = workout(cooling, 1);
    surviveTo(cooling, 60);
    setStats(cooling, { hunger: 1, money: 20 });
    begin(cooling, cooling.lastSeenAt, 'burger');
    cancelAction(cooling, cooling.lastSeenAt + 10_000);
    expect(cooling.cooldownUntil.workout).toBe(end + FULL_COOLDOWN);

    const stored = pet();
    burger(stored, 1);
    surviveTo(stored, 2);
    setStats(stored, { hunger: 3, energy: 4, hygiene: 4 });
    begin(stored, stored.lastSeenAt, 'workout');
    cancelAction(stored, stored.lastSeenAt + MINUTE_MS);
    expect(stored.workoutCutStored).toBe(true);
    const workoutEnd = workout(stored, 3);
    expect(stored.cooldownUntil.workout).toBe(workoutEnd + CUT_COOLDOWN);
  });

  it('every type: the workout gets 4 h after a burger, the active type’s too', () => {
    for (const type of PET_TYPES) {
      const s = pet(type as PetType);
      burger(s, 1);
      const end = workout(s, 2);
      expect(s.cooldownUntil.workout, type).toBe(end + CUT_COOLDOWN);
    }
  });

  it('a new life clears the cut', () => {
    const stored = pet();
    burger(stored, 1);
    debugNewEgg(stored, at(stored, 2));
    expect(stored.workoutCutStored).toBe(false);

    const used = pet();
    workout(used, 1);
    burger(used, 60);
    debugNewEgg(used, at(used, 61));
    expect(used.workoutCutCooldownEnd).toBeNull();
  });
});

describe('5.3 Adult food', () => {
  it('coffee: not offered before the adult cake', () => {
    for (const s of [
      petWithCakes('regular', 0, { age: ADULT_FROM_AGE - 1, money: 10 }),
      petWithCakes('regular', 0, { age: 25, money: 10 }), // its cake is still waiting
    ]) {
      expect(actionOffered(s, 'coffee')).toBe(false);
      expect(actionStatus(s, s.lastSeenAt, 'coffee')).toEqual({ kind: 'unavailable', reason: 'too-young' });
      expect(startAction(s, s.lastSeenAt, 'coffee')).toMatchObject({
        ok: false,
        reason: 'too-young',
        headShake: false,
      });
      expect(s.action).toBeNull();
    }
    const adult = petWithCakes('regular', 0, { age: 25, money: 10 });
    celebrateBirthday(adult, adult.lastSeenAt);
    expect(actionOffered(adult, 'coffee')).toBe(true);
    expect(completedChanges(perform(adult, adult.lastSeenAt, 'coffee'))).toMatchObject({ energy: 1 });
  });

  it('debug setAge back under 20 takes the coffee away again', () => {
    const s = petWithCakes('regular', 1, { age: 25, money: 10 });
    expect(actionOffered(s, 'coffee')).toBe(true);
    debugSetField(s, s.lastSeenAt, 'age', ADULT_FROM_AGE - 1);
    expect(actionOffered(s, 'coffee')).toBe(false);
    expect(actionStatus(s, s.lastSeenAt, 'coffee')).toEqual({ kind: 'unavailable', reason: 'too-young' });
  });

  it('other food is offered at any age', () => {
    const s = pet();
    for (const id of FOODS.filter((f) => f !== 'coffee')) expect(actionOffered(s, id), id).toBe(true);
  });
});

describe('5.3 Potato', () => {
  it('potato: 8 s, 1 coin, +1.5 Hunger, −1 Hygiene then −0.5 more 30 min later (a meal)', () => {
    const s = adult('regular', { hunger: 1, hygiene: 4 });
    const start = s.lastSeenAt;
    const events = perform(s, start, 'potato');
    expect(completedChanges(events)).toEqual({ hunger: 1.5, hygiene: -1, money: -1 });
    expect(events[0]).toMatchObject({ at: start + 8_000 });
    expect(s.cooldownUntil).toEqual({});
    expect(s.mealHygieneDue).toEqual([start + 8_000 + 30 * MINUTE_MS]);
  });

  it('potato: refused at Hunger 5 (head shake), and an overeat from Hunger 4.5', () => {
    const full = adult('regular', { hunger: 5 });
    expect(startAction(full, full.lastSeenAt, 'potato')).toMatchObject({ reason: 'hunger-full', headShake: true });
    const under = adult('regular', { hunger: 4 });
    expect(perform(under, under.lastSeenAt, 'potato').some((e) => e.type === 'overate')).toBe(false);
    const over = adult('regular', { hunger: 4.5 });
    expect(perform(over, over.lastSeenAt, 'potato').some((e) => e.type === 'overate')).toBe(true);
  });

  it('potato: not offered before the adult cake', () => {
    for (const s of [
      petWithCakes('regular', 0, { age: ADULT_FROM_AGE - 1, money: 10 }),
      petWithCakes('regular', 0, { age: 25, money: 10 }),
    ]) {
      expect(actionOffered(s, 'potato')).toBe(false);
      expect(actionStatus(s, s.lastSeenAt, 'potato')).toEqual({ kind: 'unavailable', reason: 'too-young' });
      expect(startAction(s, s.lastSeenAt, 'potato')).toMatchObject({
        ok: false,
        reason: 'too-young',
        headShake: false,
      });
    }
    expect(actionOffered(adult(), 'potato')).toBe(true);
  });

  it('potato: 1 coin after the old cake too', () => {
    for (const cakes of [1, 2]) {
      const s = petWithCakes('regular', cakes, { age: OLD_FROM_AGE, money: 10, hunger: 1 });
      expect(actionCost(s, 'potato'), `${cakes} cakes`).toBe(1);
      expect(completedChanges(perform(s, s.lastSeenAt, 'potato')).money, `${cakes} cakes`).toBe(-1);
    }
  });
});
