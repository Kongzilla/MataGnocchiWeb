import { describe, expect, it } from 'vitest';
import {
  ACTION_IDS,
  HOUR_MS,
  MINUTE_MS,
  PET_TYPES,
  actionCost,
  actionStatus,
  advanceTo,
  cancelAction,
  debugNewEgg,
  JOB_SKILL,
  isActivity,
  jobLevel,
  jobLevelAt,
  startAction,
  videoGamesHappiness,
  walkChance,
} from '../../src/sim';
import type { ActionId, DebugField, GameState, PetType } from '../../src/sim';
import {
  ADULT_FROM_AGE,
  AGE_STEP_YEARS,
  BUSKING_PAY,
  DOCTOR,
  MINUTES_PER_YEAR,
  OLD_FROM_AGE,
  VIDEO_GAMES,
  VIDEO_GAMES_NERD,
} from '../../src/sim/constants';
import {
  artsChance,
  buskingPay,
  buskingPayChances,
  highestTier,
  manualLaborCooldownMs,
  manualLaborCosts,
  manualLaborMalus,
  manualLaborPay,
  workoutCosts,
} from '../../src/sim/actions';
import {
  at,
  begin,
  completedChanges,
  perform,
  performWithRoll,
  pet,
  petWithCakes,
  rigNextRoll,
  rollsAtCompletion,
  runTo,
  setStats,
  surviveTo,
} from '../helpers';

/** Every Art level, 0 to 5 in half points. */
const ART_LEVELS = Array.from({ length: 11 }, (_, i) => i / 2);

/**
 * Perform `id` at minute 1 and check its duration, cooldown and stat changes.
 * `roll` rigs the random roll made at completion (arts, busking).
 */
function check(
  s: GameState,
  id: ActionId,
  durationMin: number,
  cooldownH: number,
  changes: Record<string, number>,
  roll?: number,
) {
  const start = at(s, 1);
  const endsAt = begin(s, start, id);
  expect(endsAt - start).toBe(durationMin * MINUTE_MS);
  if (roll !== undefined) {
    advanceTo(s, endsAt - 1);
    rigNextRoll(s, roll);
  }
  const events = advanceTo(s, endsAt);
  expect(completedChanges(events)).toEqual(changes);
  expect(s.cooldownUntil[id]).toBe(endsAt + cooldownH * HOUR_MS);
}

/** Money earned by one job started at birth (so a debug-set Energy 0 has no minute to collapse in). */
function payFor(id: ActionId, values: Partial<Record<DebugField, number>>): number {
  const s = pet('regular', { energy: 3, ...values });
  return completedChanges(perform(s, at(s, 0), id)).money ?? 0;
}

describe('the highest tier reached (4.6, 5.6, 5.8)', () => {
  // Written out of order on purpose: the lookup must not depend on the table's order.
  const tiers = [
    { from: 4, bonus: 10 },
    { from: 0, bonus: 1 },
    { from: 3, bonus: 5 },
  ];

  it('takes the tier with the largest threshold at or below the value', () => {
    expect(highestTier(tiers, 3.5, 'from')).toEqual({ from: 3, bonus: 5 });
    expect(highestTier(tiers, 5, 'from')).toEqual({ from: 4, bonus: 10 });
    expect(highestTier(tiers, -1, 'from')).toBeUndefined();
  });

  it('a value exactly on a threshold reaches that tier', () => {
    expect(highestTier(tiers, 3, 'from')).toEqual({ from: 3, bonus: 5 });
  });
});

describe('5.6 Activities', () => {
  it('reading: 12 min, 4 h cooldown, +0.5 Intelligence, +0.5 Happiness', () => {
    check(pet(), 'reading', 12, 4, { intelligence: 0.5, happiness: 0.5 });
  });

  it('video games: 6 min, 1.5 h cooldown, one roll: 40% +1.5 Happiness, 60% +1', () => {
    check(pet(), 'videoGames', 6, 1.5, { happiness: 1.5 }, 0);
    check(pet(), 'videoGames', 6, 1.5, { happiness: 1.5 }, 0.399);
    check(pet(), 'videoGames', 6, 1.5, { happiness: 1 }, 0.4);
    check(pet(), 'videoGames', 6, 1.5, { happiness: 1 }, 0.999);
  });

  it('video games: the roll is always drawn, even at Happiness 5, and its bands sum to 100%', () => {
    const s = pet('regular', { happiness: 5 });
    expect(rollsAtCompletion(s, at(s, 1), 'videoGames')).toBe(1);
    for (const bands of [VIDEO_GAMES.happiness, VIDEO_GAMES_NERD.happiness]) {
      expect(bands.reduce((sum, b) => sum + b.chance, 0)).toBeCloseTo(1, 10);
    }
    expect(videoGamesHappiness('regular', 0.9999999)).toBe(1);
    expect(videoGamesHappiness('nerd', 0.9999999)).toBe(1);
    expect(videoGamesHappiness('artistic', 0.2)).toBe(1.5); // every other type uses the base bands
  });

  it('working out: 10 min, 6 h cooldown, +0.5 Fitness, −0.5 Energy, −1 Hunger, −2 Hygiene', () => {
    check(pet('regular', { hunger: 3, hygiene: 3 }), 'workout', 10, 6, {
      fitness: 0.5,
      energy: -0.5,
      hunger: -1,
      hygiene: -2,
    });
  });

  it('arts: 8 min, 2 h cooldown, no Energy cost, and at Art 4 a roll under 40% gives +0.5 Art', () => {
    check(pet('regular', { art: 4 }), 'arts', 8, 2, { art: 0.5 }, 0.399);
  });

  it('arts: a failed roll gives nothing, and costs nothing', () => {
    check(pet('regular', { art: 4 }), 'arts', 8, 2, {}, 0.4);
  });

  it('arts: the chance drops as Art rises, from 100% at Art 0 to 35% at 4.5 (and 5)', () => {
    const table = [100, 90, 80, 70, 60, 55, 50, 45, 40, 35, 35];
    for (const type of PET_TYPES.filter((t) => t !== 'artistic'))
      expect(
        ART_LEVELS.map((art) => artsChance(type, art)),
        type,
      ).toEqual(table);
  });

  it('arts: at each Art below 5, a roll just under the chance gives +0.5 Art, one at it gives nothing', () => {
    for (const art of ART_LEVELS.slice(0, -1)) {
      const chance = artsChance('regular', art) / 100;
      const s = pet('regular', { art });
      expect(completedChanges(performWithRoll(s, at(s, 1), 'arts', Math.min(chance, 1) - 0.001)), `Art ${art}`).toEqual(
        {
          art: 0.5,
        },
      );
      if (chance >= 1) continue; // 100%: every roll succeeds
      const t = pet('regular', { art });
      expect(completedChanges(performWithRoll(t, at(t, 1), 'arts', chance)), `Art ${art}`).toEqual({});
    }
  });

  it('arts: the chance is read at completion', () => {
    const s = pet('regular', { art: 0 });
    begin(s, at(s, 1), 'arts');
    setStats(s, { art: 4 }); // 40% now: a roll of 0.5 fails
    rigNextRoll(s, 0.5);
    advanceTo(s, s.action!.endsAt);
    expect(s.stats.art).toBe(4);
  });

  it('only reading, video games, working out, arts, walk, gardening and meditation are activities', () => {
    expect(ACTION_IDS.filter(isActivity)).toEqual([
      'reading',
      'videoGames',
      'workout',
      'arts',
      'walk',
      'gardening',
      'meditation',
    ]);
  });

  it('arts at Art 4 gives Art about 40% of the time, and never Happiness, Intelligence, coins or Energy', () => {
    let gotArt = 0;
    const N = 1000;
    for (let seed = 1; seed <= N; seed++) {
      const s = pet('regular', { happiness: 3, art: 4 });
      s.rng = seed;
      const c = completedChanges(perform(s, at(s, 1), 'arts'));
      if (c.art) gotArt++;
      expect(Object.keys(c).sort()).toEqual(c.art ? ['art'] : []);
    }
    expect(gotArt / N).toBeGreaterThan(0.36);
    expect(gotArt / N).toBeLessThan(0.44);
  });

  it('Art is capped at 5 and never decreases; the roll is still drawn at Art 5', () => {
    const t = pet('regular', { art: 5 });
    expect(rollsAtCompletion(t, at(t, 1), 'arts')).toBe(1);
    const s = pet('regular', { art: 5 });
    performWithRoll(s, at(s, 1), 'arts', 0);
    expect(s.stats.art).toBe(5);
    setStats(s, { hunger: 0, energy: 5 }); // overflow and decay don't touch Art
    runTo(s, 600);
    expect(s.stats.art).toBe(5);
  });

  it('activities are all-or-nothing', () => {
    const s = pet();
    begin(s, at(s, 1), 'reading');
    runTo(s, 8);
    expect(s.stats.intelligence).toBe(0);
  });
});

