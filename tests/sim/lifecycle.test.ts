import { describe, expect, it } from 'vitest';
import {
  ADULT_FROM_AGE,
  AGE_STEP_YEARS,
  EGG_DURATION_MS,
  HAIR_STYLES,
  MINUTE_MS,
  MINUTES_PER_YEAR,
  MUSTACHE_CHANCE,
  OLD_FROM_AGE,
  PET_TYPES,
  ackHatchAnimation,
  actionCost,
  advanceTo,
  ageStepsReached,
  ageYears,
  birthdayPending,
  celebrateBirthday,
  createGame,
  debugNewEgg,
  debugSetField,
  debugSetLook,
  nextPetType,
  nextPetTypeWeights,
  finishDeparture,
  goToBed,
  hatchNow,
  lifespanBonuses,
  lifespanYears,
  lookStage,
  sendGhostToHeaven,
  setAway,
  startingStats,
} from '../../src/sim';
import type { GameState, HairStyle, PetType, SimEvent } from '../../src/sim';
import { startNextGeneration } from '../../src/sim/lifecycle';
import { freshTimers } from '../../src/sim/timers';
import {
  T0,
  at,
  drawsBetween,
  newborn,
  perform,
  pet,
  rigNextRolls,
  runTo,
  setStats,
  surviveTo,
  wallMinute,
} from '../helpers';

describe('newborn left alone', () => {
  it('dies at 13 h: Hunger 0 at 3 h, H3 at 7 h and 11 h, then the collapse at 13 h', () => {
    const s = newborn();
    runTo(s, 179);
    expect(s.stats).toMatchObject({ hunger: 0.5, hygiene: 1.5, happiness: 2, energy: 4.5, health: 2 });

    runTo(s, 180);
    // H3 starts; the energy decay (90 → 75 min) and the happiness decay (5 h → 3 h) speed up.
    expect(s.stats).toMatchObject({ hunger: 0, hygiene: 1, energy: 4, health: 2 });
    expect(s.timers.starving).toBe(0);

    runTo(s, 420); // H3 fires 4 h after Hunger reached 0
    expect(s.stats).toMatchObject({ hygiene: 0, happiness: 1.5, energy: 2.5, health: 1.5 });

    runTo(s, 621); // the happiness decay, every 3 h, reaches 0.5
    expect(s.stats).toMatchObject({ happiness: 0.5, energy: 1.5, health: 1.5 });
    expect(s.inBed).toBe(false); // no random sleep with this seed

    runTo(s, 660); // the second H3
    expect(s.stats).toMatchObject({ energy: 1, health: 1 });

    runTo(s, 779);
    expect(s.phase).toBe('alive');
    expect(s.stats.energy).toBe(0.5);

    const end = runTo(s, 780); // the energy decay, every 75 min, takes Energy to 0: H5's −1
    expect(s.phase).toBe('dead');
    expect(s.stats).toMatchObject({ energy: 0, health: 0 });
    expect(s.endedAt).toBe(at(s, 780));
    expect(end.map((e) => e.type)).toEqual(['collapsed', 'fellAsleep', 'diedOfHealth']);
    expect(end).toContainEqual({ type: 'diedOfHealth', at: at(s, 780) });
  });
});

