import { describe, expect, it } from 'vitest';
import {
  ADULT_FROM_AGE,
  HOUR_MS,
  MINUTE_MS,
  OLD_FROM_AGE,
  actionCost,
  actionOffered,
  actionPriceRange,
  actionStatus,
  advanceTo,
  cancelAction,
  isActivity,
  startAction,
} from '../../src/sim';
import type { DebugField, GameState, PetType } from '../../src/sim';
import { rollDrinks } from '../../src/sim/actions';
import { DRINKS } from '../../src/sim/constants';
import { rollNewHaircut } from '../../src/sim/lifecycle';
import { HAIR_STYLES } from '../../src/sim/types';
import {
  adult,
  begin,
  completedChanges,
  drawsBetween,
  perform,
  performWithRoll,
  petWithCakes,
  rigNextRoll,
  rollsAtCompletion,
} from '../helpers';

/** An adult that can pay, with nothing full and nothing empty. */
const guest = (type: PetType = 'regular', values: Partial<Record<DebugField, number>> = {}): GameState =>
  adult(type, { money: 20, happiness: 2, hunger: 2, energy: 3, health: 3, hygiene: 3, ...values });

/** A roll in the middle third: the cinema's +1.5 Happiness. */
const MIDDLE = 0.5;

const OUTINGS = ['restaurant', 'cinema', 'drinks', 'barber', 'spa'] as const;
/** The outings that aren't meals: the pet can go whatever its Hunger and its Happiness. */
const NOT_MEALS = ['cinema', 'drinks', 'barber', 'spa'] as const;
/** How many random numbers each one draws when it ends: the cinema its Happiness, the barber the haircut. */
const DRAWS = { restaurant: 0, cinema: 1, drinks: 5, barber: 1, spa: 0 } as const;

describe('5.9 Outings: what they share', () => {
  it.each(OUTINGS)('%s is offered from the adult cake only', (id) => {
    const waiting = petWithCakes('regular', 0, { age: ADULT_FROM_AGE, money: 20 });
    expect(actionOffered(waiting, id)).toBe(false);
    expect(startAction(waiting, waiting.lastSeenAt, id)).toMatchObject({ reason: 'too-young', headShake: false });
    expect(actionOffered(guest(), id)).toBe(true);
    expect(actionOffered(petWithCakes('regular', 2, { age: OLD_FROM_AGE }), id)).toBe(true);
  });

  it.each(OUTINGS)('%s is not an activity: no type roll', (id) => {
    expect(isActivity(id)).toBe(false);
    for (const type of ['depressive', 'nerd'] as const) {
      const s = guest(type);
      expect(rollsAtCompletion(s, s.lastSeenAt, id), type).toBe(DRAWS[id]);
    }
  });

  it.each(OUTINGS)('%s is refused at Hygiene 0 with a head shake, the artistic type included', (id) => {
    for (const type of ['regular', 'artistic'] as const) {
      const s = guest(type, { hygiene: 0 });
      expect(startAction(s, s.lastSeenAt, id), type).toMatchObject({ reason: 'too-dirty', headShake: true });
    }
  });

  it.each(NOT_MEALS)('%s is never refused for being full, sad, or by type', (id) => {
    for (const values of [{ hunger: 5 }, { happiness: 5, energy: 5, health: 5 }, { happiness: 0 }, { energy: 0.5 }]) {
      const s = guest('regular', values);
      expect(actionStatus(s, s.lastSeenAt, id), JSON.stringify(values)).toEqual({ kind: 'available' });
    }
    // The active type goes out however energetic it is.
    for (const type of ['active', 'artistic', 'anorexic'] as const) {
      const s = guest(type, { energy: 5 });
      expect(actionStatus(s, s.lastSeenAt, id), type).toEqual({ kind: 'available' });
    }
  });

  it.each(OUTINGS)('%s is greyed out with its price when the pet is a coin short', (id) => {
    const s = guest();
    const cost = actionCost(s, id);
    const poor = guest('regular', { money: cost - 1 });
    expect(actionStatus(poor, poor.lastSeenAt, id)).toEqual({ kind: 'unaffordable', cost });
    expect(startAction(poor, poor.lastSeenAt, id)).toMatchObject({ reason: 'not-enough-money', headShake: false });
    const exact = guest('regular', { money: cost });
    expect(actionStatus(exact, exact.lastSeenAt, id)).toEqual({ kind: 'available' });
  });

  it.each(OUTINGS)('%s cancelled: no effect, no price, no cooldown', (id) => {
    const s = guest();
    const before = { ...s.stats };
    const end = begin(s, s.lastSeenAt, id);
    cancelAction(s, end - MINUTE_MS);
    expect(s.stats).toEqual(before);
    expect(s.cooldownUntil).toEqual({});
  });

  it.each(OUTINGS)('%s does not restart the old pet’s Intelligence decay (4.7)', (id) => {
    const s = petWithCakes('regular', 2, { age: OLD_FROM_AGE, money: 20, hygiene: 3, hunger: 3, happiness: 3 });
    advanceTo(s, s.lastSeenAt + 30 * MINUTE_MS);
    const before = s.timers.intelligenceDecay!;
    expect(before).toBeGreaterThan(0);
    perform(s, s.lastSeenAt, id);
    expect(s.timers.intelligenceDecay).toBeGreaterThan(before);
  });
});