describe('5.6 Happiness changes activity durations', () => {
  // Minutes at Happiness < 2, 2 to 3.5, ≥ 4: the spec 5.6 table.
  const TABLE: Partial<Record<PetType, Partial<Record<ActionId, readonly [number, number, number]>>>> = {
    regular: { reading: [16, 12, 9], videoGames: [8, 6, 4], workout: [13, 10, 7], arts: [11, 8, 6], walk: [4, 3, 2] },
    nerd: {
      reading: [23, 17, 12],
      videoGames: [15, 11, 8],
      workout: [20, 15, 11],
      arts: [17, 13, 9],
      walk: [11, 8, 6],
    },
    active: { workout: [4, 3, 2] },
    artistic: { arts: [20, 15, 11] },
  };
  const BANDS: readonly (readonly number[])[] = [
    [0, 1.5],
    [2, 3.5],
    [4, 5],
  ];
  for (const [type, row] of Object.entries(TABLE) as [PetType, Partial<Record<ActionId, readonly number[]>>][]) {
    for (const [id, minutes] of Object.entries(row) as [ActionId, readonly number[]][]) {
      it(`${type} ${id}: ${minutes.join(' / ')} min`, () => {
        BANDS.forEach((band, i) => {
          for (const happiness of band) {
            const s = pet(type, { happiness, hunger: 3, hygiene: 3, energy: 3 });
            const start = at(s, 1);
            expect(begin(s, start, id) - start, `Happiness ${happiness}`).toBe(minutes[i]! * MINUTE_MS);
          }
        });
      });
    }
  }

  it('measured at the start: a Happiness change mid-activity keeps the end time', () => {
    const s = pet('regular', { happiness: 4 });
    const endsAt = begin(s, at(s, 1), 'reading');
    expect(endsAt - at(s, 1)).toBe(9 * MINUTE_MS);
    setStats(s, { happiness: 1 });
    expect(s.action?.endsAt).toBe(endsAt);
  });

  it('cooldowns and non-activities do not change', () => {
    const s = pet('regular', { happiness: 5, hunger: 3, hygiene: 3, energy: 3 });
    const endsAt = begin(s, at(s, 1), 'reading');
    advanceTo(s, endsAt);
    expect(s.cooldownUntil.reading).toBe(endsAt + 4 * HOUR_MS);
    for (const id of ['deskJob', 'manualLabor', 'busking', 'powerNap', 'doctor', 'therapy'] as const) {
      const sad = pet('regular', { happiness: 1.5, energy: 2, health: 3, money: 9 });
      const happy = pet('regular', { happiness: 4.5, energy: 2, health: 3, money: 9 });
      expect(begin(sad, at(sad, 1), id) - at(sad, 1), id).toBe(begin(happy, at(happy, 1), id) - at(happy, 1));
    }
  });
});

