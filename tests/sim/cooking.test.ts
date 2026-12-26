import { describe, expect, it } from 'vitest';
import {
  HOUR_MS,
  MINUTE_MS,
  SECOND_MS,
  actionPriceRange,
  actionRefusal,
  actionStatus,
  advanceTo,
  birthdayPending,
  busyInfo,
  cancelAction,
  eatCooked,
  endMinigame,
  isBusy,
  plateOffers,
  setAway,
  startAction,
} from '../../src/sim';
import type { CookedStep, GameState, SimEvent } from '../../src/sim';
import {
  adult,
  at,
  begin,
  completedChanges,
  drawsBetween,
  perform,
  pet,
  petWithCakes,
  runTo,
  setStats,
} from '../helpers';

// Cooking in the simulation (spec 5.3): the kitchen is a minigame, then the dish is an ordinary meal.

const WELL = { hunger: 1, happiness: 3, hygiene: 5, energy: 3, health: 4, money: 10 } as const;
const dish = (step: CookedStep) => ({ recipe: 'spaghetti', step }) as const;

function cook(s: GameState, now = s.lastSeenAt): SimEvent[] {
  const r = startAction(s, now, 'cooking');
  if (!r.ok) throw new Error(`cooking refused: ${r.reason}`);
  return r.events;
}
/** Cook, and start eating this plate. Returns when it will be finished. */
function serve(s: GameState, step: CookedStep, now = s.lastSeenAt): number {
  cook(s, now);
  const r = eatCooked(s, now, s.minigame!.startedAt, dish(step));
  if (!r.ok) throw new Error(`Eat refused: ${r.reason}`);
  return s.action!.endsAt;
}
const eat = (s: GameState, step: CookedStep, now = s.lastSeenAt) => advanceTo(s, serve(s, step, now));
const types = (events: SimEvent[]) => events.map((e) => e.type);

describe('the plates', () => {
  // Hunger, coins and seconds, by birthday cakes played: young, adult, old.
  it.each([
    [0, 1, 1.5, 1, 10],
    [0, 2, 2.5, 1, 20],
    [0, 3, 3.5, 2, 30],
    [1, 1, 1.5, 1, 10],
    [1, 2, 3, 2, 20],
    [1, 3, 3.5, 3, 30],
    [2, 1, 1.5, 1, 10],
    [2, 2, 3, 2, 20],
    [2, 3, 3.5, 3, 30],
  ] as const)('%i cakes, step %i: +%d Hunger, %i coins, %i s', (cakes, step, hunger, coins, seconds) => {
    const s = petWithCakes('regular', cakes, { age: [5, 25, 55][cakes]!, ...WELL });
    const now = s.lastSeenAt;
    expect(plateOffers(s)[step - 1]).toEqual({ step, hunger, cost: coins, affordable: true });
    const ends = serve(s, step);
    expect(ends - now).toBe(seconds * SECOND_MS);
    expect(s.stats).toMatchObject({ hunger: 1, money: 10, hygiene: 5 });
    expect(busyInfo(s, now)).toMatchObject({ action: 'cookedMeal', endsAt: ends });
    const events = advanceTo(s, ends);
    const energy = step === 3 ? { energy: -0.5 } : {};
    expect(completedChanges(events)).toEqual({ hunger, money: -coins, hygiene: -1, ...energy });
    expect(isBusy(s)).toBe(false);
  });

  it('the price range is the cheapest and the dearest plate', () => {
    expect(actionPriceRange(pet('regular', WELL), 'cooking')).toEqual([1, 2]);
    expect(actionPriceRange(adult('regular', WELL), 'cooking')).toEqual([1, 3]);
  });

  it('a plate the pet can not pay for is not affordable', () => {
    const offers = (money: number) => plateOffers(adult('regular', { ...WELL, money })).map((o) => o.affordable);
    expect(offers(1)).toEqual([true, false, false]);
    expect(offers(2)).toEqual([true, true, false]);
    expect(offers(3)).toEqual([true, true, true]);
  });
});