describe('5.9 Restaurant', () => {
  it('6 coins, +1 Happiness, Hunger filled, −0.5 Energy, a meal’s Hygiene, 3 h of cooldown from the completion', () => {
    const s = guest();
    const start = s.lastSeenAt;
    expect(completedChanges(perform(s, start, 'restaurant'))).toEqual({
      money: -6,
      happiness: 1,
      hunger: 3,
      energy: -0.5,
      hygiene: -1,
    });
    const end = start + 8 * MINUTE_MS;
    expect(s.cooldownUntil).toEqual({ restaurant: end + 3 * HOUR_MS });
    // The meal's later −0.5 Hygiene (4.4).
    expect(s.mealHygieneDue).toEqual([end + 30 * MINUTE_MS]);
  });

  it('takes 8 min at every Happiness and for a nerd, 4 under the coffee haste', () => {
    for (const s of [guest('regular', { happiness: 1.5 }), guest('regular', { happiness: 4.5 }), guest('nerd')]) {
      expect(begin(s, s.lastSeenAt, 'restaurant') - s.lastSeenAt).toBe(8 * MINUTE_MS);
    }
    const wired = guest();
    perform(wired, wired.lastSeenAt, 'coffee');
    const start = wired.lastSeenAt;
    expect(begin(wired, start, 'restaurant') - start).toBe(4 * MINUTE_MS);
  });

  it('is refused like a meal: full, or too sad unless starving', () => {
    const refusal = (type: PetType, values: Partial<Record<DebugField, number>>) => {
      const s = guest(type, values);
      const st = actionStatus(s, s.lastSeenAt, 'restaurant');
      return st.kind === 'refused' ? st.reason : st.kind;
    };
    expect(refusal('regular', { hunger: 5 })).toBe('hunger-full');
    expect(refusal('regular', { hunger: 4.5 })).toBe('available');
    expect(refusal('regular', { happiness: 1, hunger: 1 })).toBe('too-sad-to-eat');
    expect(refusal('regular', { happiness: 1, hunger: 0.5 })).toBe('available');
    expect(refusal('anorexic', { happiness: 3, hunger: 3 })).toBe('anorexic-hunger');
    expect(refusal('anorexic', { happiness: 3, hunger: 2.5 })).toBe('available');
    expect(refusal('active', { energy: 5 })).toBe('available');
  });

  it('never overeats: no event, no Fitness lost, and it doesn’t count for the next one', () => {
    const s = guest('regular', { hunger: 4.5, fitness: 3 });
    const before = s.lastSeenAt - HOUR_MS;
    s.unpairedOvereatAt = before;
    const events = perform(s, s.lastSeenAt, 'restaurant');
    expect(events.some((e) => e.type === 'overate')).toBe(false);
    expect(completedChanges(events)).toMatchObject({ hunger: 0.5 });
    expect(completedChanges(events)).not.toHaveProperty('fitness');
    expect(s.unpairedOvereatAt).toBe(before);
  });

  it('hyperphagic: the +1 and the hunger overflow’s +0.5 both go past the cap (4)', () => {
    const s = guest('hyperphagic', { happiness: 3.5 });
    expect(completedChanges(perform(s, s.lastSeenAt, 'restaurant'))).toMatchObject({ happiness: 1.5, hunger: 3 });
    expect(s.stats.happiness).toBe(5);
  });

  it('depressive: stays under its cap (3)', () => {
    const s = guest('depressive', { happiness: 2.5 });
    expect(completedChanges(perform(s, s.lastSeenAt, 'restaurant'))).toMatchObject({ happiness: 0.5 });
    const full = guest('depressive', { happiness: 3 });
    expect(completedChanges(perform(full, full.lastSeenAt, 'restaurant'))).not.toHaveProperty('happiness');
  });

  it('anorexic: the +1 raises its Hunger cap first, then the overflow takes 0.5 Happiness', () => {
    const s = guest('anorexic', { happiness: 3, hunger: 2 });
    perform(s, s.lastSeenAt, 'restaurant');
    // Filled to 4, then cut to the new Happiness.
    expect(s.stats).toMatchObject({ happiness: 3.5, hunger: 3.5 });
    // At the lowest cap (2): enough Hunger for the passive Health regen (4.1).
    const low = guest('anorexic', { happiness: 2, hunger: 1 });
    perform(low, low.lastSeenAt, 'restaurant');
    expect(low.stats).toMatchObject({ happiness: 2.5, hunger: 2.5 });
  });

  it('is not a burger: the workout cooldown keeps its length (5.3)', () => {
    const s = guest();
    perform(s, s.lastSeenAt, 'restaurant');
    expect(s.workoutCutStored).toBe(false);
  });
});

