import { describe, expect, it } from 'vitest';
import {
  HOUR_MS,
  MINUTE_MS,
  PET_TYPES,
  actionStatus,
  advanceTo,
  debugSetPetType,
  happinessCap,
  hungerMaxAt,
  startAction,
} from '../../src/sim';
import type { ActionId, PetType } from '../../src/sim';
import { artsChance } from '../../src/sim/actions';
import {
  at,
  begin,
  completedChanges,
  perform,
  performWithRoll,
  pet,
  rollsAtCompletion,
  runTo,
  setStats,
  surviveTo,
  adult,
} from '../helpers';

// Section 6: the type rules that change actions. Overeating for the hyperphagic type is in actions-food.
// Rolls: the action's own roll (arts, walk) first, then the type's extra activity roll (depressive, nerd).
// FAIL rigs an extra activity roll that fails for both types (≥ 15%).
const FAIL = 0.5;

const ACTIVITIES: ActionId[] = ['reading', 'videoGames', 'workout', 'arts', 'walk'];
const WORK: ActionId[] = ['deskJob', 'manualLabor', 'busking'];
/** Rolls drawn by the action itself at completion. */
const OWN_ROLLS: Partial<Record<ActionId, number>> = { videoGames: 1, arts: 1, walk: 1, busking: 1 };

describe('6 Happiness caps', () => {
  it('depressive 3, hyperphagic 4, with their own exempt sources', () => {
    expect(happinessCap('depressive')).toBe(3);
    for (const src of ['therapy', 'walk', 'depressiveRoll'] as const) expect(happinessCap('depressive', src)).toBe(5);
    expect(happinessCap('depressive', 'hungerOverflow')).toBe(3);
    expect(happinessCap('hyperphagic')).toBe(4);
    for (const src of ['therapy', 'hungerOverflow'] as const) expect(happinessCap('hyperphagic', src)).toBe(5);
    expect(happinessCap('hyperphagic', 'walk')).toBe(4);
    expect(happinessCap('hyperphagic', 'depressiveRoll')).toBe(4);
    for (const type of ['regular', 'anorexic', 'nerd', 'active', 'artistic'] as const)
      expect(happinessCap(type)).toBe(5);
  });
});