describe('starting to cook', () => {
  it('opens the kitchen from birth, drawing only its seed, and leaves the wanted board game alone', () => {
    const s = pet('regular', WELL);
    s.wantedBoardGame = 'mentalMath';
    const rng = s.rng;
    const now = s.lastSeenAt;
    const events = cook(s);
    expect(drawsBetween(rng, s.rng)).toBe(1);
    const seed = s.minigame!.seed;
    expect(s.minigame).toEqual({ id: 'cooking', game: null, seed, startedAt: now });
    expect(events).toEqual([{ type: 'minigameStarted', at: now, minigame: 'cooking', game: null, seed }]);
    expect(s.wantedBoardGame).toBe('mentalMath');
  });

  it('greyed out below 1 coin, refused like a meal', () => {
    const status = (s: GameState) => actionStatus(s, s.lastSeenAt, 'cooking');
    expect(status(pet('regular', { ...WELL, money: 0 }))).toEqual({ kind: 'unaffordable', cost: 1 });
    expect(actionRefusal(pet('regular', { ...WELL, hunger: 5 }), 'cooking')).toBe('hunger-full');
    expect(actionRefusal(pet('regular', { ...WELL, happiness: 1 }), 'cooking')).toBe('too-sad-to-eat');
    expect(actionRefusal(pet('regular', { ...WELL, happiness: 1, hunger: 0.5 }), 'cooking')).toBeNull();
    const anorexic = pet('anorexic', { ...WELL, hunger: 5 });
    expect(actionRefusal(anorexic, 'cooking')).toBe(actionRefusal(anorexic, 'salad'));
    expect(actionRefusal(anorexic, 'cooking')).toBe('anorexic-hunger');
    const ill = pet('regular', WELL);
    ill.ill = 'hunger';
    setStats(ill, { hunger: 5 });
    expect(actionRefusal(ill, 'cooking')).toBe('ill-capped');
  });

  it('not refused at Hygiene 0, nor by an active pet full of energy: it is a meal, not an activity', () => {
    expect(actionRefusal(pet('regular', { ...WELL, hygiene: 0 }), 'cooking')).toBeNull();
    expect(actionRefusal(pet('active', { ...WELL, energy: 5 }), 'cooking')).toBeNull();
  });

  it('never waits in the queue, but an adult can queue behind the plate', () => {
    const s = adult('regular', { ...WELL, intelligence: 5 });
    begin(s, s.lastSeenAt, 'reading');
    expect(actionStatus(s, s.lastSeenAt, 'cooking')).toEqual({ kind: 'unavailable', reason: 'busy' });
    const t = adult('regular', WELL);
    cook(t);
    expect(actionStatus(t, t.lastSeenAt, 'reading')).toEqual({ kind: 'unavailable', reason: 'busy' });
    expect(eatCooked(t, t.lastSeenAt, t.minigame!.startedAt, dish(1)).ok).toBe(true);
    expect(startAction(t, t.lastSeenAt, 'reading').ok).toBe(true);
    expect(t.queue).toEqual(['reading']);
    advanceTo(t, t.action!.endsAt);
    expect(t.action?.id).toBe('reading');
  });
});