describe('5.9 Cinema', () => {
  it('5 coins, +1.5 Happiness, +1 Hunger, −0.5 Energy, −1 Hygiene, 6 h of cooldown from the completion', () => {
    const s = guest();
    const start = s.lastSeenAt;
    expect(completedChanges(performWithRoll(s, start, 'cinema', MIDDLE))).toEqual({
      money: -5,
      happiness: 1.5,
      hunger: 1,
      energy: -0.5,
      hygiene: -1,
    });
    expect(s.cooldownUntil).toEqual({ cinema: start + 10 * MINUTE_MS + 6 * HOUR_MS });
  });

  it('one roll gives +1, +1.5 or +2 Happiness, a third each', () => {
    for (const [roll, happiness] of [
      [0, 1],
      [0.332, 1],
      [0.334, 1.5],
      [0.665, 1.5],
      [0.667, 2],
      [0.999, 2],
    ] as const) {
      const s = guest();
      const events = performWithRoll(s, s.lastSeenAt, 'cinema', roll);
      expect(completedChanges(events), `roll ${roll}`).toMatchObject({ happiness });
    }
  });

  it('takes 10 min at every Happiness and for every type, 5 under the coffee haste', () => {
    for (const happiness of [1, 3, 4.5]) {
      const s = guest('regular', { happiness });
      expect(begin(s, s.lastSeenAt, 'cinema') - s.lastSeenAt, `Happiness ${happiness}`).toBe(10 * MINUTE_MS);
    }
    const nerd = guest('nerd');
    expect(begin(nerd, nerd.lastSeenAt, 'cinema') - nerd.lastSeenAt).toBe(10 * MINUTE_MS);
    const s = guest();
    perform(s, s.lastSeenAt, 'coffee');
    const start = s.lastSeenAt;
    expect(begin(s, start, 'cinema') - start).toBe(5 * MINUTE_MS);
  });

  it('the popcorn is not a meal: no later Hygiene loss, no overeating, no overflow effect', () => {
    const s = guest('hyperphagic', { hunger: 4.5, happiness: 4 });
    const events = perform(s, s.lastSeenAt, 'cinema');
    // Hunger stops at 5; the overflow's +0.5 Happiness (past the cap) doesn't come.
    expect(completedChanges(events)).toEqual({ money: -5, hunger: 0.5, energy: -0.5, hygiene: -1 });
    expect(s.mealHygieneDue).toEqual([]);
    const full = guest('regular', { hunger: 5, fitness: 3 });
    const twice = performWithRoll(full, full.lastSeenAt, 'cinema', MIDDLE);
    expect(completedChanges(twice)).toEqual({ money: -5, happiness: 1.5, energy: -0.5, hygiene: -1 });
    expect(twice.some((e) => e.type === 'overate')).toBe(false);
    expect(full.unpairedOvereatAt).toBeNull();
  });

  it('anorexic: the Happiness comes first, so it makes room for the Hunger under the hard cap', () => {
    const s = guest('anorexic', { happiness: 2, hunger: 2 });
    performWithRoll(s, s.lastSeenAt, 'cinema', MIDDLE);
    expect(s.stats).toMatchObject({ happiness: 3.5, hunger: 3 });
    const capped = guest('anorexic', { happiness: 0, hunger: 2 });
    expect(completedChanges(performWithRoll(capped, capped.lastSeenAt, 'cinema', MIDDLE))).toEqual({
      money: -5,
      happiness: 1.5,
      energy: -0.5,
      hygiene: -1,
    });
  });

  it('stays under the depressive cap (3) and the hyperphagic one (4)', () => {
    const depressive = guest('depressive', { happiness: 3 });
    expect(completedChanges(perform(depressive, depressive.lastSeenAt, 'cinema'))).not.toHaveProperty('happiness');
    const hyperphagic = guest('hyperphagic', { happiness: 3.5 });
    perform(hyperphagic, hyperphagic.lastSeenAt, 'cinema');
    expect(hyperphagic.stats.happiness).toBe(4);
  });

  it('a Hygiene below 1 stops at 0: no overflow', () => {
    const s = guest('regular', { hygiene: 0.5 });
    const events = perform(s, s.lastSeenAt, 'cinema');
    expect(completedChanges(events)).toMatchObject({ hygiene: -0.5, energy: -0.5 });
    expect(completedChanges(events)).not.toHaveProperty('health');
  });

  it('cancelled: no random number drawn', () => {
    const s = guest();
    const { rng } = s;
    const end = begin(s, s.lastSeenAt, 'cinema');
    cancelAction(s, end - 1);
    expect(s.rng).toBe(rng);
  });

  it('at Energy 0.5 the film ends, then the pet collapses and the queue is cleared', () => {
    const s = guest('regular', { energy: 0.5 });
    rigNextRoll(s, MIDDLE);
    const end = begin(s, s.lastSeenAt, 'cinema');
    expect(startAction(s, s.lastSeenAt, 'walk').ok).toBe(true);
    expect(s.queue).toEqual(['walk']);
    const events = advanceTo(s, end);
    expect(completedChanges(events)).toMatchObject({ happiness: 1.5, energy: -0.5 });
    expect(events.map((e) => e.type)).toContain('collapsed');
    expect(s).toMatchObject({ inBed: true, queue: [], action: null });
    expect(s.stats.health).toBe(2);
  });
});