describe('6 Depressive: Happiness capped at 3, except therapy, walks and the 15% activity roll', () => {
  it('gains stop at 3', () => {
    // Hunger and Hygiene 4: neither reaches the levels that speed up the happiness decay (4.3).
    const s = pet('depressive', { happiness: 2.5, hunger: 4, hygiene: 4 });
    performWithRoll(s, at(s, 1), 'reading', FAIL); // +0.5 → 3
    expect(s.stats.happiness).toBe(3);
    performWithRoll(s, at(s, 30), 'videoGames', [0.5, FAIL]); // +1: no effect at the cap
    expect(s.stats.happiness).toBe(3);
    runTo(s, 260);
    setStats(s, { happiness: 3.5 });
    performWithRoll(s, at(s, 260), 'reading', FAIL); // no effect above the cap; the other effects still apply
    expect(s.stats.happiness).toBe(3.5);
    expect(s.stats.intelligence).toBe(1);
  });

  it('a larger gain is cut at 3', () => {
    const s = pet('depressive', { happiness: 2.5 });
    performWithRoll(s, at(s, 1), 'videoGames', [0, FAIL]); // video games' +1.5 would give 4
    expect(s.stats.happiness).toBe(3);
  });

  it('therapy gives +3 and can go up to 5; above 3 other gains have no effect', () => {
    const s = pet('depressive', { happiness: 1.5, money: 20 });
    expect(completedChanges(perform(s, at(s, 1), 'therapy'))).toEqual({ happiness: 3, money: -7 });
    expect(s.stats.happiness).toBe(4.5);
    performWithRoll(s, at(s, 10), 'videoGames', [0, FAIL]);
    expect(s.stats.happiness).toBe(4.5);

    const t = pet('depressive', { happiness: 4, money: 20 });
    perform(t, at(t, 1), 'therapy');
    expect(t.stats.happiness).toBe(5);
  });

  it('a walk is exempt from the cap', () => {
    const s = pet('depressive', { happiness: 3 });
    expect(completedChanges(performWithRoll(s, at(s, 1), 'walk', [0, FAIL]))).toEqual({ happiness: 1 });
    const t = pet('depressive', { happiness: 4.5 });
    performWithRoll(t, at(t, 1), 'walk', [0, FAIL]);
    expect(t.stats.happiness).toBe(5);
  });

  it.each(ACTIVITIES)('%s: an extra 15% roll gives +0.5 Happiness, exempt from the cap', (id) => {
    const values = { happiness: 3, hunger: 3, hygiene: 3, energy: 3 };
    const own = OWN_ROLLS[id] ? [0.99] : []; // the action's own roll fails
    const hit = pet('depressive', values);
    hit.walkConsolationAt = at(hit, 0); // a failed walk gives nothing of its own (5.6)
    performWithRoll(hit, at(hit, 1), id, [...own, 0.149]);
    expect(hit.stats.happiness).toBe(3.5);
    const miss = pet('depressive', values);
    miss.walkConsolationAt = at(miss, 0);
    performWithRoll(miss, at(miss, 1), id, [...own, 0.15]);
    expect(miss.stats.happiness).toBe(3);
  });

  it('the capped gain comes first, then the exempt roll', () => {
    const s = pet('depressive', { happiness: 2.5 });
    performWithRoll(s, at(s, 1), 'reading', 0); // +0.5 → 3 (cap), then the roll +0.5 → 3.5
    expect(s.stats.happiness).toBe(3.5);
  });

  it("video games' own roll is drawn before the type roll", () => {
    const s = pet('depressive', { happiness: 2 });
    // First roll 0.5: +1 from video games. Second roll 0.149: the 15% roll gives +0.5.
    expect(completedChanges(performWithRoll(s, at(s, 1), 'videoGames', [0.5, 0.149]))).toEqual({ happiness: 1.5 });
  });

  it("the action's own roll is drawn before the type roll", () => {
    const s = pet('depressive', { happiness: 2, art: 4 });
    // First roll 0.149: under arts' 40% at Art 4 → Art. Second roll 0.9: the 15% roll fails.
    expect(completedChanges(performWithRoll(s, at(s, 1), 'arts', [0.149, 0.9]))).toEqual({ art: 0.5 });
    const t = pet('depressive', { happiness: 2, art: 4 });
    expect(completedChanges(performWithRoll(t, at(t, 1), 'arts', [0.9, 0.149]))).toEqual({ happiness: 0.5 });
    // A walk that succeeds (+1) and a type roll that succeeds (+0.5), both exempt.
    const w = pet('depressive', { happiness: 3 });
    expect(completedChanges(performWithRoll(w, at(w, 1), 'walk', [0, 0]))).toEqual({ happiness: 1.5 });
  });

  it('the roll is always drawn, even at Happiness 5', () => {
    const s = pet('depressive', { happiness: 5 });
    expect(rollsAtCompletion(s, at(s, 1), 'reading')).toBe(1);
    expect(rollsAtCompletion(s, at(s, 20), 'walk')).toBe(2);
  });

  it.each(WORK)('%s: no extra roll for work', (id) => {
    const s = pet('depressive', { happiness: 3, energy: 3, hunger: 3 });
    expect(rollsAtCompletion(s, at(s, 1), id)).toBe(OWN_ROLLS[id] ?? 0);
  });

  it('losses still apply', () => {
    const s = pet('depressive', { happiness: 3 });
    s.petType = 'artistic';
    perform(s, at(s, 1), 'deskJob');
    expect(s.stats.happiness).toBe(2);
  });
});