describe('8.1 Egg phase', () => {
  it('hatches 30 s after the egg appears; nothing is simulated before birth', () => {
    const s = createGame(1, T0);
    expect(s.phase).toBe('egg');
    advanceTo(s, T0 + EGG_DURATION_MS - 1);
    expect(s.phase).toBe('egg');
    expect(s.stats).toEqual(startingStats('regular'));
    const events = advanceTo(s, T0 + EGG_DURATION_MS);
    expect(s.phase).toBe('alive');
    expect(s.bornAt).toBe(T0 + EGG_DURATION_MS);
    expect(events).toEqual([{ type: 'hatched', at: T0 + EGG_DURATION_MS }]);
  });

  it('hatching early: the pet is born at that moment, and everything counts from there', () => {
    const s = createGame(1, T0);
    const now = T0 + 10_000;
    const r = hatchNow(s, now);
    expect(r).toEqual({ ok: true, events: [{ type: 'hatched', at: now }] });
    expect(s).toMatchObject({ phase: 'alive', bornAt: now, lastTickAt: now, hatchAnimationPending: true });
    // The first hunger decay is a full 45 min after this birth, not after egg start + 30 s.
    advanceTo(s, now + 45 * MINUTE_MS - 1);
    expect(s.stats.hunger).toBe(2);
    advanceTo(s, now + 45 * MINUTE_MS);
    expect(s.stats.hunger).toBe(1.5);
    expect(s.minutesAlive).toBe(45);
  });

  it('hatching early is refused once the egg has hatched (no head shake), and leaves nothing behind', () => {
    const s = createGame(1, T0);
    expect(hatchNow(s, T0 + EGG_DURATION_MS)).toMatchObject({ ok: false, reason: 'not-egg', headShake: false });
    expect(s.bornAt).toBe(T0 + EGG_DURATION_MS); // the catch-up hatched it on time
    const dead = newborn();
    setStats(dead, { health: 0 });
    advanceTo(dead, at(dead, 1));
    expect(hatchNow(dead, at(dead, 1))).toMatchObject({ ok: false, reason: 'not-egg' });
  });

  it('hatching early gives the same result live and offline', () => {
    const play = (live: boolean): GameState => {
      const s = createGame(5, T0);
      if (live) for (let t = T0 + 999; t < T0 + 12_345; t += 999) advanceTo(s, t);
      hatchNow(s, T0 + 12_345);
      if (live) for (let t = s.lastSeenAt + 7_777; t < T0 + 3 * 60 * MINUTE_MS; t += 7_777) advanceTo(s, t);
      advanceTo(s, T0 + 3 * 60 * MINUTE_MS);
      return s;
    };
    expect(play(true)).toEqual(play(false));
  });

  it('when away at hatching time, aging and stats still count from the real birth time', () => {
    const s = createGame(1, T0);
    advanceTo(s, T0 + 2 * 60 * MINUTE_MS); // back 2 h later
    expect(s.bornAt).toBe(T0 + EGG_DURATION_MS);
    expect(s.minutesAlive).toBe(119);
    expect(s.stats.hunger).toBe(1); // decayed at minutes 45 and 90
  });

  it('hatching animation: pending when back within 10 min of birth', () => {
    const s = createGame(1, T0);
    advanceTo(s, T0 + EGG_DURATION_MS + 9 * MINUTE_MS);
    expect(s.hatchAnimationPending).toBe(true);
    expect(ackHatchAnimation(s, T0 + EGG_DURATION_MS + 9 * MINUTE_MS).ok).toBe(true);
    expect(s.hatchAnimationPending).toBe(false);
    expect(ackHatchAnimation(s, T0 + EGG_DURATION_MS + 9 * MINUTE_MS)).toMatchObject({
      ok: false,
      reason: 'no-hatch-animation',
    });
  });

  it('hatching animation: still pending at exactly 10 min, skipped after', () => {
    const born = T0 + EGG_DURATION_MS;
    const a = createGame(1, T0);
    advanceTo(a, born + 10 * MINUTE_MS);
    expect(a.hatchAnimationPending).toBe(true);
    advanceTo(a, born + 10 * MINUTE_MS + 1);
    expect(a.hatchAnimationPending).toBe(false);

    const b = createGame(1, T0);
    advanceTo(b, born + 11 * MINUTE_MS);
    expect(b.hatchAnimationPending).toBe(false);
  });
});

describe('6. Pet types', () => {
  it('starting values; the anorexic type starts with Happiness 3', () => {
    for (const type of PET_TYPES) {
      const s = createGame(1, T0, type);
      expect(s.stats).toEqual({
        health: 2,
        hunger: 2,
        happiness: type === 'anorexic' ? 3 : 2,
        hygiene: 2,
        energy: 5,
        fitness: 0,
        intelligence: 0,
        art: 0,
        fame: 0,
        money: 8,
      });
    }
  });

  it('the first pet is always Regular', () => {
    for (let seed = 1; seed <= 50; seed++) expect(createGame(seed, T0).petType).toBe('regular');
  });
});