describe('5.9 Drinks with friends', () => {
  /** The evening a pet gets if its outing ends now, without touching its RNG. */
  const nextEvening = (s: GameState) => rollDrinks({ rng: s.rng });
  /** Rigs the RNG so that the next evening passes `wanted`. */
  const rigEvening = (s: GameState, wanted: (e: ReturnType<typeof rollDrinks>) => boolean): void => {
    for (let rng = 0; rng < 100_000; rng++) {
      if (!wanted(rollDrinks({ rng }))) continue;
      s.rng = rng;
      return;
    }
    throw new Error('no such evening');
  };

  it('one roll picks the evening: quiet 40%, good 35%, wild 25%', () => {
    const moodAt = (roll: number) => {
      const s = guest();
      rigNextRoll(s, roll);
      return rollDrinks(s).mood;
    };
    expect([0, 0.399, 0.4, 0.749, 0.75, 0.999].map(moodAt)).toEqual(['quiet', 'quiet', 'good', 'good', 'wild', 'wild']);
    expect(DRINKS.evenings.map((e) => e.chance)).toEqual([40, 35, 25]);
  });

  it.each([
    ['quiet', { coins: [5, 6], happiness: [1.5, 2], energy: [0, 0.5, 1], hunger: [-1, -0.5, 0] }],
    ['good', { coins: [7, 8], happiness: [2, 2.5], energy: [-1, -0.5, 0], hunger: [0, 0.5, 1] }],
    ['wild', { coins: [9, 10], happiness: [2.5, 3], energy: [-2, -1.5, -1], hunger: [1, 1.5, 2] }],
  ] as const)('a %s evening: each of its values comes up, and no other, about as often', (mood, values) => {
    const evenings = Array.from({ length: 20_000 }, (_, i) => rollDrinks({ rng: i * 7919 })).filter(
      (e) => e.mood === mood,
    );
    for (const key of ['coins', 'happiness', 'energy', 'hunger'] as const) {
      const seen = evenings.map((e) => e[key]);
      expect(
        [...new Set(seen)].sort((a, b) => a - b),
        key,
      ).toEqual([...values[key]]);
      for (const v of values[key]) {
        const share = seen.filter((x) => x === v).length / seen.length;
        expect(Math.abs(share - 1 / values[key].length), `${key} ${v}`).toBeLessThan(0.03);
      }
    }
  });

  it('the same number of draws for every evening', () => {
    for (let rng = 0; rng < 200; rng++) {
      const h = { rng };
      rollDrinks(h);
      expect(drawsBetween(rng, h.rng)).toBe(5);
    }
  });

  it('gives what the evening rolled, −0.5 Health and −1.5 Hygiene, 15 h of cooldown from the completion', () => {
    for (const mood of ['quiet', 'good', 'wild'] as const) {
      const s = guest();
      const start = s.lastSeenAt;
      const end = begin(s, start, 'drinks');
      expect(end - start).toBe(16 * MINUTE_MS);
      advanceTo(s, end - 1);
      rigEvening(s, (e) => e.mood === mood && e.energy !== 0 && e.hunger !== 0);
      const { coins, happiness, energy, hunger } = nextEvening(s);
      const before = { ...s.stats };
      expect(completedChanges(advanceTo(s, end)), mood).toEqual({
        money: -coins,
        happiness,
        energy,
        hunger,
        health: -0.5,
        hygiene: -1.5,
      });
      expect(s.stats.money).toBe(before.money - coins);
      expect(s.cooldownUntil).toEqual({ drinks: end + 15 * HOUR_MS });
    }
  });

  it('its completion says how the evening went; no other action’s does', () => {
    for (const mood of ['quiet', 'good', 'wild'] as const) {
      const s = guest();
      const end = begin(s, s.lastSeenAt, 'drinks');
      advanceTo(s, end - 1);
      rigEvening(s, (e) => e.mood === mood);
      expect(advanceTo(s, end)).toContainEqual(
        expect.objectContaining({ type: 'actionCompleted', action: 'drinks', evening: mood }),
      );
    }
    const s = guest();
    const done = perform(s, s.lastSeenAt, 'cinema').find((e) => e.type === 'actionCompleted');
    expect(done).not.toHaveProperty('evening');
  });

  it('needs 10 coins to go, and is priced 5 to 10', () => {
    const s = guest();
    expect(actionCost(s, 'drinks')).toBe(10);
    expect(actionPriceRange(s, 'drinks')).toEqual([5, 10]);
    const prices = DRINKS.evenings.flatMap((e) => e.cost);
    expect([Math.min(...prices), Math.max(...prices)]).toEqual([5, 10]);
    expect(actionPriceRange(s, 'cinema')).toEqual([5, 5]);
    expect(actionPriceRange(s, 'walk')).toEqual([0, 0]);
  });

  it('in the queue: greyed out with 9 coins, unless a job comes first', () => {
    const behind = (id: 'walk' | 'deskJob') => {
      const s = guest('regular', { money: 9 });
      begin(s, s.lastSeenAt, id);
      return actionStatus(s, s.lastSeenAt, 'drinks');
    };
    expect(behind('walk')).toEqual({ kind: 'unaffordable', cost: 10 });
    expect(behind('deskJob')).toEqual({ kind: 'available' });
  });

  it('takes 16 min at every Happiness and for a nerd, 8 under the coffee haste', () => {
    for (const s of [guest('regular', { happiness: 1 }), guest('regular', { happiness: 4.5 }), guest('nerd')]) {
      expect(begin(s, s.lastSeenAt, 'drinks') - s.lastSeenAt).toBe(16 * MINUTE_MS);
    }
    const wired = guest();
    perform(wired, wired.lastSeenAt, 'coffee');
    const start = wired.lastSeenAt;
    expect(begin(wired, start, 'drinks') - start).toBe(8 * MINUTE_MS);
  });

  /** Runs an outing whose evening passes `wanted`. Returns the events of its end, and the evening. */
  const goOut = (s: GameState, wanted: (e: ReturnType<typeof rollDrinks>) => boolean) => {
    const end = begin(s, s.lastSeenAt, 'drinks');
    advanceTo(s, end - 1);
    rigEvening(s, wanted);
    const evening = nextEvening(s);
    return { events: advanceTo(s, end), evening };
  };

  it('is not a meal, and a coffee there is not a coffee', () => {
    const s = guest('hyperphagic', { hunger: 5, happiness: 2, fitness: 3 });
    const { events, evening } = goOut(s, (e) => e.hunger === 2);
    // Hunger stays at 5: no overeating, and no +0.5 Happiness for going over.
    expect(events.some((e) => e.type === 'overate')).toBe(false);
    expect(s.unpairedOvereatAt).toBeNull();
    expect(completedChanges(events)).toMatchObject({ happiness: evening.happiness });
    expect(s.mealHygieneDue).toEqual([]);
    expect(s.coffeeLog).toEqual([]);
    expect(s.coffeeRushUntil).toBeNull();
  });

  it('the Happiness comes first: it raises the anorexic Hunger cap and a sad pet’s Energy cap', () => {
    const anorexic = guest('anorexic', { happiness: 2, hunger: 2 });
    goOut(anorexic, (e) => e.hunger === 2 && e.happiness === 3);
    expect(anorexic.stats).toMatchObject({ happiness: 5, hunger: 4 });
    const capped = guest('anorexic', { happiness: 0, hunger: 2 });
    goOut(capped, (e) => e.hunger === 2 && e.happiness === 2.5);
    expect(capped.stats).toMatchObject({ happiness: 2.5, hunger: 2.5 });
    const sad = guest('regular', { happiness: 0, energy: 2.5 });
    goOut(sad, (e) => e.energy === 1 && e.happiness === 2);
    expect(sad.stats.energy).toBe(3.5);
  });

  it('then the Hunger, before the Energy: what is missing overflows into it', () => {
    const s = guest('regular', { hunger: 0.5, energy: 5, happiness: 3 });
    goOut(s, (e) => e.hunger === -1 && e.energy === 1);
    // Hunger −1 takes 0.5 from the Energy (4.5), then the +1 stops at 5.
    expect(s.stats).toMatchObject({ hunger: 0, energy: 5 });
  });

  it('goes past the hyperphagic cap, and past the depressive one by 1 point only', () => {
    const best = (e: ReturnType<typeof rollDrinks>) => e.happiness === 3;
    const hyperphagic = guest('hyperphagic', { happiness: 3.5 });
    goOut(hyperphagic, best);
    expect(hyperphagic.stats.happiness).toBe(5);
    const depressive = guest('depressive', { happiness: 2 });
    goOut(depressive, best);
    expect(depressive.stats.happiness).toBe(4);
    const full = guest('depressive', { happiness: 4 });
    expect(completedChanges(goOut(full, best).events)).not.toHaveProperty('happiness');
  });

  it('at Health 0.5 the pet can go, and dies of it', () => {
    const s = guest('regular', { health: 0.5, energy: 4, hunger: 4 });
    expect(actionStatus(s, s.lastSeenAt, 'drinks')).toEqual({ kind: 'available' });
    const { events } = goOut(s, (e) => e.mood === 'quiet');
    expect(completedChanges(events)).toMatchObject({ health: -0.5 });
    expect(s.phase).toBe('dead');
  });

  it('a wild evening can end in a collapse, which clears the queue', () => {
    const s = guest('regular', { energy: 1 });
    const end = begin(s, s.lastSeenAt, 'drinks');
    expect(startAction(s, s.lastSeenAt, 'walk').ok).toBe(true);
    advanceTo(s, end - 1);
    rigEvening(s, (e) => e.mood === 'wild');
    expect(advanceTo(s, end).map((e) => e.type)).toContain('collapsed');
    expect(s).toMatchObject({ inBed: true, queue: [], action: null });
  });

  it('cancelled: no random number drawn', () => {
    const s = guest();
    const { rng } = s;
    const end = begin(s, s.lastSeenAt, 'drinks');
    cancelAction(s, end - 1);
    expect(s.rng).toBe(rng);
  });

  it('live and offline give the same evening', () => {
    const live = guest();
    const offline = structuredClone(live);
    const end = begin(live, live.lastSeenAt, 'drinks');
    begin(offline, offline.lastSeenAt, 'drinks');
    for (let t = live.lastSeenAt; t < end + HOUR_MS; t += 7_000) advanceTo(live, t);
    advanceTo(live, end + HOUR_MS);
    advanceTo(offline, end + HOUR_MS);
    expect(offline).toEqual(live);
  });
});