describe('Eat', () => {
  it('closes the kitchen and starts the meal at the same moment', () => {
    const s = pet('regular', WELL);
    const now = s.lastSeenAt;
    cook(s);
    const r = eatCooked(s, now + 20_000, now, dish(2));
    expect(r.ok && r.events).toEqual([
      { type: 'mealCooked', at: now + 20_000, dish: dish(2) },
      { type: 'actionStarted', at: now + 20_000, action: 'cookedMeal', endsAt: now + 40_000 },
    ]);
    expect(s.minigame).toBeNull();
    expect(s.action).toMatchObject({ id: 'cookedMeal', dish: dish(2), startedAt: now + 20_000 });
  });

  it('a stale or unaffordable one changes nothing', () => {
    const s = pet('regular', { ...WELL, money: 1 });
    const now = s.lastSeenAt;
    expect(eatCooked(s, now, now, dish(1))).toMatchObject({ ok: false, reason: 'not-playing' });
    cook(s);
    expect(eatCooked(s, now, now - 1, dish(1))).toMatchObject({ ok: false, reason: 'not-playing' });
    expect(eatCooked(s, now, now, dish(3))).toMatchObject({ ok: false, reason: 'not-enough-money', headShake: false });
    expect(s).toMatchObject({ action: null, minigame: { id: 'cooking' } });
    const board = pet('regular', WELL);
    startAction(board, board.lastSeenAt, 'boardGames');
    expect(eatCooked(board, board.lastSeenAt, board.lastSeenAt, dish(1))).toMatchObject({
      ok: false,
      reason: 'not-playing',
    });
  });

  it('the kitchen has no success and no failure: only Eat or a cancel ends it', () => {
    const s = pet('regular', WELL);
    cook(s);
    for (const result of ['success', 'failure'] as const) {
      expect(endMinigame(s, s.lastSeenAt, s.minigame!.startedAt, result)).toMatchObject({
        ok: false,
        reason: 'not-playing',
      });
    }
    expect(s.minigame).not.toBeNull();
    expect(endMinigame(s, s.lastSeenAt, s.minigame!.startedAt, 'cancelled').ok).toBe(true);
  });

  it('a waiting cake and a collapse come after the meal, never between Eat and it', () => {
    const s = pet('regular', { ...WELL, age: 19, energy: 0 });
    s.minutesAlive = 20 * 120 - 1;
    cook(s);
    runTo(s, 1);
    s.pendingCollapse = true;
    expect(birthdayPending(s)).toBe(true);
    const r = eatCooked(s, s.lastSeenAt, s.minigame!.startedAt, dish(1));
    expect(r.ok && types(r.events)).toEqual(['mealCooked', 'actionStarted']);
    expect(s.inBed).toBe(false);
    const events = advanceTo(s, s.action!.endsAt);
    // The price is the young pet's: the cake hasn't played.
    expect(completedChanges(events)).toMatchObject({ money: -1, hunger: 1.5 });
    expect(s.inBed).toBe(true);
  });
});

describe('it is a meal', () => {
  it('costs Hygiene twice: 1 at once, 0.5 after 30 min', () => {
    const s = pet('regular', { ...WELL, hygiene: 4 });
    eat(s, 1);
    expect(s.stats.hygiene).toBe(3);
    advanceTo(s, s.lastSeenAt + 31 * MINUTE_MS);
    expect(s.stats.hygiene).toBe(2.5);
  });

  it('counts for overeating, in pairs', () => {
    const s = pet('regular', { ...WELL, hunger: 4, fitness: 3 });
    const over = (events: SimEvent[]) => events.find((e) => e.type === 'overate');
    expect(over(eat(s, 3))).toMatchObject({ fitnessLoss: 0 });
    setStats(s, { hunger: 4 });
    s.cooldownUntil = {};
    const second = perform(s, s.lastSeenAt, 'burger');
    expect(over(second)).toMatchObject({ fitnessLoss: 0.5 });
  });

  it('overflows like a meal: the hyperphagic is happier, the anorexic sadder', () => {
    for (const type of ['hyperphagic', 'anorexic'] as const) {
      const cooked = pet(type, { ...WELL, hunger: 2.5 });
      const bought = pet(type, { ...WELL, hunger: 2.5 });
      const a = completedChanges(eat(cooked, 3));
      const b = completedChanges(perform(bought, bought.lastSeenAt, 'burger'));
      expect(a.happiness, type).toBe(b.happiness);
      expect(a.happiness, type).toBeDefined();
      expect(a.hunger, type).toBe(b.hunger);
    }
  });

  it('no roll at the end: it is not an activity', () => {
    for (const type of ['depressive', 'nerd'] as const) {
      const s = pet(type, WELL);
      const ends = serve(s, 3);
      const rng = s.rng;
      advanceTo(s, ends);
      expect(s.rng).toBe(rng);
    }
  });

  it('the coffee haste halves the eating, not the cooking', () => {
    for (const [step, seconds] of [
      [1, 5],
      [2, 10],
      [3, 15],
    ] as const) {
      const s = adult('regular', { ...WELL, money: 20 });
      perform(s, s.lastSeenAt, 'coffee');
      setStats(s, { hunger: 1 });
      const now = s.lastSeenAt;
      expect(serve(s, step) - now).toBe(seconds * SECOND_MS);
    }
  });
});