describe('6 Hyperphagic: Happiness capped at 4, except therapy and the hunger overflow', () => {
  it('gains stop at 4', () => {
    const s = pet('hyperphagic', { happiness: 3.5 });
    performWithRoll(s, at(s, 1), 'videoGames', 0); // +1.5 → cut at 4
    expect(s.stats.happiness).toBe(4);
    performWithRoll(s, at(s, 10), 'walk', 0); // walks are capped for this type
    expect(s.stats.happiness).toBe(4);
    setStats(s, { happiness: 4.5 });
    perform(s, s.lastSeenAt, 'reading'); // no effect above the cap
    expect(s.stats.happiness).toBe(4.5);
  });

  it('therapy is exempt', () => {
    const s = pet('hyperphagic', { happiness: 4, money: 20 });
    expect(completedChanges(perform(s, at(s, 1), 'therapy'))).toEqual({ happiness: 1, money: -7 });
    const t = pet('hyperphagic', { happiness: 2.5, money: 20 });
    expect(completedChanges(perform(t, at(t, 1), 'therapy'))).toEqual({ happiness: 2.5, money: -7 });
  });

  it('a meal pushing Hunger above 5 by any amount gives +0.5 Happiness, exempt from the cap', () => {
    const s = pet('hyperphagic', { hunger: 4, happiness: 4, fitness: 2, money: 20 });
    s.unpairedOvereatAt = at(s, 0); // so the overeat is the costly second of a pair (4.2)
    perform(s, at(s, 1), 'burger'); // 7.5: overflow (and overeating)
    expect(s.stats).toMatchObject({ hunger: 5, happiness: 4.5, fitness: 1.5 });

    const small = pet('hyperphagic', { hunger: 4.5, happiness: 4, fitness: 2, money: 20 });
    perform(small, at(small, 1), 'ketchup'); // 5.5: overflow, not overeating; ketchup's −0.5 first
    expect(small.stats).toMatchObject({ hunger: 5, happiness: 4, fitness: 2 });
  });

  it('exactly 5 is not an overflow', () => {
    const s = pet('hyperphagic', { hunger: 3.5, happiness: 3, money: 20 });
    perform(s, at(s, 1), 'salad'); // 6: overflow
    expect(s.stats.happiness).toBe(3.5);
    const t = pet('hyperphagic', { hunger: 2.5, happiness: 3, money: 20 });
    perform(t, at(t, 1), 'salad'); // exactly 5
    expect(t.stats.happiness).toBe(3);
  });

  it("the cake's capped bonus comes first, then the exempt overflow", () => {
    const s = pet('hyperphagic', { hunger: 4, happiness: 3.5, money: 20 });
    perform(s, at(s, 1), 'cake'); // cake +0.5 → 4 (cap), overflow +0.5 → 4.5
    expect(s.stats.happiness).toBe(4.5);
  });

  it('drinks never trigger it', () => {
    for (const id of ['coffee', 'water'] as const) {
      const s = adult('hyperphagic', { hunger: 5, happiness: 3, money: 20 });
      perform(s, at(s, 1), id); // 5.5
      expect(s.stats.happiness).toBe(3);
    }
  });

  it('no extra activity rolls', () => {
    const s = pet('hyperphagic', { happiness: 3 });
    expect(rollsAtCompletion(s, at(s, 1), 'reading')).toBe(0);
  });
});