describe('5.9 Barber', () => {
  it('12 coins, +1 Happiness and another haircut, 24 h of cooldown from the completion', () => {
    const s = guest();
    const start = s.lastSeenAt;
    const { hair, mustache } = s;
    expect(completedChanges(perform(s, start, 'barber'))).toEqual({ money: -12, happiness: 1 });
    expect(s.hair).not.toBe(hair);
    expect(HAIR_STYLES).toContain(s.hair);
    expect(s.mustache).toBe(mustache);
    expect(s.cooldownUntil).toEqual({ barber: start + 10 * MINUTE_MS + 24 * HOUR_MS });
  });

  it('keeps the mustache', () => {
    for (const mustache of [true, false]) {
      const s = guest();
      s.mustache = mustache;
      perform(s, s.lastSeenAt, 'barber');
      expect(s.mustache).toBe(mustache);
    }
  });

  it('the haircut changes when the action ends, not before', () => {
    const s = guest();
    const { hair } = s;
    const end = begin(s, s.lastSeenAt, 'barber');
    advanceTo(s, end - 1);
    expect(s.hair).toBe(hair);
    advanceTo(s, end);
    expect(s.hair).not.toBe(hair);
  });

  it.each(HAIR_STYLES)('from %s: one draw among the 12 others, never the same', (current) => {
    const others = HAIR_STYLES.filter((h) => h !== current);
    const s = guest();
    // One roll in the middle of each twelfth gives each of the others once.
    const drawn = others.map((_, i) => {
      rigNextRoll(s, (i + 0.5) / others.length);
      const before = s.rng;
      const hair = rollNewHaircut(s, current);
      expect(drawsBetween(before, s.rng)).toBe(1);
      return hair;
    });
    expect(drawn).toEqual(others);
    for (const roll of [0, 0.999]) {
      rigNextRoll(s, roll);
      expect(others).toContain(rollNewHaircut(s, current));
    }
  });

  it('takes 10 min, 5 under the coffee haste', () => {
    const s = guest();
    expect(begin(s, s.lastSeenAt, 'barber') - s.lastSeenAt).toBe(10 * MINUTE_MS);
    const wired = guest();
    perform(wired, wired.lastSeenAt, 'coffee');
    const start = wired.lastSeenAt;
    expect(begin(wired, start, 'barber') - start).toBe(5 * MINUTE_MS);
  });

  it('goes past the depressive cap (3), not the hyperphagic one (4)', () => {
    const depressive = guest('depressive', { happiness: 3 });
    expect(completedChanges(perform(depressive, depressive.lastSeenAt, 'barber'))).toMatchObject({ happiness: 1 });
    expect(depressive.stats.happiness).toBe(4);
    const hyperphagic = guest('hyperphagic', { happiness: 4 });
    expect(completedChanges(perform(hyperphagic, hyperphagic.lastSeenAt, 'barber'))).toEqual({ money: -12 });
  });

  it('cancelled: the same haircut, and no random number drawn', () => {
    const s = guest();
    const { hair, rng } = s;
    const end = begin(s, s.lastSeenAt, 'barber');
    cancelAction(s, end - 1);
    expect(s.hair).toBe(hair);
    expect(s.rng).toBe(rng);
  });

  it('live and offline give the same haircut', () => {
    const live = guest();
    const offline = structuredClone(live);
    const end = begin(live, live.lastSeenAt, 'barber');
    begin(offline, offline.lastSeenAt, 'barber');
    for (let t = live.lastSeenAt; t < end + HOUR_MS; t += 7_000) advanceTo(live, t);
    advanceTo(live, end + HOUR_MS);
    advanceTo(offline, end + HOUR_MS);
    expect(offline).toEqual(live);
  });
});

