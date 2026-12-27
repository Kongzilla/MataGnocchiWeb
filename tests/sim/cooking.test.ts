import { describe, expect, it } from 'vitest';
import {
  HOUR_MS,
  MINUTE_MS,
  RECIPES,
  SECOND_MS,
  actionPriceRange,
  actionRefusal,
  actionStatus,
  advanceTo,
  birthdayPending,
  busyInfo,
  cancelAction,
  cravedRecipe,
  createGame,
  debugWantRecipe,
  deserialize,
  eatCooked,
  endMinigame,
  happinessCap,
  isBusy,
  plateOffers,
  sendGhostToHeaven,
  serialize,
  setAway,
  startAction,
} from '../../src/sim';
import type { CookedStep, GameState, Recipe, SimEvent } from '../../src/sim';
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
const dish = (step: CookedStep, recipe: Recipe = 'spaghetti') => ({ recipe, step }) as const;

function cook(s: GameState, now = s.lastSeenAt): SimEvent[] {
  const r = startAction(s, now, 'cooking');
  if (!r.ok) throw new Error(`cooking refused: ${r.reason}`);
  return r.events;
}
/** Cook, and start eating this plate. Returns when it will be finished. */
function serve(s: GameState, step: CookedStep, now = s.lastSeenAt, recipe?: Recipe): number {
  cook(s, now);
  const r = eatCooked(s, now, s.minigame!.startedAt, dish(step, recipe));
  if (!r.ok) throw new Error(`Eat refused: ${r.reason}`);
  return s.action!.endsAt;
}
const eat = (s: GameState, step: CookedStep, now = s.lastSeenAt, recipe?: Recipe) =>
  advanceTo(s, serve(s, step, now, recipe));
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
  it('opens the kitchen from birth, drawing a first craving and its seed, and leaves the wanted board game alone', () => {
    const s = pet('regular', WELL);
    s.wantedBoardGame = 'mentalMath';
    const rng = s.rng;
    const now = s.lastSeenAt;
    const events = cook(s);
    expect(drawsBetween(rng, s.rng)).toBe(2);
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

describe('the craving', () => {
  const other = (recipe: Recipe | null) => RECIPES.find((r) => r !== recipe)!;
  /** A pet that already craves this dish. */
  const craving = (recipe: Recipe, stats: object = {}) => {
    const s = pet('regular', { ...WELL, ...stats });
    s.craving = { recipe, metAt: null };
    return s;
  };

  it('is drawn at the first visit, each dish as often, and kept until it is met', () => {
    const seen = { spaghetti: 0, burger: 0, friedRice: 0 };
    for (let seed = 1; seed <= 300; seed++) {
      const s = pet('regular', WELL);
      s.rng = seed * 7919;
      expect(cravedRecipe(s)).toBeNull();
      cook(s);
      seen[cravedRecipe(s)!]++;
    }
    for (const recipe of RECIPES) expect(seen[recipe], recipe).toBeGreaterThan(75);

    // Leaving, cancelling the meal, another recipe, a reload: it still wants the same.
    const s = pet('regular', { ...WELL, money: 50 });
    cook(s);
    const wanted = cravedRecipe(s)!;
    endMinigame(s, s.lastSeenAt, s.minigame!.startedAt, 'cancelled');
    serve(s, 3, s.lastSeenAt, wanted);
    cancelAction(s, s.lastSeenAt);
    setStats(s, { hunger: 1 });
    const change = completedChanges(eat(s, 3, s.lastSeenAt, other(wanted)));
    expect(change).not.toHaveProperty('happiness');
    const loaded = deserialize(serialize(s))!;
    for (const q of [s, loaded]) expect(q.craving).toEqual({ recipe: wanted, metAt: null });
  });

  it('a kitchen opened while a craving stands draws only its seed', () => {
    const s = craving('burger');
    const { rng } = s;
    cook(s);
    expect(drawsBetween(rng, s.rng)).toBe(1);
    expect(cravedRecipe(s)).toBe('burger');
  });

  it.each(RECIPES)('finished, the dish it wants gives +0.5 Happiness at the end of the meal (%s)', (recipe) => {
    const s = craving(recipe);
    const ends = serve(s, 3, s.lastSeenAt, recipe);
    advanceTo(s, ends - 1);
    expect(s.stats.happiness).toBe(3);
    expect(cravedRecipe(s)).toBe(recipe);
    expect(completedChanges(advanceTo(s, ends))).toMatchObject({ happiness: 0.5, energy: -0.5 });
    expect(s.craving).toEqual({ recipe, metAt: ends });
    expect(cravedRecipe(s)).toBeNull();
  });

  it('eaten before its last step, it gives nothing and is still wanted', () => {
    for (const step of [1, 2] as const) {
      const s = craving('burger');
      expect(completedChanges(eat(s, step, s.lastSeenAt, 'burger'))).not.toHaveProperty('happiness');
      expect(s.craving).toEqual({ recipe: 'burger', metAt: null });
    }
  });

  it('is met even when nothing can be gained: Happiness 5, or a depressive pet at its limit', () => {
    const full = craving('burger', { happiness: 5 });
    const capped = pet('depressive', { ...WELL, happiness: 2 });
    setStats(capped, { happiness: happinessCap('depressive', 'normal') });
    capped.craving = { recipe: 'burger', metAt: null };
    for (const s of [full, capped]) {
      expect(completedChanges(eat(s, 3, s.lastSeenAt, 'burger'))).not.toHaveProperty('happiness');
      expect(s.craving).toEqual({ recipe: 'burger', metAt: s.lastSeenAt });
    }
  });

  it('a meal that ends with the page closed meets it once, like live', () => {
    const live = craving('friedRice');
    const ends = serve(live, 3, live.lastSeenAt, 'friedRice');
    const offline = structuredClone(live);
    for (let t = ends - 5000; t <= ends + 3 * HOUR_MS; t += 5000) advanceTo(live, t);
    const events = advanceTo(offline, ends + 3 * HOUR_MS);
    advanceTo(live, ends + 3 * HOUR_MS);
    expect(offline).toEqual(live);
    expect(offline.craving).toEqual({ recipe: 'friedRice', metAt: ends });
    expect(completedChanges(events).happiness).toBe(0.5);
  });

  it('the next one comes 6 h after that meal, and is one of the other two dishes', () => {
    const met = (seed: number) => {
      const s = pet('regular', WELL);
      s.rng = seed * 7919;
      s.craving = { recipe: 'burger', metAt: s.lastSeenAt - 6 * HOUR_MS };
      return s;
    };
    const early = met(1);
    early.craving!.metAt! += 1;
    const { rng } = early;
    cook(early);
    expect(cravedRecipe(early)).toBeNull();
    expect(drawsBetween(rng, early.rng)).toBe(1);

    const seen = { spaghetti: 0, burger: 0, friedRice: 0 };
    for (let seed = 1; seed <= 300; seed++) {
      const s = met(seed);
      cook(s);
      seen[cravedRecipe(s)!]++;
    }
    expect(seen.burger).toBe(0);
    for (const recipe of ['spaghetti', 'friedRice'] as const) {
      expect(seen[recipe], recipe).toBeGreaterThan(120);
      expect(seen[recipe], recipe).toBeLessThan(180);
    }
  });

  it('moves back with the clock, like the other times', () => {
    const s = craving('burger');
    s.craving!.metAt = s.lastSeenAt;
    const before = s.lastSeenAt;
    advanceTo(s, before - HOUR_MS);
    expect(s.craving).toEqual({ recipe: 'burger', metAt: before - HOUR_MS });
  });

  it("is the pet's own: the next one has none until its first visit", () => {
    expect(createGame(1, 0).craving).toBeNull();
    const s = craving('burger');
    setStats(s, { health: 0 });
    advanceTo(s, s.lastSeenAt + MINUTE_MS);
    sendGhostToHeaven(s, s.lastSeenAt);
    expect(s).toMatchObject({ phase: 'egg', craving: null });
  });

  it('the debug tool chooses it, or lets the next visit draw one', () => {
    const s = craving('burger');
    debugWantRecipe(s, s.lastSeenAt, 'friedRice');
    expect(cravedRecipe(s)).toBe('friedRice');
    debugWantRecipe(s, s.lastSeenAt, null);
    expect(s.craving).toBeNull();
  });
});