describe('6. The next pet type, by the age at death (8.4)', () => {
  const YOUNG = { active: 1, artistic: 1, nerd: 1 };
  const OLD = { regular: 13, active: 13, artistic: 13, nerd: 13, hyperphagic: 16, depressive: 16, anorexic: 16 };
  /** An egg whose previous pet reached `minutes` of life, ready for startNextGeneration. */
  const agedGame = (seed: number, minutes: number): GameState => {
    const s = createGame(seed, T0);
    s.minutesAlive = minutes;
    return s;
  };

  it('the types are listed easiest first', () => {
    expect(PET_TYPES).toEqual(['regular', 'active', 'artistic', 'nerd', 'hyperphagic', 'depressive', 'anorexic']);
  });

  it('weights: below 72 years Active, Artistic and Nerd only, equal; from 72 all 7, summing to 100', () => {
    for (const age of [0, 30, 60, 71]) expect(nextPetTypeWeights(age), `age ${age}`).toEqual(YOUNG);
    for (const age of [72, 84, 96]) expect(nextPetTypeWeights(age), `age ${age}`).toEqual(OLD);
    expect(Object.values(OLD).reduce((a, b) => a + b, 0)).toBe(100);
  });

  it('a roll lays the weights out easiest first: the lowest rolls give the easiest type', () => {
    for (const [roll, type] of [
      [0, 'active'],
      [0.333, 'active'],
      [0.334, 'artistic'],
      [0.666, 'artistic'],
      [0.667, 'nerd'],
      [0.9999, 'nerd'],
    ] as const) {
      expect(nextPetType(71, roll), `roll ${roll}`).toBe(type);
    }
    let below = 0;
    for (const type of PET_TYPES) {
      expect(nextPetType(72, below / 100 + 0.0001), `${type} from ${below}%`).toBe(type);
      below += OLD[type];
      expect(nextPetType(72, below / 100 - 0.0001), `${type} up to ${below}%`).toBe(type);
    }
  });

  it('the threshold is strictly under 72: a pet of 71 years and 119 min gets the young draw', () => {
    for (const [minutes, type] of [
      [72 * 120 - 1, 'active'],
      [72 * 120, 'regular'],
    ] as const) {
      const s = agedGame(1, minutes);
      rigNextRolls(s, [0]);
      startNextGeneration(s, T0, []);
      expect(s.petType, `${minutes} min`).toBe(type);
    }
  });

  it('draws one random number, then the look (a forced type draws only the look)', () => {
    const s = agedGame(7, 80 * 120);
    const rng = s.rng;
    startNextGeneration(s, T0, []);
    expect(drawsBetween(rng, s.rng)).toBe(3); // the type, the haircut, the mustache
    const f = agedGame(7, 80 * 120);
    startNextGeneration(f, T0, [], 'depressive');
    expect(drawsBetween(rng, f.rng)).toBe(2);
    expect(f.petType).toBe('depressive');
  });

  for (const [age, weights, N] of [
    [40, YOUNG, 3000],
    [72, OLD, 5000],
  ] as const) {
    it(`at ${age} years, the types come out about as weighted`, () => {
      const counts = new Map<PetType, number>();
      for (let seed = 1; seed <= N; seed++) {
        const s = agedGame(seed, age * 120);
        startNextGeneration(s, T0, []);
        counts.set(s.petType, (counts.get(s.petType) ?? 0) + 1);
      }
      const total = Object.values(weights).reduce((a: number, b: number) => a + b, 0);
      expect([...counts.keys()].sort()).toEqual(Object.keys(weights).sort());
      for (const [type, w] of Object.entries(weights)) {
        const expected = (N * w) / total;
        expect(counts.get(type as PetType)!, type).toBeGreaterThan(expected * 0.8);
        expect(counts.get(type as PetType)!, type).toBeLessThan(expected * 1.2);
      }
    });
  }

  it('a health death counts too: the age is read from the frozen dead pet', () => {
    for (const [age, type] of [
      [30, 'nerd'],
      [72, 'anorexic'],
    ] as const) {
      const s = newborn();
      setStats(s, { age, health: 0 }); // dies at the next minute
      advanceTo(s, s.lastSeenAt + MINUTE_MS);
      expect(s.phase).toBe('dead');
      rigNextRolls(s, [0.999]);
      sendGhostToHeaven(s, s.lastSeenAt + MINUTE_MS);
      expect(s.petType, `age ${age}`).toBe(type);
    }
  });

  it('a natural death at 72 or more gets the draw of all 7', () => {
    const s = newborn();
    setStats(s, { age: 72 });
    surviveTo(s, 2000); // the natural death comes within 24 h
    expect(s.phase).toBe('departed');
    expect(ageYears(s)).toBeGreaterThanOrEqual(72);
    rigNextRolls(s, [0.999]);
    finishDeparture(s, s.lastSeenAt + MINUTE_MS);
    expect(s.petType).toBe('anorexic');
  });

  it('a debug new egg with a forced type ignores the age and draws no type', () => {
    const s = newborn();
    setStats(s, { age: 30 });
    debugNewEgg(s, s.lastSeenAt, 'regular');
    expect(s.petType).toBe('regular');
  });
});