describe('4.6 Workout and Fitness', () => {
  it.each(PET_TYPES)('%s: refused with a head shake at Hunger < 2, allowed at 2', (type) => {
    // Happiness 2: the anorexic Hunger cap is 2.
    const s = pet(type, { happiness: 2, hunger: 1.5 });
    expect(actionStatus(s, at(s, 1), 'workout')).toEqual({ kind: 'refused', reason: 'too-hungry' });
    expect(startAction(s, at(s, 1), 'workout')).toMatchObject({ ok: false, reason: 'too-hungry', headShake: true });
    expect(s.action).toBeNull();
    setStats(s, { hunger: 2 });
    expect(startAction(s, at(s, 1), 'workout').ok).toBe(true);
  });

  it('only working out needs Hunger 2', () => {
    const s = pet('regular', { hunger: 0, energy: 3 });
    for (const id of ['reading', 'videoGames', 'arts', 'walk', 'deskJob', 'manualLabor', 'busking'] as const) {
      expect(actionStatus(s, at(s, 0), id), id).toEqual({ kind: 'available' });
    }
  });

  it('a cooldown shows before the hungry refusal', () => {
    const s = pet('regular', { hunger: 2 });
    perform(s, at(s, 1), 'workout'); // Hunger 1
    expect(actionStatus(s, s.lastSeenAt, 'workout').kind).toBe('cooldown');
  });

  it('Hunger is checked at the start only: dropping below 2 during the workout keeps the Fitness', () => {
    const s = pet('regular', { hunger: 2 });
    const endsAt = begin(s, at(s, 1), 'workout');
    setStats(s, { hunger: 1.5 });
    advanceTo(s, endsAt);
    expect(s.stats).toMatchObject({ fitness: 0.5, hunger: 0.5 });
  });

  it('Hunger 2 at the start is enough, even though the workout itself brings it to 1', () => {
    const s = pet('regular', { hunger: 2 });
    perform(s, at(s, 1), 'workout');
    expect(s.stats.fitness).toBe(0.5);
    expect(s.stats.hunger).toBe(1);
  });

  it('allowed at Fitness 5: no Fitness gain, but it resets the fitness decay timer', () => {
    const s = pet('regular', { fitness: 5 });
    // Happiness 3: the workout keeps its 10 min (no Happiness pace).
    surviveTo(s, 600, { health: 5, hunger: 4, hygiene: 4, energy: 4, happiness: 3 });
    perform(s, at(s, 600), 'workout'); // ends at minute 610
    expect(s.stats.fitness).toBe(5);
    expect(s.timers.fitnessDecay).toBe(0);
    surviveTo(s, 1440);
    expect(s.stats.fitness).toBe(5); // the decay from birth would have fired at 1440
    surviveTo(s, 2049);
    expect(s.stats.fitness).toBe(5);
    surviveTo(s, 2050); // one full 24 h after the workout
    expect(s.stats.fitness).toBe(4.5);
  });

  it.each(PET_TYPES.filter((t) => t !== 'active'))(
    '%s: −0.5 Energy and −1 Hunger below Fitness 3, no Energy and −2 Hunger from it, −0.5 Hunger at 5, always −2 Hygiene',
    (type) => {
      for (const [fitness, energy, hunger] of [
        [0, -0.5, -1],
        [2.5, -0.5, -1], // ends at Fitness 3
        [3, 0, -2],
        [4.5, 0, -2], // ends at Fitness 5
        [5, 0, -0.5],
      ] as const) {
        expect(workoutCosts(type, fitness), `Fitness ${fitness}`).toEqual({ energy, hunger, hygiene: -2 });
        // Happiness 3: the anorexic Hunger cap is 3.
        const s = pet(type, { happiness: 3, fitness, hunger: 3, hygiene: 3, energy: 3 });
        const c = completedChanges(performWithRoll(s, at(s, 1), 'workout', [0.999, 0.999]));
        expect(c.energy ?? 0, `Fitness ${fitness}`).toBe(energy);
        expect(c).toMatchObject({ hunger, hygiene: -2 });
      }
    },
  );

  it('the Fitness that decides the costs is the one at completion, not at the start', () => {
    const s = pet('regular', { fitness: 3, hunger: 3, hygiene: 3, energy: 3 });
    const endsAt = begin(s, at(s, 1), 'workout');
    setStats(s, { fitness: 2.5 });
    expect(completedChanges(advanceTo(s, endsAt))).toMatchObject({ fitness: 0.5, energy: -0.5, hunger: -1 });
  });

  it('from Fitness 3 the −2 Hunger overflows into Energy if Hunger fell below 2 during the workout', () => {
    const s = pet('regular', { fitness: 3, hunger: 2, hygiene: 3, energy: 3 });
    const endsAt = begin(s, at(s, 1), 'workout');
    setStats(s, { hunger: 1.5 });
    advanceTo(s, endsAt);
    expect(s.stats).toMatchObject({ hunger: 0, energy: 2.5 });
  });

  it('reaching Fitness 5 activates the lifespan bonus right away', () => {
    const s = pet('regular', { fitness: 4.5, hunger: 3 });
    perform(s, at(s, 1), 'workout');
    expect(s.stats.fitness).toBe(5);
    expect(s.fitnessBonusActive).toBe(true);
  });
});