describe('6 Anorexic: Hunger cannot exceed Happiness, never capped below 2', () => {
  it('the cap is the Happiness, but at least 2', () => {
    const caps = [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5].map((h) => hungerMaxAt('anorexic', h));
    expect(caps).toEqual([2, 2, 2, 2, 2, 2.5, 3, 3.5, 4, 4.5, 5]);
    for (const type of PET_TYPES.filter((t) => t !== 'anorexic')) expect(hungerMaxAt(type, 0)).toBe(5);
  });

  it('a hard cap: a Happiness drop cuts Hunger above the new cap down to it, never below 2', () => {
    const s = pet('anorexic', { hunger: 3 }); // Happiness 3
    setStats(s, { happiness: 2.5 });
    expect(s.stats.hunger).toBe(2.5);
    setStats(s, { happiness: 0 });
    expect(s.stats.hunger).toBe(2);
    setStats(s, { happiness: 4 }); // nothing comes back
    expect(s.stats.hunger).toBe(2);
    setStats(s, { hunger: 5 }); // the debug setter respects it
    expect(s.stats.hunger).toBe(4);

    // Hunger at or below the new cap is untouched; the happiness decay cuts it too.
    const low = pet('anorexic', { hunger: 1 });
    setStats(low, { happiness: 0.5 });
    expect(low.stats.hunger).toBe(1);
    const decay = pet('anorexic', { hunger: 3, energy: 4 });
    surviveTo(decay, 359, { health: 5, hunger: 3, hygiene: 4, energy: 4 });
    expect(decay.stats).toMatchObject({ happiness: 3, hunger: 3 });
    runTo(decay, 360);
    expect(decay.stats).toMatchObject({ happiness: 2.5, hunger: 2.5 });
  });

  it('a debug type change to anorexic cuts Hunger to the new cap', () => {
    const s = pet('regular', { hunger: 5 }); // Happiness 2
    debugSetPetType(s, s.lastSeenAt, 'anorexic');
    expect(s.stats.hunger).toBe(2);
  });

  it('overeating costs no Fitness while the cap is below 5 (Happiness 3, 4.5): the meal is just cut', () => {
    for (const [happiness, after] of [
      [3, { hunger: 2.5, happiness: 2.5 }], // 6 over the cap of 3, then the overflow's −0.5 cuts it to 2.5
      [4.5, { hunger: 4, happiness: 4 }],
    ] as const) {
      const s = pet('anorexic', { happiness, hunger: 2.5, fitness: 2, money: 20 });
      const events = perform(s, at(s, 1), 'burger'); // 6
      expect(s.stats, `Happiness ${happiness}`).toMatchObject({ ...after, fitness: 2 });
      expect(events.some((e) => e.type === 'overate')).toBe(false);
    }
  });

  it('at Happiness 5 the cap is 5: overeating costs 0.5 Fitness, like every type', () => {
    const s = pet('anorexic', { happiness: 5, hunger: 2.5, fitness: 2, money: 20 });
    s.unpairedOvereatAt = at(s, 0); // so the overeat is the costly second of a pair (4.2)
    const events = perform(s, at(s, 1), 'burger'); // 6 ≥ 5 + 1
    expect(events.some((e) => e.type === 'overate')).toBe(true);
    // The overflow's −0.5 Happiness then cuts Hunger to 4.5.
    expect(s.stats).toMatchObject({ fitness: 1.5, happiness: 4.5, hunger: 4.5 });
  });

  it('food is refused when Hunger ≥ Happiness (head shake)', () => {
    const s = adult('anorexic', { hunger: 3 }); // Happiness starts at 3
    expect(s.stats.happiness).toBe(3);
    expect(startAction(s, s.lastSeenAt, 'coffee')).toMatchObject({
      ok: false,
      reason: 'anorexic-hunger',
      headShake: true,
    });
    const t = adult('anorexic', { hunger: 2.5 });
    expect(startAction(t, t.lastSeenAt, 'coffee').ok).toBe(true);
  });

  it('Hunger is clamped to the cap; overflow costs 0.5 Happiness, which cuts Hunger again', () => {
    const s = pet('anorexic', { hunger: 2, fitness: 2, money: 20 });
    perform(s, at(s, 1), 'burger'); // 5.5 > 3: clamped to 3, overflow −0.5, cut to 2.5
    expect(s.stats).toMatchObject({ hunger: 2.5, fitness: 2, happiness: 2.5 });
  });

  it('an overflow after the ketchup: both losses cut Hunger, never below 2', () => {
    const s = pet('anorexic', { hunger: 2, happiness: 2.5, fitness: 2 });
    perform(s, at(s, 1), 'ketchup'); // 3 > 2.5: clamped to 2.5, ketchup −0.5, overflow −0.5
    expect(s.stats).toMatchObject({ hunger: 2, happiness: 1.5, fitness: 2 });
  });

  it('reaching exactly the maximum is not an overflow', () => {
    const s = pet('anorexic', { hunger: 1.5 });
    perform(s, at(s, 1), 'cake'); // exactly 3
    expect(s.stats).toMatchObject({ hunger: 3, happiness: 3.5 });
    const k = pet('anorexic', { hunger: 2, happiness: 3 });
    perform(k, at(k, 1), 'ketchup'); // exactly 3, then the ketchup's −0.5 cuts it to the cap of 2.5
    expect(k.stats).toMatchObject({ hunger: 2.5, happiness: 2.5 });
  });

  it("the cake's own +0.5 Happiness doesn't raise the maximum for that meal", () => {
    const s = pet('anorexic', { hunger: 2, fitness: 2 });
    perform(s, at(s, 1), 'cake'); // 3.5, maximum 3 (not 3.5): overflow, not overeating (< 4)
    expect(s.stats.hunger).toBe(3);
    expect(s.stats.happiness).toBe(3); // cake +0.5, overflow −0.5
    expect(s.stats.fitness).toBe(2);
  });

  it('the overflow is measured against the cap from before the meal, then the hard cap cuts the result', () => {
    const s = pet('anorexic', { hunger: 2.5, happiness: 4, money: 20 });
    perform(s, at(s, 1), 'burger'); // 6 > 4: clamped to 4, then −0.5 Happiness cuts it to 3.5
    expect(s.stats).toMatchObject({ hunger: 3.5, happiness: 3.5 });
  });

  it('drinks never trigger it (they can only reach the maximum)', () => {
    const s = adult('anorexic', { hunger: 2.5, happiness: 3, money: 20 });
    perform(s, at(s, 1), 'coffee'); // exactly 3
    expect(s.stats).toMatchObject({ hunger: 3, happiness: 3 });
  });

  it('no extra activity rolls', () => {
    const s = pet('anorexic', { happiness: 3 });
    expect(rollsAtCompletion(s, at(s, 1), 'reading')).toBe(0);
  });
});