describe('7.3 Look: haircut and rare mustache, rolled when the egg appears', () => {
  it('every pet, the first one included, gets one of the 13 haircuts with equal chance', () => {
    const counts = new Map<HairStyle, number>();
    const N = 2600;
    for (let seed = 1; seed <= N; seed++) {
      const s = createGame(seed, T0);
      counts.set(s.hair, (counts.get(s.hair) ?? 0) + 1);
    }
    expect(counts.size).toBe(HAIR_STYLES.length);
    for (const n of counts.values()) {
      expect(n).toBeGreaterThan(140); // expected 200 each
      expect(n).toBeLessThan(260);
    }
  });

  it('one pet in ten gets the mustache', () => {
    let withMustache = 0;
    const N = 2000;
    for (let seed = 1; seed <= N; seed++) if (createGame(seed, T0).mustache) withMustache += 1;
    expect(MUSTACHE_CHANCE).toBe(0.1);
    expect(withMustache).toBeGreaterThan(150); // expected 200
    expect(withMustache).toBeLessThan(250);
  });

  it('a new egg rolls the type, then the haircut, then the mustache (a forced type skips only its own roll)', () => {
    const s = newborn();
    rigNextRolls(s, [0.99, 0.05]);
    startNextGeneration(s, T0, [], 'nerd');
    expect({ hair: s.hair, mustache: s.mustache }).toEqual({ hair: 'sidePonytail', mustache: true });

    rigNextRolls(s, [0, 0.1]);
    startNextGeneration(s, T0, [], 'nerd');
    expect({ hair: s.hair, mustache: s.mustache }).toEqual({ hair: 'crew', mustache: false }); // 0.1 is not < 10%
  });

  it('the look is fixed for life: the same seed gives the same look, and living never changes it', () => {
    const a = createGame(42, T0);
    const b = createGame(42, T0);
    expect({ hair: a.hair, mustache: a.mustache }).toEqual({ hair: b.hair, mustache: b.mustache });
    const look = { hair: a.hair, mustache: a.mustache };
    advanceTo(a, T0 + EGG_DURATION_MS); // hatches
    surviveTo(a, 60 * 120); // 60 years, past both age thresholds
    expect({ hair: a.hair, mustache: a.mustache }).toEqual(look);
  });

  it('debug: set the current pet’s look', () => {
    const s = newborn();
    debugSetLook(s, at(s, 1), 'bob', true);
    expect({ hair: s.hair, mustache: s.mustache }).toEqual({ hair: 'bob', mustache: true });
  });
});

describe('4.8 Age', () => {
  it('+1 year every 120 min after birth', () => {
    const s = newborn();
    runTo(s, 119);
    expect(ageYears(s)).toBe(0);
    runTo(s, 120);
    expect(ageYears(s)).toBe(1);
  });

  it('ages while asleep too', () => {
    const s = pet();
    goToBed(s, at(s, 0));
    runTo(s, 240);
    expect(s.inBed).toBe(true);
    expect(ageYears(s)).toBe(2);
  });
});