describe('5.6 Go for a walk', () => {
  it('3 min, 1 h cooldown; a roll under the chance gives +1 Happiness, nothing else', () => {
    check(pet(), 'walk', 3, 1, { happiness: 1 }, 0.299);
  });

  it('a roll at or above the chance gives +0.5 Happiness (no costs), nothing within 3 h of the last one', () => {
    check(pet(), 'walk', 3, 1, { happiness: 0.5 }, 0.3005);
    const s = pet();
    s.walkConsolationAt = at(s, 0);
    check(s, 'walk', 3, 1, {}, 0.3005);
  });

  describe('a failed walk gives +0.5 Happiness at most once per 3 h', () => {
    const refill = { health: 2, hunger: 2, hygiene: 2, energy: 2, happiness: 2 };
    const FAILS = 0.9;
    /** A pet whose failed walk gave the +0.5 at minute 4, now at minute 180. */
    const consoled = (type: PetType = 'regular') => {
      const s = pet(type);
      performWithRoll(s, at(s, 1), 'walk', FAILS);
      expect(s.walkConsolationAt).toBe(at(s, 4));
      surviveTo(s, 180, refill);
      return s;
    };

    it('counted from the failed walk that gave it: nothing 1 ms before 3 h, again exactly 3 h later', () => {
      const early = consoled();
      expect(completedChanges(performWithRoll(early, at(early, 181) - 1, 'walk', FAILS))).toEqual({});
      expect(early.walkConsolationAt).toBe(at(early, 4)); // a walk that gave nothing doesn't restart it
      const exact = consoled();
      expect(completedChanges(performWithRoll(exact, at(exact, 181), 'walk', FAILS))).toEqual({ happiness: 0.5 });
      expect(exact.walkConsolationAt).toBe(at(exact, 184));
    });

    it('a successful walk gives its full +1 within the 3 h, and neither uses it up nor restarts it', () => {
      const fresh = pet();
      performWithRoll(fresh, at(fresh, 1), 'walk', 0);
      expect(fresh.walkConsolationAt).toBeNull();
      const s = pet();
      s.walkConsolationAt = at(s, 0);
      expect(completedChanges(performWithRoll(s, at(s, 1), 'walk', 0))).toEqual({ happiness: 1 });
      expect(s.walkConsolationAt).toBe(at(s, 0));
    });

    it('used up even when Happiness is already at its maximum', () => {
      const s = pet('regular', { happiness: 5 });
      const endsAt = begin(s, at(s, 1), 'walk');
      advanceTo(s, endsAt - 1);
      rigNextRoll(s, FAILS);
      advanceTo(s, endsAt);
      expect(s.stats.happiness).toBe(5);
      expect(s.walkConsolationAt).toBe(endsAt);
    });

    it('follows the type caps of a walk: depressive exempt, hyperphagic stopped at 4', () => {
      const d = pet('depressive', { happiness: 3 });
      performWithRoll(d, at(d, 1), 'walk', [FAILS, 0.999]);
      expect(d.stats.happiness).toBe(3.5);
      const h = pet('hyperphagic', { happiness: 4 });
      performWithRoll(h, at(h, 1), 'walk', FAILS);
      expect(h.stats.happiness).toBe(4);
    });

    it('a new generation starts without it', () => {
      const s = consoled();
      debugNewEgg(s, s.lastSeenAt);
      expect(s.walkConsolationAt).toBeNull();
    });
  });

  it('chance: 30%, and for each of Hunger, Energy, Hygiene, Health +5% from 3, +10% from 4', () => {
    const base = {
      health: 2,
      hunger: 2,
      energy: 2,
      happiness: 2,
      hygiene: 2,
      fitness: 0,
      intelligence: 0,
      art: 0,
      fame: 0,
      money: 0,
    };
    expect(walkChance(base)).toBe(30);
    for (const stat of ['hunger', 'energy', 'hygiene', 'health'] as const) {
      for (const [value, chance] of [
        [2.5, 30],
        [3, 35],
        [3.5, 35],
        [4, 40], // not 45: the tiers don't add up
        [5, 40],
      ] as const) {
        expect(walkChance({ ...base, [stat]: value }), `${stat} ${value}`).toBe(chance);
      }
    }
    expect(walkChance({ ...base, hunger: 4, energy: 3 })).toBe(45);
    expect(walkChance({ ...base, hunger: 3, energy: 3, hygiene: 3, health: 3 })).toBe(50);
    expect(walkChance({ ...base, hunger: 4, energy: 4, hygiene: 4, health: 4 })).toBe(70);
    // Other stats never count, a high Happiness included.
    expect(walkChance({ ...base, happiness: 5, fitness: 5, intelligence: 5, art: 5 })).toBe(30);
  });

  it('chance: a bonus at low Happiness (0: +70%, 0.5: +40%, 1: +20%, 1.5: +10%), on top', () => {
    const base = {
      health: 2,
      hunger: 2,
      energy: 2,
      happiness: 2,
      hygiene: 2,
      fitness: 0,
      intelligence: 0,
      art: 0,
      fame: 0,
      money: 0,
    };
    expect(walkChance({ ...base, happiness: 0 })).toBe(100); // always succeeds
    expect(walkChance({ ...base, happiness: 0.5 })).toBe(70);
    expect(walkChance({ ...base, happiness: 1 })).toBe(50);
    expect(walkChance({ ...base, happiness: 1.5 })).toBe(40);
    expect(walkChance({ ...base, happiness: 2 })).toBe(30);
    // It adds to the qualifying stats, and can go over 100%.
    expect(walkChance({ ...base, happiness: 0, hunger: 4, energy: 3, hygiene: 4, health: 4 })).toBe(135);
  });

  it('compares the roll in whole percents: at a 50% chance, 0.499 succeeds and 0.5 does not', () => {
    for (const [roll, gain] of [
      [0.499, 1],
      [0.5, 0.5], // a failure: the consolation
    ] as const) {
      const s = pet('regular', { hunger: 3, energy: 3, hygiene: 3, health: 3, happiness: 3 });
      expect(walkChance(s.stats)).toBe(50);
      performWithRoll(s, at(s, 1), 'walk', roll);
      expect(s.stats.happiness, `roll ${roll}`).toBe(3 + gain);
    }
  });

  it('the bonus uses the Happiness at completion; at 100% or more the walk always succeeds', () => {
    for (const [happiness, roll, gain] of [
      [1, 0.498, 1],
      [1, 0.5005, 0.5],
      [0, 0.999, 1],
    ] as const) {
      const s = pet('regular', { happiness: 3 });
      const endsAt = begin(s, at(s, 1), 'walk');
      advanceTo(s, endsAt - 1);
      setStats(s, { happiness });
      rigNextRoll(s, roll);
      advanceTo(s, endsAt);
      expect(s.stats.happiness - happiness, `Happiness ${happiness}, roll ${roll}`).toBe(gain);
    }
  });

  // The stats are measured at completion: set them while walking.
  for (const [p, extra] of [
    [0.3, {}],
    [0.35, { health: 3 }],
    [0.4, { hunger: 4 }],
    [0.5, { hunger: 4, energy: 4 }],
    [0.7, { hunger: 4, energy: 4, hygiene: 4, health: 4 }],
  ] as const) {
    it(`${JSON.stringify(extra)}: ${Math.round(p * 100)}%, just below succeeds, at the threshold fails`, () => {
      for (const [roll, gain] of [
        [p - 0.002, true],
        [p + 0.0005, false],
      ] as const) {
        const s = pet('regular', { happiness: 2, hunger: 2, energy: 2, hygiene: 2 });
        const endsAt = begin(s, at(s, 1), 'walk');
        advanceTo(s, endsAt - 1);
        setStats(s, extra);
        const before = s.stats.happiness;
        rigNextRoll(s, roll);
        advanceTo(s, endsAt);
        expect(s.stats.happiness - before, `roll ${roll}`).toBe(gain ? 1 : 0.5);
      }
    });
  }

  it('the chance uses the stats at completion, not at the start', () => {
    const s = pet('regular', { hunger: 4, energy: 4, hygiene: 4, health: 4 });
    const endsAt = begin(s, at(s, 1), 'walk');
    setStats(s, { hunger: 2, energy: 2, hygiene: 2, health: 2 });
    advanceTo(s, endsAt - 1);
    rigNextRoll(s, 0.5); // would succeed at 70%, fails at 30%
    expect(completedChanges(advanceTo(s, endsAt))).toEqual({ happiness: 0.5 });
  });

  it('the roll is always drawn, even at Happiness 5', () => {
    const s = pet('regular', { happiness: 5 });
    const endsAt = begin(s, at(s, 1), 'walk');
    advanceTo(s, endsAt - 1);
    const rng = s.rng;
    advanceTo(s, endsAt);
    expect(s.rng).not.toBe(rng);
    expect(s.stats.happiness).toBe(5);
  });

  it('is not exercise: no Fitness, and the fitness decay timer keeps running', () => {
    const s = pet('regular', { fitness: 2 });
    runTo(s, 100);
    const progress = s.timers.fitnessDecay;
    perform(s, at(s, 100), 'walk');
    expect(s.timers.fitnessDecay).toBeGreaterThan(progress);
    expect(s.stats.fitness).toBe(2);
    surviveTo(s, 1440);
    expect(s.stats.fitness).toBe(1.5); // the decay from birth fires as usual
  });

  it('cooldown: greyed out for 1 h after completing', () => {
    const s = pet();
    perform(s, at(s, 1), 'walk');
    const done = at(s, 4);
    expect(actionStatus(s, done, 'walk')).toEqual({ kind: 'cooldown', readyAt: done + HOUR_MS });
    surviveTo(s, 63);
    expect(actionStatus(s, at(s, 63), 'walk').kind).toBe('cooldown');
    advanceTo(s, done + HOUR_MS);
    expect(actionStatus(s, done + HOUR_MS, 'walk').kind).toBe('available');
  });

  it('cancelling gives nothing and draws no roll', () => {
    const s = pet();
    begin(s, at(s, 1), 'walk');
    const rng = s.rng;
    cancelAction(s, at(s, 2));
    advanceTo(s, at(s, 5));
    expect(s.rng).toBe(rng);
    expect(s.cooldownUntil).toEqual({});
  });
});