describe('6 Nerd', () => {
  for (const [id, min, cooldownH] of [
    ['reading', 17, 4],
    ['videoGames', 11, 1.5],
    ['workout', 15, 6],
    ['arts', 13, 2],
    ['walk', 8, 1],
  ] as const) {
    it(`${id}: 5 min longer (${min} min), cooldown unchanged (${cooldownH} h)`, () => {
      const s = pet('nerd', { hunger: 3, hygiene: 3, energy: 3 });
      const endsAt = begin(s, at(s, 1), id);
      expect(endsAt - at(s, 1)).toBe(min * MINUTE_MS);
      advanceTo(s, endsAt);
      expect(s.cooldownUntil[id]).toBe(endsAt + cooldownH * HOUR_MS);
    });
  }

  it.each(['deskJob', 'manualLabor', 'busking', 'doctor', 'powerNap'] as ActionId[])('%s: duration unchanged', (id) => {
    const s = pet('nerd', { energy: 2, money: 10 });
    const n = begin(s, at(s, 1), id) - at(s, 1);
    const r = pet('regular', { energy: 2, money: 10 });
    expect(n).toBe(begin(r, at(r, 1), id) - at(r, 1));
  });

  it('video games: its own roll, 10% +2 Happiness, 60% +1.5, 30% +1; no Intelligence of their own', () => {
    for (const [roll, happiness] of [
      [0, 2],
      [0.099, 2],
      [0.1, 1.5],
      [0.699, 1.5],
      [0.7, 1],
      [0.999, 1],
    ] as const) {
      const s = pet('nerd', { happiness: 2 });
      const c = completedChanges(performWithRoll(s, at(s, 1), 'videoGames', [roll, FAIL]));
      expect(c, `roll ${roll}`).toEqual({ happiness });
    }
  });

  it.each(ACTIVITIES)('%s: an extra 10% roll gives +0.5 Intelligence', (id) => {
    const values = { happiness: 3, hunger: 3, hygiene: 3, energy: 3 };
    const own = OWN_ROLLS[id] ? [0.99] : [];
    const hit = pet('nerd', values);
    performWithRoll(hit, at(hit, 1), id, [...own, 0.099]);
    const miss = pet('nerd', values);
    performWithRoll(miss, at(miss, 1), id, [...own, 0.1]);
    expect(hit.stats.intelligence - miss.stats.intelligence).toBe(0.5);
  });

  it('reading can give +1 Intelligence (its own +0.5 and the roll)', () => {
    const s = pet('nerd');
    expect(completedChanges(performWithRoll(s, at(s, 1), 'reading', 0))).toEqual({ intelligence: 1, happiness: 0.5 });
  });

  it('the Intelligence roll is drawn even at Intelligence 5, which stays at 5', () => {
    const s = pet('nerd', { intelligence: 5 });
    expect(rollsAtCompletion(s, at(s, 1), 'videoGames')).toBe(2); // the video-game roll, then the nerd's
    expect(s.stats.intelligence).toBe(5);
  });

  it.each(WORK)('%s: no extra roll for work', (id) => {
    const s = pet('nerd', { energy: 3, hunger: 3 });
    expect(rollsAtCompletion(s, at(s, 1), id)).toBe(OWN_ROLLS[id] ?? 0);
  });

  it('arts follow the base rule (40% roll for Art at Art 4, no Energy), then the Intelligence roll', () => {
    const s = pet('nerd', { art: 4 });
    expect(completedChanges(performWithRoll(s, at(s, 1), 'arts', [0.399, FAIL]))).toEqual({ art: 0.5 });
    const t = pet('nerd', { art: 4 });
    expect(completedChanges(performWithRoll(t, at(t, 1), 'arts', [0.4, FAIL]))).toEqual({});
    // The Art roll comes first, then the Intelligence roll.
    const u = pet('nerd', { art: 4 });
    expect(completedChanges(performWithRoll(u, at(u, 1), 'arts', [0.4, 0.05]))).toEqual({ intelligence: 0.5 });
  });

  describe('walk: one roll r, three outcomes', () => {
    // Hunger at 4: p = 40%. +1 below 40%, −0.5 in [40%, 70%), the failed walk's +0.5 from 70%.
    for (const [roll, change] of [
      [0, 1],
      [0.398, 1],
      [0.4, -0.5],
      [0.698, -0.5],
      [0.7, 0.5],
      [0.999, 0.5],
    ] as const) {
      it(`roll ${roll}: ${change}`, () => {
        const s = pet('nerd', { hunger: 4, happiness: 3, hygiene: 2 });
        expect(completedChanges(performWithRoll(s, at(s, 1), 'walk', [roll, FAIL])).happiness).toBe(change);
      });
    }

    it("the bad walk doesn't use up the failed walk's +0.5, and costs 0.5 whether or not it is available", () => {
      const s = pet('nerd', { hunger: 4, happiness: 3 });
      performWithRoll(s, at(s, 1), 'walk', [0.5, FAIL]);
      expect(s.stats.happiness).toBe(2.5);
      expect(s.walkConsolationAt).toBeNull();
      const t = pet('nerd', { hunger: 4, happiness: 3 });
      t.walkConsolationAt = at(t, 0);
      performWithRoll(t, at(t, 1), 'walk', [0.5, FAIL]);
      expect(t.stats.happiness).toBe(2.5);
      // Outside the bad band, nothing within the 3 h.
      const u = pet('nerd', { hunger: 4, happiness: 3 });
      u.walkConsolationAt = at(u, 0);
      expect(completedChanges(performWithRoll(u, at(u, 1), 'walk', [0.9, FAIL]))).toEqual({});
    });

    it('the bands follow p: at p = 30% the loss band is [30%, 60%)', () => {
      const s = pet('nerd', { happiness: 3 });
      expect(completedChanges(performWithRoll(s, at(s, 1), 'walk', [0.3005, FAIL]))).toEqual({ happiness: -0.5 });
      const t = pet('nerd', { happiness: 3 });
      expect(completedChanges(performWithRoll(t, at(t, 1), 'walk', [0.6005, FAIL]))).toEqual({ happiness: 0.5 });
    });

    it('the bands follow the low-Happiness bonus: at Happiness 1, p = 50%, the loss band is [50%, 80%)', () => {
      for (const [roll, change] of [
        [0.498, 1],
        [0.5005, -0.5],
        [0.8005, 0.5],
      ] as const) {
        const s = pet('nerd', { happiness: 1 });
        expect(completedChanges(performWithRoll(s, at(s, 1), 'walk', [roll, FAIL])).happiness ?? 0).toBe(change);
      }
    });

    it('at Happiness 0, p = 100%: always +1, never the loss', () => {
      const s = pet('nerd', { happiness: 0 });
      performWithRoll(s, at(s, 0), 'walk', [0.999, FAIL]);
      expect(s.stats.happiness).toBe(1);
    });
  });

  it('manual labor costs −0.5 Happiness', () => {
    const s = pet('nerd', { energy: 3, hygiene: 4 });
    expect(completedChanges(perform(s, at(s, 1), 'manualLabor'))).toEqual({
      money: 1,
      energy: -1,
      hunger: -0.5,
      hygiene: -2.5,
      happiness: -0.5,
    });
  });
});