describe('8.5 Birthdays', () => {
  /** A newborn set to `years` whole years, its birthdays left as they are (none celebrated). */
  const aged = (years: number): GameState => {
    const s = newborn();
    setStats(s, { age: years });
    return s;
  };

  it('two age steps: adult at 20 years, old at 50', () => {
    expect(ADULT_FROM_AGE).toBe(20);
    expect(OLD_FROM_AGE).toBe(50);
    expect(AGE_STEP_YEARS).toEqual([20, 50]);
  });

  it('reaching 20 years leaves the adult cake waiting: the look stays young until it plays', () => {
    const s = newborn();
    surviveTo(s, ADULT_FROM_AGE * MINUTES_PER_YEAR - 1);
    expect({ reached: ageStepsReached(s), pending: birthdayPending(s) }).toEqual({ reached: 0, pending: false });
    runTo(s, ADULT_FROM_AGE * MINUTES_PER_YEAR);
    expect(ageYears(s)).toBe(20);
    expect({ reached: ageStepsReached(s), pending: birthdayPending(s) }).toEqual({ reached: 1, pending: true });
    expect(lookStage(s)).toBe('young');
    expect(s.birthdaysCelebrated).toBe(0);
  });

  it('steps count in whole years: one minute short of 50 is still the adult step', () => {
    const s = aged(49);
    s.minutesAlive += MINUTES_PER_YEAR - 1;
    expect(ageStepsReached(s)).toBe(1);
    s.minutesAlive += 1;
    expect(ageStepsReached(s)).toBe(2);
  });

  it('celebrating a birthday shows the step’s look, one step per call, with an event', () => {
    const s = aged(30);
    const result = celebrateBirthday(s, at(s, 1));
    expect(result.ok).toBe(true);
    expect(result.events).toContainEqual({ type: 'birthdayCelebrated', at: at(s, 1), stage: 'adult' });
    expect({ celebrated: s.birthdaysCelebrated, look: lookStage(s), pending: birthdayPending(s) }).toEqual({
      celebrated: 1,
      look: 'adult',
      pending: false,
    });
  });

  it('refused, with no head shake, when no cake is waiting', () => {
    for (const years of [0, 19]) {
      const s = aged(years);
      expect(celebrateBirthday(s, at(s, 1))).toMatchObject({ ok: false, reason: 'no-birthday', headShake: false });
    }
    const s = aged(30);
    celebrateBirthday(s, at(s, 1));
    expect(celebrateBirthday(s, at(s, 2))).toMatchObject({ ok: false, reason: 'no-birthday', headShake: false });
    expect(s.birthdaysCelebrated).toBe(1);
  });

  it('a cake waits however long it takes: the sim never celebrates on its own, away, asleep or busy', () => {
    const s = aged(19);
    setAway(s, at(s, 0), true);
    surviveTo(s, 32 * MINUTES_PER_YEAR); // 64 h away: past both steps, nights in bed included
    expect(ageYears(s)).toBe(51);
    expect(s.phase).toBe('alive');
    expect({ celebrated: s.birthdaysCelebrated, look: lookStage(s), pending: birthdayPending(s) }).toEqual({
      celebrated: 0,
      look: 'young',
      pending: true,
    });
  });

  it('both steps waiting: two cakes, the adult look first, then the old one', () => {
    const s = aged(55);
    expect(ageStepsReached(s)).toBe(2);
    expect(celebrateBirthday(s, at(s, 1)).events).toContainEqual(expect.objectContaining({ stage: 'adult' }));
    expect(birthdayPending(s)).toBe(true);
    expect(celebrateBirthday(s, at(s, 2)).events).toContainEqual(expect.objectContaining({ stage: 'old' }));
    expect({ look: lookStage(s), pending: birthdayPending(s) }).toEqual({ look: 'old', pending: false });
  });

  it('a pet that dies with a cake waiting keeps the look of its last cake: the cake is dropped', () => {
    const s = aged(30);
    setStats(s, { health: 0 });
    runTo(s, 1);
    expect(s.phase).toBe('dead');
    expect(birthdayPending(s)).toBe(false);
    expect(celebrateBirthday(s, at(s, 2))).toMatchObject({ ok: false, reason: 'no-birthday' });
    expect(lookStage(s)).toBe('young');
  });

  it('a pet that leaves with a cake waiting keeps the look of its last cake: the cake is dropped', () => {
    const s = aged(59);
    setStats(s, { happiness: 0, intelligence: 0, fitness: 0 }); // no lifespan bonus
    surviveTo(s, 2 * MINUTES_PER_YEAR + 24 * 60);
    expect(s.phase).toBe('departed');
    expect(birthdayPending(s)).toBe(false);
    expect(celebrateBirthday(s, s.endedAt! + 1)).toMatchObject({ ok: false, reason: 'no-birthday' });
    expect(lookStage(s)).toBe('young');
  });

  it('a new pet starts with no birthday celebrated', () => {
    const s = aged(55);
    celebrateBirthday(s, at(s, 1));
    celebrateBirthday(s, at(s, 2));
    setStats(s, { health: 0 });
    runTo(s, 3);
    sendGhostToHeaven(s, at(s, 4));
    expect(s.phase).toBe('egg');
    expect(s.birthdaysCelebrated).toBe(0);
    expect(lookStage(s)).toBe('young');
  });

  it('the doctor’s price follows the cakes, not the age (5.7)', () => {
    for (const [age, young, adult] of [
      [ADULT_FROM_AGE, 6, 7],
      [OLD_FROM_AGE, 6, 7],
    ] as const) {
      const s = aged(age);
      expect(birthdayPending(s)).toBe(true);
      expect(actionCost(s, 'doctor'), `age ${age}, no cake`).toBe(young);
      celebrateBirthday(s, at(s, 1));
      expect(actionCost(s, 'doctor'), `age ${age}, the adult cake`).toBe(adult);
    }
  });

  it('debug: a younger age takes back the birthdays above it; an older one leaves the new cakes waiting', () => {
    const s = aged(55);
    celebrateBirthday(s, at(s, 1));
    celebrateBirthday(s, at(s, 2));
    debugSetField(s, at(s, 3), 'age', 30);
    expect({ celebrated: s.birthdaysCelebrated, pending: birthdayPending(s) }).toEqual({
      celebrated: 1,
      pending: false,
    });
    debugSetField(s, at(s, 4), 'age', 10);
    expect({ celebrated: s.birthdaysCelebrated, pending: birthdayPending(s) }).toEqual({
      celebrated: 0,
      pending: false,
    });
    debugSetField(s, at(s, 5), 'age', 60);
    expect({ celebrated: s.birthdaysCelebrated, pending: birthdayPending(s) }).toEqual({
      celebrated: 0,
      pending: true,
    });
  });
});