describe('5.9 Spa', () => {
  it('10 coins, +1.5 Happiness, +2.5 Energy and +1 Health, 12 h of cooldown from the completion', () => {
    const s = guest('regular', { happiness: 2, energy: 2, health: 3 });
    const start = s.lastSeenAt;
    expect(completedChanges(perform(s, start, 'spa'))).toEqual({ money: -10, happiness: 1.5, energy: 2.5, health: 1 });
    expect(s.cooldownUntil).toEqual({ spa: start + 20 * MINUTE_MS + 12 * HOUR_MS });
  });

  it('the Happiness comes before the Energy: it raises the sad pet’s Energy cap first', () => {
    const s = guest('regular', { happiness: 0, energy: 2 });
    perform(s, s.lastSeenAt, 'spa');
    expect(s.stats).toMatchObject({ happiness: 1.5, energy: 4.5 });
  });

  it('takes 20 min, 10 under the coffee haste', () => {
    const s = guest();
    expect(begin(s, s.lastSeenAt, 'spa') - s.lastSeenAt).toBe(20 * MINUTE_MS);
    const wired = guest();
    perform(wired, wired.lastSeenAt, 'coffee');
    const start = wired.lastSeenAt;
    expect(begin(wired, start, 'spa') - start).toBe(10 * MINUTE_MS);
  });

  it('goes past neither Happiness cap, but still gives its Energy and its Health', () => {
    const depressive = guest('depressive', { happiness: 3, energy: 2, health: 3 });
    expect(completedChanges(perform(depressive, depressive.lastSeenAt, 'spa'))).toEqual({
      money: -10,
      energy: 2.5,
      health: 1,
    });
    const hyperphagic = guest('hyperphagic', { happiness: 3.5 });
    perform(hyperphagic, hyperphagic.lastSeenAt, 'spa');
    expect(hyperphagic.stats.happiness).toBe(4);
  });
});