describe('5.7 Healing', () => {
  /** What the doctor gives besides the Health. */
  const OTHERS = { happiness: 0.5, hunger: 0.5, hygiene: 0.5, energy: 0.5 };

  it('doctor: 13 min, 6 coins, 4 h cooldown, +2.5 Health and +0.5 in the four other vitals', () => {
    check(pet('regular', { money: 6 }), 'doctor', 13, 4, { ...OTHERS, health: 2.5, money: -6 });
  });

  it('doctor: 6 coins, 7 from the adult birthday cake, 9 from the old one', () => {
    for (const [age, cakes, cost] of [
      [ADULT_FROM_AGE - 1, 0, 6],
      [ADULT_FROM_AGE, 0, 6], // its cake is still waiting
      [ADULT_FROM_AGE, 1, 7],
      [OLD_FROM_AGE, 1, 7], // the old cake is still waiting
      [OLD_FROM_AGE, 2, 9],
      [70, 2, 9],
    ] as const) {
      const s = petWithCakes('regular', cakes, { money: 10, age });
      expect(actionCost(s, 'doctor'), `age ${age}, ${cakes} cakes`).toBe(cost);
      expect(completedChanges(perform(s, at(s, 1), 'doctor')), `age ${age}, ${cakes} cakes`).toEqual({
        ...OTHERS,
        health: 2.5,
        money: -cost,
      });
    }
  });

  it('doctor: one price per age step reached, from none to all of them', () => {
    // actionCost's `!` on DOCTOR.costByAgeStep[s.birthdaysCelebrated] relies on this length.
    expect(DOCTOR.costByAgeStep).toHaveLength(AGE_STEP_YEARS.length + 1);
  });

  it('doctor: an adult (cake played) with 6 coins or an old pet with 8 can’t afford it (greyed out with its price)', () => {
    for (const [age, cakes, money, cost] of [
      [ADULT_FROM_AGE, 1, 6, 7],
      [OLD_FROM_AGE, 2, 8, 9],
    ] as const) {
      const s = petWithCakes('regular', cakes, { money, age });
      expect(actionStatus(s, s.lastSeenAt, 'doctor')).toEqual({ kind: 'unaffordable', cost });
      expect(startAction(s, s.lastSeenAt, 'doctor')).toMatchObject({ reason: 'not-enough-money', headShake: false });
    }
  });

  it('doctor: the price at completion is the price at the start, even when the pet turns 20 during the visit', () => {
    const s = pet('regular', { money: 10, age: ADULT_FROM_AGE - 1 });
    s.minutesAlive = ADULT_FROM_AGE * MINUTES_PER_YEAR - 5; // 20 years 5 min into the 13-min visit
    perform(s, s.lastSeenAt, 'doctor');
    expect(s.minutesAlive).toBeGreaterThanOrEqual(ADULT_FROM_AGE * MINUTES_PER_YEAR);
    expect(s.stats.money).toBe(4);
  });

  it('therapy: 8 min, 6 coins, 4 h cooldown, +3 Happiness', () => {
    check(pet('regular', { money: 6 }), 'therapy', 8, 4, { happiness: 3, money: -6 });
  });

  it('doctor is refused at Health 5, therapy at Happiness 5 (head shake)', () => {
    const s = pet('regular', { health: 5, happiness: 5, money: 99 });
    expect(startAction(s, s.lastSeenAt, 'doctor')).toMatchObject({ ok: false, reason: 'health-full', headShake: true });
    expect(startAction(s, s.lastSeenAt, 'therapy')).toMatchObject({
      ok: false,
      reason: 'happiness-full',
      headShake: true,
    });
  });

  it('not enough money: greyed out, no head shake', () => {
    const s = pet('regular', { money: 5 });
    expect(actionStatus(s, s.lastSeenAt, 'therapy')).toEqual({ kind: 'unaffordable', cost: 6 });
    expect(startAction(s, s.lastSeenAt, 'therapy')).toMatchObject({ reason: 'not-enough-money', headShake: false });
    expect(startAction(s, s.lastSeenAt, 'doctor')).toMatchObject({ reason: 'not-enough-money', headShake: false });
    expect(s.action).toBeNull();
  });
});