describe('6 Active', () => {
  it('working out takes 3 min and gives +0.5 Happiness', () => {
    const s = pet('active', { hunger: 3, hygiene: 3 });
    const endsAt = begin(s, at(s, 1), 'workout');
    expect(endsAt - at(s, 1)).toBe(3 * MINUTE_MS);
    expect(completedChanges(advanceTo(s, endsAt))).toEqual({
      fitness: 0.5,
      energy: -0.5,
      hunger: -1,
      hygiene: -2,
      happiness: 0.5,
    });
    expect(s.cooldownUntil.workout).toBe(endsAt + 6 * HOUR_MS);
  });

  it('its workout costs: no Energy from Fitness 1, −2.5 Hygiene from 1 to 2.5, −1.5 Hunger from 3, −0.5 at 5', () => {
    for (const [fitness, energy, hunger, hygiene] of [
      [0, -0.5, -1, -2],
      [0.5, -0.5, -1, -2], // ends at Fitness 1
      [1, 0, -1, -2.5],
      [2.5, 0, -1, -2.5], // ends at Fitness 3
      [3, 0, -1.5, -2],
      [4.5, 0, -1.5, -2], // ends at Fitness 5
      [5, 0, -0.5, -2],
    ] as const) {
      const s = pet('active', { fitness, hunger: 3, hygiene: 3 });
      const c = completedChanges(perform(s, at(s, 1), 'workout'));
      expect(c.energy ?? 0, `Fitness ${fitness}`).toBe(energy);
      expect(c, `Fitness ${fitness}`).toMatchObject({ hunger, hygiene });
    }
  });

  it.each(['reading', 'videoGames', 'arts'] as ActionId[])('%s is refused at Energy > 3 (head shake)', (id) => {
    const s = pet('active', { energy: 3.5 });
    expect(actionStatus(s, at(s, 1), id)).toEqual({ kind: 'refused', reason: 'too-energetic' });
    expect(startAction(s, at(s, 1), id)).toMatchObject({ ok: false, reason: 'too-energetic', headShake: true });
    const calm = pet('active', { energy: 3 });
    expect(startAction(calm, at(calm, 1), id).ok).toBe(true);
  });

  it.each(['workout', 'walk', 'deskJob', 'manualLabor', 'busking'] as ActionId[])('%s is allowed at Energy 5', (id) => {
    const s = pet('active', { energy: 5, hunger: 3, hygiene: 3 });
    expect(startAction(s, at(s, 1), id).ok).toBe(true);
  });

  it('the energy is checked at the start only', () => {
    const s = pet('active', { energy: 3 });
    begin(s, at(s, 1), 'reading');
    setStats(s, { energy: 5 });
    expect(completedChanges(advanceTo(s, at(s, 13)))).toEqual({ intelligence: 0.5, happiness: 0.5 });
  });

  it('a cooldown shows first, then too-energetic, then too-dirty', () => {
    const s = pet('active', { energy: 3 });
    perform(s, at(s, 1), 'reading');
    setStats(s, { energy: 4, hygiene: 0 });
    expect(actionStatus(s, s.lastSeenAt, 'reading').kind).toBe('cooldown');
    expect(actionStatus(s, s.lastSeenAt, 'arts')).toEqual({ kind: 'refused', reason: 'too-energetic' });
    setStats(s, { energy: 3 });
    expect(actionStatus(s, s.lastSeenAt, 'arts')).toEqual({ kind: 'refused', reason: 'too-dirty' });
  });

  it('other types are not refused when energetic', () => {
    for (const type of ['regular', 'nerd', 'depressive'] as PetType[]) {
      const s = pet(type, { energy: 5 });
      expect(startAction(s, at(s, 1), 'reading').ok).toBe(true);
    }
  });

  it('can walk, with the base rule and no extra roll', () => {
    const s = pet('active', { energy: 5, happiness: 2 });
    expect(completedChanges(performWithRoll(s, at(s, 1), 'walk', 0.299))).toEqual({ happiness: 1 });
    expect(rollsAtCompletion(s, s.lastSeenAt, 'workout')).toBe(0);
  });

  it('manual labor costs the same as for the other types (no perk)', () => {
    const s = pet('active', { hygiene: 4 });
    expect(completedChanges(perform(s, at(s, 1), 'manualLabor'))).toEqual({
      money: 1,
      energy: -1,
      hunger: -0.5,
      hygiene: -2.5,
    });
    const fit = pet('active', { fitness: 4, hygiene: 4 });
    expect(completedChanges(perform(fit, at(fit, 1), 'manualLabor'))).toEqual({
      money: 2,
      hunger: -0.5,
      hygiene: -2.5,
    });
  });
});