describe('4.8 Lifespan bonuses', () => {
  it('base lifespan is 60 years', () => {
    expect(lifespanYears(newborn())).toBe(60);
  });

  it('+12 while Intelligence is 5 (it can drop through the Happiness overdraft, 4.3)', () => {
    const s = newborn();
    setStats(s, { intelligence: 5 });
    expect(lifespanBonuses(s).intelligence).toBe(true);
    expect(lifespanYears(s)).toBe(72);
    setStats(s, { intelligence: 4.5 });
    expect(lifespanBonuses(s).intelligence).toBe(false);
    expect(lifespanYears(s)).toBe(60);
  });

  it('+12 while Happiness ≥ 4', () => {
    const s = newborn();
    setStats(s, { happiness: 4 });
    expect(lifespanYears(s)).toBe(72);
    setStats(s, { happiness: 3.5 });
    expect(lifespanYears(s)).toBe(60);
  });

  it('+12 once Fitness reaches 5, kept while Fitness ≥ 4, and must reach 5 again once lost', () => {
    const s = newborn();
    setStats(s, { fitness: 4.5 });
    expect(lifespanYears(s)).toBe(60); // never reached 5 yet
    setStats(s, { fitness: 5 });
    expect(lifespanYears(s)).toBe(72);
    setStats(s, { fitness: 4 });
    expect(lifespanYears(s)).toBe(72);
    setStats(s, { fitness: 3.5 });
    expect(lifespanYears(s)).toBe(60);
    setStats(s, { fitness: 4.5 });
    expect(lifespanYears(s)).toBe(60);
    setStats(s, { fitness: 5 });
    expect(lifespanYears(s)).toBe(72);
  });

  it('the fitness bonus is lost through passive fitness decay', () => {
    const s = newborn();
    setStats(s, { fitness: 5 });
    surviveTo(s, 1440); // 5 → 4.5
    expect(lifespanBonuses(s).fitness).toBe(true);
    surviveTo(s, 2880); // → 4
    expect(lifespanBonuses(s).fitness).toBe(true);
    surviveTo(s, 4320); // → 3.5
    expect(lifespanBonuses(s).fitness).toBe(false);
  });

  it('maximum lifespan is 96 years', () => {
    const s = newborn();
    setStats(s, { intelligence: 5, fitness: 5, happiness: 5 });
    expect(lifespanYears(s)).toBe(96);
  });
});

/** A pet aged 59 at wall minute 0, so it turns 60 at wall minute 120. */
function nearlyOld(seed = 1): GameState {
  const s = newborn({ seed });
  setStats(s, { age: 59, health: 5 });
  return s;
}