describe('5.8 Work', () => {
  it('desk job: 15 min, 4 h cooldown, pays 2 + floor(Intelligence), −0.5 Energy', () => {
    check(pet('regular', { intelligence: 2.5 }), 'deskJob', 15, 4, { money: 4, energy: -0.5, hygiene: -1.5 });
  });

  it('desk job pay depends on Intelligence only', () => {
    expect(payFor('deskJob', {})).toBe(2);
    expect(payFor('deskJob', { fitness: 5, art: 5, happiness: 5 })).toBe(2);
    expect(payFor('deskJob', { energy: 0.5 })).toBe(2); // no Energy malus for the desk job
    expect(payFor('deskJob', { intelligence: 3.5 })).toBe(5);
    expect(payFor('deskJob', { intelligence: 5, fitness: 0 })).toBe(7);
  });

  it('manual labor: 15 min, 4 h cooldown at Fitness 0, pays 1 coin, −1 Energy, −0.5 Hunger', () => {
    check(pet('regular', { energy: 3, hygiene: 4 }), 'manualLabor', 15, 4, {
      money: 1,
      energy: -1,
      hunger: -0.5,
      hygiene: -2.5,
    });
  });

  it('manual labor pay depends on Fitness only', () => {
    expect(payFor('manualLabor', { intelligence: 5, art: 5, happiness: 5 })).toBe(1);
    expect(payFor('manualLabor', { fitness: 5, intelligence: 0 })).toBe(3);
  });

  describe('manual labor pay: 1 coin, +1 from Fitness 2.5, +2 at Fitness 5 (the tiers do not add up)', () => {
    for (const [fitness, coins] of [
      [0, 1],
      [0.5, 1],
      [2, 1],
      [2.5, 2],
      [4, 2],
      [4.5, 2],
      [5, 3],
    ] as const) {
      it(`Fitness ${fitness}: ${coins} coin(s)`, () => {
        expect(manualLaborPay(fitness, 0)).toBe(coins);
        expect(payFor('manualLabor', { fitness })).toBe(coins);
      });
    }
  });

  describe('manual labor costs by Fitness: 0 → −1 Energy −0.5 Hunger, 0.5–1.5 → −0.5 −0.5, 2–3.5 → −0.5 Energy, ≥ 4 → −0.5 Hunger', () => {
    for (const [fitness, energy, hunger] of [
      [0, -1, -0.5],
      [0.5, -0.5, -0.5],
      [1.5, -0.5, -0.5],
      [2, -0.5, 0],
      [3.5, -0.5, 0],
      [4, 0, -0.5],
      [5, 0, -0.5],
    ] as const) {
      it(`Fitness ${fitness}: ${energy} Energy, ${hunger} Hunger`, () => {
        expect(manualLaborCosts(fitness)).toEqual({ energy, hunger });
        const s = pet('regular', { fitness, energy: 3, hunger: 3, hygiene: 4 });
        const expected: Record<string, number> = { money: manualLaborPay(fitness, 0), hygiene: -2.5 };
        if (energy !== 0) expected.energy = energy;
        if (hunger !== 0) expected.hunger = hunger;
        expect(completedChanges(perform(s, at(s, 1), 'manualLabor'))).toEqual(expected);
      });
    }
  });

  it('manual labor costs read the Fitness at completion', () => {
    const s = pet('regular', { fitness: 4, energy: 3, hunger: 3, hygiene: 4 });
    const endsAt = begin(s, at(s, 1), 'manualLabor');
    setStats(s, { fitness: 3.5 });
    expect(completedChanges(advanceTo(s, endsAt))).toEqual({ money: 2, energy: -0.5, hygiene: -2.5 });
  });

  describe('manual labor cooldown: 4 h, 15 min less per 0.5 Fitness, at completion', () => {
    for (const [fitness, ms] of [
      [0, 14_400_000], // 4 h
      [0.5, 13_500_000], // 3 h 45
      [2.5, 9_900_000], // 2 h 45
      [5, 5_400_000], // 1 h 30
    ] as const) {
      it(`Fitness ${fitness}: ${ms} ms`, () => {
        expect(manualLaborCooldownMs(fitness)).toBe(ms);
        const s = pet('regular', { fitness, energy: 3 });
        const endsAt = begin(s, at(s, 1), 'manualLabor');
        advanceTo(s, endsAt);
        expect(s.cooldownUntil.manualLabor).toBe(endsAt + ms);
        // The menu's countdown reads cooldownUntil: greyed until then, not after.
        expect(actionStatus(s, endsAt + ms - 1, 'manualLabor')).toEqual({ kind: 'cooldown', readyAt: endsAt + ms });
        expect(actionStatus(s, endsAt + ms, 'manualLabor').kind).not.toBe('cooldown');
      });
    }

    it('the pay and the cooldown use the Fitness at completion, not at the start', () => {
      const s = pet('regular', { fitness: 5, energy: 3 });
      const sEnd = begin(s, at(s, 1), 'manualLabor');
      runTo(s, 8);
      setStats(s, { fitness: 0 });
      expect(completedChanges(advanceTo(s, sEnd)).money).toBe(1);
      expect(s.cooldownUntil.manualLabor).toBe(sEnd + 4 * HOUR_MS);

      const t = pet('regular', { fitness: 0, energy: 3 });
      const tEnd = begin(t, at(t, 1), 'manualLabor');
      runTo(t, 8);
      setStats(t, { fitness: 5 });
      expect(completedChanges(advanceTo(t, tEnd)).money).toBe(3);
      expect(t.cooldownUntil.manualLabor).toBe(tEnd + 90 * MINUTE_MS);
    });

    it('a Fitness decay during the job counts: 2.5 at the start, 2 at completion', () => {
      const s = pet('regular', { fitness: 2.5 });
      surviveTo(s, 1430);
      const endsAt = begin(s, at(s, 1430), 'manualLabor'); // the decay from birth fires at 1440
      const money = s.stats.money;
      advanceTo(s, endsAt);
      expect(s.stats.money - money).toBe(1);
      expect(s.stats.fitness).toBe(2);
      expect(s.cooldownUntil.manualLabor).toBe(endsAt + 3 * HOUR_MS);
    });

    it('live and offline give identical results', () => {
      const play = (live: boolean): GameState => {
        const s = pet('regular', { fitness: 2.5 });
        surviveTo(s, 1430);
        const endsAt = begin(s, at(s, 1430), 'manualLabor');
        const end = endsAt + 3 * HOUR_MS + 1;
        if (live) for (let now = s.lastSeenAt + 7_001; now < end; now += 7_001) advanceTo(s, now);
        advanceTo(s, end);
        return s;
      };
      const offline = play(false);
      expect(offline.cooldownUntil.manualLabor).toBe(offline.lastSeenAt - 1);
      expect(play(true)).toEqual(offline);
    });

    it('a cancelled manual labor pays nothing and starts no cooldown', () => {
      const s = pet('regular', { fitness: 5, energy: 3, money: 2 });
      begin(s, at(s, 1), 'manualLabor');
      runTo(s, 10);
      cancelAction(s, at(s, 10));
      runTo(s, 20);
      expect(s.stats.money).toBe(2);
      expect(s.cooldownUntil.manualLabor).toBeUndefined();
      expect(startAction(s, at(s, 20), 'manualLabor').ok).toBe(true);
    });
  });

  describe('manual labor pay malus: −1 coin per full point of Energy below 2, at the start', () => {
    for (const [energy, malus] of [
      [3, 0],
      [2, 0],
      [1.5, 0],
      [1, 1],
      [0.5, 1],
      [0, 2],
    ] as const) {
      it(`Energy ${energy}: −${malus} coin(s)`, () => {
        expect(manualLaborMalus(energy)).toBe(malus);
        expect(payFor('manualLabor', { fitness: 5, health: 5, hunger: 4, energy })).toBe(3 - malus);
      });
    }

    it('uses the Energy at the start, not at completion', () => {
      const s = pet('regular', { fitness: 5, energy: 1 });
      begin(s, at(s, 1), 'manualLabor');
      setStats(s, { energy: 4 });
      expect(completedChanges(advanceTo(s, at(s, 16))).money).toBe(2);

      const t = pet('regular', { fitness: 5, energy: 4 });
      begin(t, at(t, 1), 'manualLabor');
      setStats(t, { energy: 1 });
      expect(completedChanges(advanceTo(t, at(t, 16))).money).toBe(3);
    });

    it('pay never goes below 0, and the malus applies after the Fitness bonus', () => {
      const s = pet('regular', { fitness: 0, health: 5, hunger: 4, energy: 0, money: 7 });
      perform(s, at(s, 0), 'manualLabor');
      expect(s.stats.money).toBe(7);
      expect(manualLaborPay(0, 2)).toBe(0); // 1 − 2
      expect(manualLaborPay(2.5, 2)).toBe(0); // 2 − 2
      expect(manualLaborPay(2.5, 1)).toBe(1);
      expect(manualLaborPay(5, 2)).toBe(1); // 3 − 2
    });
  });

  it('manual labor counts as exercise: resets the fitness decay timer, no Fitness gain', () => {
    const s = pet('regular', { fitness: 2 });
    surviveTo(s, 600);
    perform(s, at(s, 600), 'manualLabor'); // ends at minute 615
    expect(s.timers.fitnessDecay).toBe(0);
    expect(s.stats.fitness).toBe(2);
    surviveTo(s, 2054);
    expect(s.stats.fitness).toBe(2); // the decay from birth would have fired at 1440
    surviveTo(s, 2055); // one full 24 h after the job
    expect(s.stats.fitness).toBe(1.5);
  });

  it.each(['deskJob', 'manualLabor', 'busking'] as ActionId[])(
    '%s costs its Hygiene at completion, without overflow, and Hygiene 0 starts H4',
    (id) => {
      const s = pet('regular', { hygiene: 1, energy: 3, hunger: 3 });
      const endsAt = begin(s, at(s, 1), id);
      advanceTo(s, endsAt - 1);
      expect(s.stats.hygiene).toBe(1);
      const before = { ...s.stats };
      advanceTo(s, endsAt);
      expect(s.stats.hygiene).toBe(0);
      expect(s.stats.health).toBe(before.health); // what is left over goes nowhere
      expect(s.timers.filthy).toBe(0);
    },
  );

  it('a negative effect pushing a stat to 0 triggers its 0 rules (Hunger 0 → starving)', () => {
    const s = pet('regular', { hunger: 0.5 });
    perform(s, at(s, 1), 'manualLabor');
    expect(s.stats.hunger).toBe(0);
    expect(s.timers.starving).toBe(0);
  });

  it('each job has its own cooldown', () => {
    const s = pet('regular', { hygiene: 5 }); // two jobs' Hygiene costs: still clean enough for the third
    perform(s, at(s, 1), 'deskJob');
    expect(startAction(s, s.lastSeenAt, 'manualLabor').ok).toBe(true);
    advanceTo(s, s.action!.endsAt);
    expect(startAction(s, s.lastSeenAt, 'busking').ok).toBe(true);
  });
});