describe('6 Artistic', () => {
  it('arts: 15 min, 1.5 h cooldown, no Energy cost; at Art 4 a roll under 60% gives +0.5 Art and Happiness', () => {
    const s = pet('artistic', { art: 4 });
    const events = performWithRoll(s, at(s, 1), 'arts', 0.599);
    const endsAt = at(s, 1) + 15 * MINUTE_MS;
    expect(events).toContainEqual(expect.objectContaining({ type: 'actionCompleted', at: endsAt }));
    expect(completedChanges(events)).toEqual({ art: 0.5, happiness: 0.5 });
    expect(s.cooldownUntil.arts).toBe(endsAt + 90 * MINUTE_MS);
  });

  it('arts: a failed roll gives neither Art nor Happiness (no coins, no Intelligence)', () => {
    const s = pet('artistic', { art: 4 });
    expect(completedChanges(performWithRoll(s, at(s, 1), 'arts', 0.6))).toEqual({});
  });

  it('arts at Art 4: about 60% of the time, always Art and Happiness together, one roll', () => {
    let both = 0;
    const N = 1000;
    for (let seed = 1; seed <= N; seed++) {
      const s = pet('artistic', { happiness: 3, art: 4 });
      s.rng = seed;
      const c = completedChanges(perform(s, at(s, 1), 'arts'));
      if (c.art) both++;
      expect(c).toEqual(c.art ? { art: 0.5, happiness: 0.5 } : {});
    }
    expect(both / N).toBeGreaterThan(0.56);
    expect(both / N).toBeLessThan(0.64);
    const s = pet('artistic', { happiness: 3 });
    expect(rollsAtCompletion(s, at(s, 1), 'arts')).toBe(1);
  });

  it('arts at Art 5: a successful roll still gives the Happiness', () => {
    const s = pet('artistic', { art: 5 });
    expect(completedChanges(performWithRoll(s, at(s, 1), 'arts', 0))).toEqual({ happiness: 0.5 });
  });

  it('arts chance: the base table + 20 points, at most 100%', () => {
    const levels = Array.from({ length: 11 }, (_, i) => i / 2);
    expect(levels.map((art) => artsChance('artistic', art))).toEqual([100, 100, 100, 90, 80, 75, 70, 65, 60, 55, 55]);
    const s = pet('artistic', { art: 5, happiness: 3 });
    expect(completedChanges(performWithRoll(s, at(s, 1), 'arts', 0.549))).toEqual({ happiness: 0.5 });
    const t = pet('artistic', { art: 5, happiness: 3 });
    expect(completedChanges(performWithRoll(t, at(t, 1), 'arts', 0.55))).toEqual({});
    const u = pet('artistic', { art: 1, happiness: 3 });
    expect(completedChanges(performWithRoll(u, at(u, 1), 'arts', 0.999))).toEqual({ art: 0.5, happiness: 0.5 });
  });

  it('desk job and manual labor cost −1 Happiness', () => {
    const s = pet('artistic', { happiness: 3 });
    expect(completedChanges(perform(s, at(s, 1), 'deskJob'))).toEqual({
      money: 2,
      energy: -0.5,
      hygiene: -1.5,
      happiness: -1,
    });
    const t = pet('artistic', { happiness: 3, energy: 3, hygiene: 4 });
    expect(completedChanges(perform(t, at(t, 1), 'manualLabor'))).toEqual({
      money: 1,
      energy: -1,
      hunger: -0.5,
      hygiene: -2.5,
      happiness: -1,
    });
  });

  it("can't play video games (head shake)", () => {
    const s = pet('artistic');
    expect(startAction(s, s.lastSeenAt, 'videoGames')).toMatchObject({
      ok: false,
      reason: 'not-allowed-for-type',
      headShake: true,
    });
  });
});