describe('4.8 / 8.2 Natural death', () => {
  it('is scheduled when Age reaches the lifespan, at a random minute within the next 24 h', () => {
    const delays: number[] = [];
    for (let seed = 1; seed <= 30; seed++) {
      const s = nearlyOld(seed);
      surviveTo(s, 119);
      expect(s.naturalDeathAtMinute).toBeNull();
      const events = surviveTo(s, 120);
      expect(ageYears(s)).toBe(60);
      const scheduled = events.find((e) => e.type === 'naturalDeathScheduled');
      expect(scheduled).toBeDefined();
      const delay = s.naturalDeathAtMinute! - s.minutesAlive;
      expect(delay).toBeGreaterThanOrEqual(1);
      expect(delay).toBeLessThanOrEqual(24 * 60);
      delays.push(delay);

      const deathWall = 120 + delay;
      surviveTo(s, deathWall - 1);
      expect(s.phase).toBe('alive');
      const final = surviveTo(s, deathWall);
      expect(s.phase).toBe('departed');
      expect(final).toContainEqual({ type: 'departed', at: at(s, deathWall) });
    }
    expect(new Set(delays).size).toBeGreaterThan(20);
  });

  it('a bonus that brings the lifespan back above the Age cancels the scheduled death', () => {
    const s = nearlyOld();
    surviveTo(s, 120);
    expect(s.naturalDeathAtMinute).not.toBeNull();
    setStats(s, { happiness: 4 });
    const events = runTo(s, 121);
    expect(events).toContainEqual({ type: 'naturalDeathCancelled', at: at(s, 121) });
    expect(s.naturalDeathAtMinute).toBeNull();
    surviveTo(s, 700, { health: 5, hunger: 4, hygiene: 4, energy: 4, happiness: 4 }); // keeps the bonus
    expect(s.phase).toBe('alive');
    expect(s.naturalDeathAtMinute).toBeNull();
  });

  it('losing the bonus while Age ≥ base lifespan schedules a death again', () => {
    const s = nearlyOld();
    setStats(s, { happiness: 4 }); // lifespan 72
    const firstEvents = surviveTo(s, 359); // age 61
    expect(firstEvents.some((e) => e.type === 'naturalDeathScheduled')).toBe(false);
    // Happiness decay at wall minute 360 drops it to 3.5: bonus lost, lifespan 60 < age 62.
    const events = surviveTo(s, 360);
    expect(s.stats.happiness).toBe(3.5);
    expect(events).toContainEqual({
      type: 'naturalDeathScheduled',
      at: at(s, 360),
      atMinute: s.naturalDeathAtMinute!,
    });
  });

  it('losing the intelligence bonus to a Happiness overdraft schedules a death', () => {
    const s = nearlyOld();
    setStats(s, { intelligence: 5 }); // lifespan 72
    surviveTo(s, 240, { health: 5, hunger: 4, hygiene: 4, energy: 4 }); // age 61
    expect(s.naturalDeathAtMinute).toBeNull();
    // Ketchup at Happiness 0 overdraws: Intelligence 4.5, lifespan 60 < age 61.
    setStats(s, { happiness: 0, hunger: 0 });
    perform(s, at(s, 240), 'ketchup');
    expect(s.stats.intelligence).toBe(4.5);
    const events = runTo(s, 241);
    expect(events).toContainEqual({
      type: 'naturalDeathScheduled',
      at: at(s, 241),
      atMinute: s.naturalDeathAtMinute!,
    });
  });

  it('the intelligence bonus cancels it as well', () => {
    const s = nearlyOld();
    surviveTo(s, 120);
    setStats(s, { intelligence: 5 });
    runTo(s, 121);
    expect(s.naturalDeathAtMinute).toBeNull();
  });

  it('the fitness bonus cancels it as well', () => {
    const s = nearlyOld();
    surviveTo(s, 120);
    setStats(s, { fitness: 5 });
    runTo(s, 121);
    expect(s.naturalDeathAtMinute).toBeNull();
  });

  it('after departing, everything waits for the farewell, then the game resets', () => {
    const s = nearlyOld();
    const events: SimEvent[] = surviveTo(s, 120 + 24 * 60);
    expect(events.some((e) => e.type === 'departed')).toBe(true);
    const frozen = structuredClone(s);
    const later = s.endedAt! + 3 * 24 * 60 * MINUTE_MS;
    advanceTo(s, later);
    expect({ ...s, lastSeenAt: 0 }).toEqual({ ...frozen, lastSeenAt: 0 });

    const result = finishDeparture(s, later);
    expect(result.ok).toBe(true);
    expect(s.phase).toBe('egg');
    expect(s.generation).toBe(2);
    expect(s.eggStartedAt).toBe(later);
  });

  describe('stat inheritance (8.4)', () => {
    /** A pet that died of old age, its frozen stats set to `values`. */
    function departed(values: Parameters<typeof setStats>[1]): GameState {
      const s = nearlyOld();
      surviveTo(s, 120 + 24 * 60);
      expect(s.phase).toBe('departed');
      setStats(s, values);
      return s;
    }

    it('+0.5 for Intelligence, Art or Fitness at 4 or 4.5, +1 at 5, nothing below 4', () => {
      for (const [old, inherited] of [
        [3.5, 0],
        [4, 0.5],
        [4.5, 0.5],
        [5, 1],
      ] as const) {
        const s = departed({ intelligence: old, art: old, fitness: old });
        const events = finishDeparture(s, s.lastSeenAt).events;
        const start = startingStats(s.petType);
        expect(s.stats).toEqual({
          ...start,
          intelligence: inherited,
          art: inherited,
          fitness: inherited,
        });
        const expected = inherited ? { intelligence: inherited, art: inherited, fitness: inherited } : {};
        expect(events).toContainEqual(expect.objectContaining({ type: 'eggAppeared', inherited: expected }));
      }
    });

    it('each stat on its own, from the frozen stats; the other stats start as usual', () => {
      const s = departed({ intelligence: 5, art: 3, fitness: 4.5, money: 99, happiness: 5 });
      finishDeparture(s, s.lastSeenAt);
      expect(s.stats).toEqual({ ...startingStats(s.petType), intelligence: 1, fitness: 0.5 });
    });

    it('the new pet keeps it when it hatches', () => {
      const s = departed({ art: 5 });
      finishDeparture(s, s.lastSeenAt);
      advanceTo(s, s.eggStartedAt + EGG_DURATION_MS);
      expect(s.phase).toBe('alive');
      expect(s.stats.art).toBe(1);
    });

    it('never after a health death or a debug new egg', () => {
      const dead = newborn();
      setStats(dead, { intelligence: 5, art: 5, fitness: 5 });
      setStats(dead, { health: 0 });
      runTo(dead, 1);
      expect(dead.phase).toBe('dead');
      sendGhostToHeaven(dead, dead.lastSeenAt);
      expect(dead.stats).toEqual(startingStats(dead.petType));

      const s = departed({ intelligence: 5, art: 5, fitness: 5 });
      debugNewEgg(s, s.lastSeenAt);
      expect(s.stats).toEqual(startingStats(s.petType));
    });
  });
});