describe('5.8 Busking', () => {
  it('10 min, 1 h 30 cooldown, −1.5 Hygiene, no Energy cost; at Art 0 a roll under 10% pays 2 coins', () => {
    check(pet(), 'busking', 10, 1.5, { money: 2, hygiene: -1.5 }, 0.099);
  });

  it('at Art 0: 2 coins under 10%, 1 coin under 60%, nothing from 60%', () => {
    check(pet(), 'busking', 10, 1.5, { money: 1, hygiene: -1.5 }, 0.1);
    check(pet(), 'busking', 10, 1.5, { money: 1, hygiene: -1.5 }, 0.599);
    check(pet(), 'busking', 10, 1.5, { hygiene: -1.5 }, 0.6);
  });

  it('at Art 5: 6 coins under 10%, 5 under 35%, 4 under 70%, 3 under 90%, 2 from 90%', () => {
    for (const [roll, coins] of [
      [0, 6],
      [0.099, 6],
      [0.1, 5],
      [0.349, 5],
      [0.35, 4],
      [0.699, 4],
      [0.7, 3],
      [0.899, 3],
      [0.9, 2],
      [0.999, 2],
    ] as const) {
      expect(buskingPay(5, roll), `roll ${roll}`).toBe(coins);
    }
    check(pet('regular', { art: 5 }), 'busking', 10, 1.5, { money: 5, hygiene: -1.5 }, 0.2);
  });

  it('the pay table: one row per 0.5 Art, each summing to 100% and matching its listed average', () => {
    const AVERAGES = [0.7, 1.15, 1.65, 1.9, 2.05, 2.2, 2.6, 3.05, 3.55, 3.7, 4.05];
    expect(BUSKING_PAY).toHaveLength(AVERAGES.length);
    BUSKING_PAY.forEach((row, i) => {
      expect(row, `Art ${i / 2}`).toHaveLength(7);
      expect(
        row.reduce((a, b) => a + b, 0),
        `Art ${i / 2}`,
      ).toBe(100);
      const average = row.reduce((sum, chance, coins) => sum + chance * coins, 0) / 100;
      expect(average, `Art ${i / 2}`).toBeCloseTo(AVERAGES[i]!, 10);
    });
    expect(buskingPayChances(0)).toEqual([40, 50, 10, 0, 0, 0, 0]);
    expect(buskingPayChances(2.5)).toEqual([0, 25, 40, 25, 10, 0, 0]);
    expect(buskingPayChances(5)).toEqual([0, 0, 10, 20, 35, 25, 10]);
  });

  it('every roll pays what its band says, the lowest rolls the most', () => {
    for (const art of ART_LEVELS) {
      const row = buskingPayChances(art);
      let below = 0;
      for (let coins = 6; coins >= 0; coins--) {
        if (row[coins] === 0) continue;
        // The first and last roll of the band pay `coins`.
        expect(buskingPay(art, below / 100), `Art ${art}, ${coins} coins`).toBe(coins);
        below += row[coins]!;
        expect(buskingPay(art, below / 100 - 0.001), `Art ${art}, ${coins} coins`).toBe(coins);
      }
    }
  });

  it('from Art 1, a busk always pays at least 1 coin', () => {
    for (const art of ART_LEVELS.filter((a) => a >= 1)) expect(buskingPay(art, 0.999), `Art ${art}`).toBeGreaterThan(0);
    expect(buskingPay(0.5, 0.999)).toBe(0);
  });

  for (const [art, mean] of [
    [0, 0.7],
    [5, 4.05],
  ] as const) {
    it(`pays about ${mean} coins on average at Art ${art}`, () => {
      let coins = 0;
      const N = 1000;
      for (let seed = 1; seed <= N; seed++) {
        const s = pet('regular', { art });
        s.rng = seed;
        coins += completedChanges(perform(s, at(s, 1), 'busking')).money ?? 0;
      }
      expect(coins / N).toBeGreaterThan(mean - 0.1);
      expect(coins / N).toBeLessThan(mean + 0.1);
    });
  }

  for (const type of ['artistic', 'nerd', 'active'] as PetType[]) {
    it(`${type}: no type changes (no Happiness cost)`, () => {
      check(pet(type, { art: 5 }), 'busking', 10, 1.5, { money: 6, hygiene: -1.5 }, 0);
    });
  }
});