describe('6 Types without action changes', () => {
  it('regular and hyperphagic (below its cap): same results as the base rules', () => {
    for (const type of ['regular', 'hyperphagic'] as const) {
      const s = pet(type, { happiness: 3 });
      expect(completedChanges(performWithRoll(s, at(s, 1), 'videoGames', 0.5))).toEqual({ happiness: 1 });
      expect(completedChanges(performWithRoll(s, at(s, 10), 'arts', 0))).toEqual({ art: 0.5 });
    }
  });

  it('depressive, anorexic, active: arts follow the base rule (no Happiness)', () => {
    for (const type of ['depressive', 'anorexic', 'active'] as const) {
      const s = pet(type, { happiness: 2 });
      expect(completedChanges(performWithRoll(s, at(s, 1), 'arts', [0, FAIL]))).toEqual({ art: 0.5 });
    }
  });

  it('only the depressive and nerd types draw an extra roll after activities', () => {
    for (const type of ['regular', 'anorexic', 'hyperphagic', 'active', 'artistic'] as PetType[]) {
      const s = pet(type, { happiness: 3, energy: 3 });
      expect(rollsAtCompletion(s, at(s, 1), 'reading'), type).toBe(0);
      expect(rollsAtCompletion(s, at(s, 20), 'walk'), type).toBe(1);
    }
  });
});