describe('8.3 Death from health / 8.4 Reset', () => {
  function deadPet(): GameState {
    const s = newborn();
    setStats(s, { money: 42, intelligence: 5, fitness: 5, art: 3 });
    runTo(s, 30);
    setStats(s, { health: 0 }); // dies at the next minute
    runTo(s, 31);
    expect(s.phase).toBe('dead');
    return s;
  }

  it('stats and timers freeze', () => {
    const s = deadPet();
    const frozen = structuredClone(s);
    advanceTo(s, at(s, 360) + 10 * 60 * MINUTE_MS);
    expect({ ...s, lastSeenAt: 0 }).toEqual({ ...frozen, lastSeenAt: 0 });
  });

  it('the ghost can only be sent to heaven when the pet is dead', () => {
    const s = newborn();
    expect(sendGhostToHeaven(s, at(s, 0))).toMatchObject({ ok: false, reason: 'not-dead' });
  });

  it('sending the ghost to heaven resets everything and starts a new egg', () => {
    const s = deadPet();
    s.wantedBoardGame = 'rockPaperScissors';
    const now = at(s, 360) + 5 * MINUTE_MS;
    const result = sendGhostToHeaven(s, now);
    expect(result.ok).toBe(true);
    expect(result.events).toContainEqual({
      type: 'eggAppeared',
      at: now,
      generation: 2,
      petType: s.petType,
      inherited: {}, // a health death passes nothing on
    });
    expect(s).toMatchObject({
      generation: 2,
      phase: 'egg',
      eggStartedAt: now,
      bornAt: null,
      endedAt: null,
      minutesAlive: 0,
      inBed: false,
      pendingCollapse: false,
      autoWakeAtMinute: null,
      fitnessBonusActive: false,
      naturalDeathAtMinute: null,
      hatchAnimationPending: false,
      minigame: null,
      wantedBoardGame: null, // the pet's, not the player's
    });
    expect(s.stats).toEqual(startingStats(s.petType)); // money back to 5
    expect(s.timers).toEqual(freshTimers());

    advanceTo(s, now + EGG_DURATION_MS);
    expect(s.phase).toBe('alive');
    expect(s.bornAt).toBe(now + EGG_DURATION_MS);
  });

  it('the generation counter increases at every reset', () => {
    const s = newborn();
    for (let g = 2; g <= 5; g++) {
      setStats(s, { health: 0 });
      advanceTo(s, s.lastSeenAt + MINUTE_MS);
      expect(s.phase).toBe('dead');
      sendGhostToHeaven(s, s.lastSeenAt);
      expect(s.generation).toBe(g);
      advanceTo(s, s.lastSeenAt + EGG_DURATION_MS);
      expect(wallMinute(s)).toBe(0);
    }
  });
});