describe('a finished recipe', () => {
  it('costs 0.5 Energy and takes 2 h off the workout cooldown, once with a burger', () => {
    const start = () => {
      const s = pet('regular', { ...WELL, money: 20 });
      s.cooldownUntil.workout = s.lastSeenAt + 5 * HOUR_MS;
      return { s, ready: s.cooldownUntil.workout };
    };
    const one = start();
    eat(one.s, 3);
    expect(one.s.stats.energy).toBe(2.5);
    expect(one.s.cooldownUntil.workout).toBe(one.ready - 2 * HOUR_MS);
    setStats(one.s, { hunger: 1 });
    perform(one.s, one.s.lastSeenAt, 'burger');
    expect(one.s.cooldownUntil.workout).toBe(one.ready - 2 * HOUR_MS);

    for (const step of [1, 2] as const) {
      const { s, ready } = start();
      eat(s, step);
      expect(s.stats.energy).toBe(3);
      expect(s.cooldownUntil.workout).toBe(ready);
    }
  });

  it('is counted for a workout that waits behind it', () => {
    for (const [step, reason] of [
      [3, 'available'],
      [2, 'cooldown'],
    ] as const) {
      const s = adult('regular', { ...WELL, hunger: 2 });
      s.cooldownUntil.workout = s.lastSeenAt + 2 * HOUR_MS;
      serve(s, step);
      expect(actionStatus(s, s.lastSeenAt, 'workout').kind, `step ${step}`).toBe(reason);
    }
  });
});

describe('the cooldown and the cancels', () => {
  it('1 h, from the end of the meal, whichever plate', () => {
    for (const step of [1, 2, 3] as const) {
      const s = pet('regular', WELL);
      const ends = serve(s, step);
      expect(s.cooldownUntil).toEqual({});
      advanceTo(s, ends);
      expect(s.cooldownUntil.cooking).toBe(ends + HOUR_MS);
      expect(actionStatus(s, ends, 'cooking')).toEqual({ kind: 'cooldown', readyAt: ends + HOUR_MS });
    }
  });

  it('cancelled while cooking or eating: no cost, no cooldown, no dish', () => {
    const cooking = pet('regular', WELL);
    cook(cooking);
    const r = endMinigame(cooking, cooking.lastSeenAt, cooking.minigame!.startedAt, 'cancelled');
    expect(r.ok && r.events).toEqual([
      { type: 'minigameCancelled', at: cooking.lastSeenAt, minigame: 'cooking', game: null },
    ]);
    const eating = pet('regular', WELL);
    serve(eating, 3);
    expect(cancelAction(eating, eating.lastSeenAt).ok).toBe(true);
    for (const s of [cooking, eating]) {
      expect(s).toMatchObject({ action: null, minigame: null, cooldownUntil: {}, stats: WELL });
    }
  });

  it('leaving the page cancels neither the kitchen nor the meal', () => {
    const cooking = pet('regular', WELL);
    cook(cooking);
    const { minigame } = cooking;
    expect(setAway(cooking, cooking.lastSeenAt + 1000, true).events).toEqual([]);
    expect(setAway(cooking, cooking.lastSeenAt + 1000, false).events).toEqual([]);
    expect(cooking.minigame).toEqual(minigame);
    const eating = pet('regular', WELL);
    const ends = serve(eating, 1);
    setAway(eating, eating.lastSeenAt, true);
    expect(types(advanceTo(eating, ends))).toContain('actionCompleted');
  });

  it('a tired pet whose player left goes to bed once the kitchen is cancelled', () => {
    const s = pet('regular', { ...WELL, energy: 0.5 });
    cook(s);
    setAway(s, s.lastSeenAt, true);
    expect(s.inBed).toBe(false);
    const now = s.lastSeenAt + 1000;
    const r = endMinigame(s, now, s.minigame!.startedAt, 'cancelled');
    expect(r.ok && r.events).toContainEqual({ type: 'fellAsleep', at: now, cause: 'away' });
  });

  it('a death interrupts both: nothing happened', () => {
    for (const eats of [false, true]) {
      // Starving (H3) strikes 4 h after Hunger reached 0: in the middle of the kitchen, or of the meal.
      const s = pet('regular', { ...WELL, hunger: 0, health: 0.5 });
      const strikesAt = at(s, 240);
      if (eats) serve(s, 3, strikesAt - 10_000);
      else cook(s, strikesAt - 10_000);
      const events = advanceTo(s, strikesAt);
      expect(s.phase).toBe('dead');
      expect(types(events)).toContain(eats ? 'actionInterrupted' : 'minigameInterrupted');
      expect(s.stats.money).toBe(10);
    }
  });
});