describe('5.8 Job levels (display only)', () => {
  it('every half point of the stat is one level: 0 to 10', () => {
    expect(jobLevelAt(0)).toBe(0);
    expect(jobLevelAt(0.5)).toBe(1);
    expect(jobLevelAt(2.5)).toBe(5);
    expect(jobLevelAt(5)).toBe(10);
    expect(ART_LEVELS.map(jobLevelAt)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });

  it('desk job → Intelligence, manual labor → Fitness, busking → Art, influencer → Fame', () => {
    expect(JOB_SKILL).toEqual({ deskJob: 'intelligence', manualLabor: 'fitness', busking: 'art', influencer: 'fame' });
    const s = pet('regular', { intelligence: 1.5, fitness: 3, art: 4.5 });
    expect(jobLevel(s, 'deskJob')).toBe(3);
    expect(jobLevel(s, 'manualLabor')).toBe(6);
    expect(jobLevel(s, 'busking')).toBe(9);
  });

  it('only the four jobs have a level', () => {
    const s = pet('regular', { intelligence: 5, fitness: 5, art: 5 });
    expect(ACTION_IDS.filter((id) => jobLevel(s, id) !== null)).toEqual([
      'deskJob',
      'manualLabor',
      'busking',
      'influencer',
    ]);
  });
});

describe('5.8 Busking Energy comes in pairs', () => {
  const LIFE = { health: 5, hunger: 4, hygiene: 4, energy: 4, happiness: 3 }; // no random sleep
  /** Busk at `minute` (kept alive until then); returns the Energy that busk cost. */
  function buskAt(s: GameState, minute: number): number {
    surviveTo(s, minute, LIFE);
    return completedChanges(performWithRoll(s, at(s, minute), 'busking', 0.99)).energy ?? 0;
  }

  it('a busk within 12 h of the last free one costs 0.5 Energy: 4 busks cost 1, 3 cost 0.5', () => {
    const s = pet();
    expect(s.unpairedBuskAt).toBeNull();
    expect(buskAt(s, 0)).toBe(0);
    expect(s.unpairedBuskAt).toBe(at(s, 10));
    expect(buskAt(s, 130)).toBe(-0.5); // pairs with the first
    expect(s.unpairedBuskAt).toBeNull();
    expect(buskAt(s, 260)).toBe(0); // free again, the new unpaired one
    expect(buskAt(s, 390)).toBe(-0.5);
  });

  it('one busk per 12 h is free; a busk exactly 12 h later counts as free', () => {
    const s = pet();
    buskAt(s, 0); // completes at minute 10
    expect(buskAt(s, 720)).toBe(0); // completes at 730, exactly 12 h later
    expect(s.unpairedBuskAt).toBe(at(s, 730));
    expect(buskAt(s, 1439)).toBe(-0.5); // completes at 1449, 1 min before 12 h after the second
  });

  it('a cancelled busk does not count', () => {
    const s = pet();
    buskAt(s, 0);
    surviveTo(s, 130, LIFE);
    begin(s, at(s, 130), 'busking');
    cancelAction(s, at(s, 131));
    expect(s.unpairedBuskAt).toBe(at(s, 10));
    expect(buskAt(s, 260)).toBe(-0.5);
  });

  it('the cost overflows and can make the pet collapse, at completion', () => {
    const s = pet();
    buskAt(s, 0);
    surviveTo(s, 130, LIFE);
    const endsAt = begin(s, at(s, 130), 'busking');
    setStats(s, { energy: 0.5 });
    const events = advanceTo(s, endsAt);
    expect(s.stats.energy).toBe(0);
    expect(events.map((e) => e.type)).toEqual(['actionCompleted', 'collapsed', 'fellAsleep']);
  });
});

describe('Hygiene 0: no activities nor work (artistic: arts and busking still allowed)', () => {
  const ACTIVITIES_AND_WORK: ActionId[] = [
    'reading',
    'videoGames',
    'workout',
    'arts',
    'walk',
    'deskJob',
    'manualLabor',
    'busking',
  ];
  const OTHERS: ActionId[] = ['burger', 'water', 'powerNap', 'bath', 'washHands', 'doctor', 'therapy'];

  it.each(ACTIVITIES_AND_WORK)('%s is refused with a head shake at Hygiene 0', (id) => {
    const s = pet('regular', { hygiene: 0, hunger: 3, energy: 3, health: 3, happiness: 3 });
    expect(actionStatus(s, at(s, 1), id)).toEqual({ kind: 'refused', reason: 'too-dirty' });
    const r = startAction(s, at(s, 1), id);
    expect(r).toMatchObject({ ok: false, reason: 'too-dirty', headShake: true });
    expect(s.action).toBeNull();
  });

  it.each(ACTIVITIES_AND_WORK)('%s is allowed at Hygiene 0.5', (id) => {
    const s = pet('regular', { hygiene: 0.5, hunger: 3, energy: 3 });
    expect(startAction(s, at(s, 1), id).ok).toBe(true);
  });

  it.each(OTHERS)('%s is still allowed at Hygiene 0', (id) => {
    const s = pet('regular', { hygiene: 0, hunger: 3, energy: 3, health: 3, happiness: 3, money: 10 });
    expect(startAction(s, at(s, 1), id).ok).toBe(true);
  });

  it('artistic: arts and busking still work at Hygiene 0, with their usual effects', () => {
    const s = pet('artistic', { hygiene: 0, energy: 3, happiness: 2 });
    expect(completedChanges(performWithRoll(s, at(s, 1), 'arts', 0))).toEqual({ art: 0.5, happiness: 0.5 });
    expect(completedChanges(performWithRoll(s, at(s, 20), 'busking', 0.3))).toEqual({ money: 1 });
    expect(s.stats.hygiene).toBe(0);
  });

  it.each(['reading', 'workout', 'walk', 'deskJob', 'manualLabor'] as ActionId[])(
    'artistic: %s is still refused at Hygiene 0',
    (id) => {
      const s = pet('artistic', { hygiene: 0, hunger: 3, energy: 3 });
      expect(startAction(s, at(s, 1), id)).toMatchObject({ ok: false, reason: 'too-dirty', headShake: true });
    },
  );

  it('artistic video games keep their own refusal reason', () => {
    const s = pet('artistic', { hygiene: 0 });
    expect(actionStatus(s, at(s, 1), 'videoGames')).toEqual({ kind: 'refused', reason: 'not-allowed-for-type' });
  });

  it('a cooldown shows before the dirty refusal', () => {
    const s = pet('regular', { hygiene: 3 });
    perform(s, at(s, 1), 'reading');
    setStats(s, { hygiene: 0 });
    expect(actionStatus(s, s.lastSeenAt, 'reading').kind).toBe('cooldown');
  });

  it('an action already running when Hygiene drops to 0 still completes', () => {
    const s = pet('regular', { hygiene: 0.5, energy: 3 });
    const endsAt = begin(s, at(s, 89), 'reading'); // hygiene decays to 0 at minute 90
    const events = advanceTo(s, endsAt);
    expect(s.stats.hygiene).toBe(0);
    expect(completedChanges(events)).toEqual({ intelligence: 0.5, happiness: 0.5 });
  });
});
