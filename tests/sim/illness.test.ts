import { describe, expect, it } from 'vitest';
import {
  ADULT_FROM_AGE,
  HOUR_MS,
  ILLNESS_STATS,
  MINUTE_MS,
  actionStatus,
  advanceTo,
  cancelAction,
  debugCure,
  debugFallIll,
  debugNewEgg,
  debugSetField,
  debugSneeze,
  lifespanYears,
  setAway,
  startAction,
  timerInfo,
  TIMER_UNITS,
  wakeUp,
} from '../../src/sim';
import type { ActionId, DebugField, GameState, IllnessStat, PetType, SimEvent } from '../../src/sim';
import { happinessKeepsAlive, illnessChance, strike } from '../../src/sim/illness';
import { syncConditionalTimers } from '../../src/sim/timers';
import {
  adult,
  begin,
  completedChanges,
  drawsBetween,
  perform,
  pet,
  petWithCakes,
  rigNextRoll,
  setStats,
} from '../helpers';

type Values = Partial<Record<DebugField, number>>;

/** An adult with these stats (all four at 5 by default), struck by the illness on `stat`. */
function struck(stat: IllnessStat, values: Values = {}, type: PetType = 'regular'): GameState {
  const s = adult(type, { health: 5, happiness: 5, hunger: 5, hygiene: 5, energy: 5, ...values });
  strike(s, s.lastSeenAt, [], stat);
  syncConditionalTimers(s);
  return s;
}

/** An adult already ill on `stat`, with exactly these stats (the strike's losses are not applied). */
function ill(stat: IllnessStat, values: Values = {}, type: PetType = 'regular'): GameState {
  const s = adult(type, { money: 50, happiness: 3, hunger: 3, hygiene: 3, energy: 2.5, health: 3 });
  s.ill = stat;
  setStats(s, values);
  return s;
}

const fell = (events: SimEvent[]) => events.find((e) => e.type === 'fellIll')!;
const illStats = (s: GameState) => ILLNESS_STATS.map((k) => s.stats[k]);

describe('4.10 The illness strikes', () => {
  it('−1 Health, −2 in the main stat, −0.5 in two of the three others', () => {
    const s = struck('hunger');
    expect(s.ill).toBe('hunger');
    expect(s.stats.health).toBe(4);
    expect(s.stats.hunger).toBe(3);
    expect([s.stats.happiness, s.stats.hygiene, s.stats.energy].sort()).toEqual([4.5, 4.5, 5]);
  });

  it('says what it hit', () => {
    const s = adult('regular', { health: 5, happiness: 5, hunger: 5, hygiene: 5, energy: 5 });
    const events: SimEvent[] = [];
    strike(s, 1234, events, 'energy');
    const e = fell(events);
    expect(e).toMatchObject({ type: 'fellIll', at: 1234, stat: 'energy' });
    if (e.type !== 'fellIll') throw new Error();
    expect(e.others).toHaveLength(2);
    for (const k of e.others) expect(s.stats[k]).toBe(4.5);
  });

  it('a main stat at 3.5 goes to 1.5, and can climb back to 3, not above', () => {
    const s = struck('hygiene', { hygiene: 3.5 });
    expect(s.stats.hygiene).toBe(1.5);
    perform(s, s.lastSeenAt, 'bath');
    expect(s.stats.hygiene).toBe(3);
  });

  it('never takes Health below 0.5', () => {
    expect(struck('hunger', { health: 1.5 }).stats.health).toBe(0.5);
    expect(struck('hunger', { health: 1 }).stats.health).toBe(0.5);
    expect(struck('hunger', { health: 0.5 }).stats.health).toBe(0.5);
  });

  it('stops at 0 without overflowing: Hunger 0 costs neither Energy nor Health', () => {
    // Happiness and Hygiene at 0 and Energy at its floor, so nothing else can move.
    const s = struck('hunger', { hunger: 0, hygiene: 0, energy: 0.5, happiness: 0, health: 3 });
    expect(s.stats).toMatchObject({ hunger: 0, hygiene: 0, energy: 0.5, happiness: 0, health: 2 });
  });

  it('leaves at least 0.5 Energy, so it never makes the pet collapse', () => {
    const s = struck('energy', { energy: 1 });
    expect(s.stats.energy).toBe(0.5);
    expect(s.pendingCollapse).toBe(false);
    const asleep = adult('regular', { health: 5 });
    setStats(asleep, { energy: 0 });
    asleep.pendingCollapse = false;
    strike(asleep, asleep.lastSeenAt, [], 'energy');
    expect(asleep.stats.energy).toBe(0);
    expect(asleep.pendingCollapse).toBe(false);
  });

  it('picks the main stat among those above 3, and every pair of others comes up', () => {
    const mains = new Set<string>();
    const pairs = new Set<string>();
    for (let seed = 1; seed <= 200; seed++) {
      const s = adult('regular', { health: 5, happiness: 5, hunger: 3, hygiene: 5, energy: 5 });
      s.rng = seed * 7919;
      const events: SimEvent[] = [];
      strike(s, 0, events);
      const e = fell(events);
      if (e.type !== 'fellIll') throw new Error();
      mains.add(e.stat);
      pairs.add([...e.others].sort().join());
    }
    expect([...mains].sort()).toEqual(['energy', 'happiness', 'hygiene']);
    expect(pairs.size).toBe(6);
  });

  it('picks among all four when none is above 3', () => {
    const mains = new Set<string>();
    for (let seed = 1; seed <= 200; seed++) {
      const s = adult('regular', { health: 5, happiness: 3, hunger: 3, hygiene: 2, energy: 1 });
      s.rng = seed * 7919;
      strike(s, 0, []);
      mains.add(s.ill!);
    }
    expect(mains.size).toBe(4);
  });

  it('draws the main stat, then which of the others is spared', () => {
    const s = adult('regular', { health: 5, happiness: 5, hunger: 5, hygiene: 5, energy: 5 });
    const before = s.rng;
    strike(s, 0, []);
    expect(drawsBetween(before, s.rng)).toBe(2);
  });
});

describe('4.10 The illness spares the Happiness that keeps an old pet alive', () => {
  /** An old pet with all three bonuses, or only the Happiness one. */
  const old = (age: number, bonuses: 'all' | 'happiness', happiness = 4): GameState => {
    const trained = bonuses === 'all' ? { fitness: 5, intelligence: 5 } : {};
    return pet('regular', { age, health: 5, happiness, hunger: 5, hygiene: 5, energy: 5, ...trained });
  };
  /** Over many seeds, whether the strike ever touches the Happiness, and how much is drawn. */
  const hitsHappiness = (make: () => GameState): boolean => {
    let hit = false;
    for (let seed = 1; seed <= 100; seed++) {
      const s = make();
      s.rng = seed * 7919;
      const { happiness } = s.stats;
      strike(s, 0, []);
      if (s.stats.happiness !== happiness) hit = true;
    }
    return hit;
  };

  it('while the bonus is all that keeps the pet alive: from 84 with all three, from 60 with only this one', () => {
    expect(lifespanYears(old(84, 'all'))).toBe(96);
    expect(hitsHappiness(() => old(84, 'all'))).toBe(false);
    expect(hitsHappiness(() => old(60, 'happiness'))).toBe(false);
  });

  it('not before, nor below Happiness 4', () => {
    expect(hitsHappiness(() => old(83, 'all'))).toBe(true);
    expect(hitsHappiness(() => old(84, 'all', 3.5))).toBe(true);
    expect(hitsHappiness(() => old(59, 'happiness'))).toBe(true);
    expect(happinessKeepsAlive(old(83, 'all'))).toBe(false);
    expect(happinessKeepsAlive(old(84, 'all'))).toBe(true);
  });

  it('the three other stats are then hit: only one number is drawn', () => {
    const s = old(84, 'all');
    const before = s.rng;
    strike(s, 0, []);
    expect(drawsBetween(before, s.rng)).toBe(1);
    expect([s.stats.hunger, s.stats.hygiene, s.stats.energy].sort()).toEqual([3, 4.5, 4.5]);
  });

  it('so the strike never schedules a natural death', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const s = old(84, 'all');
      s.rng = seed * 7919;
      strike(s, s.lastSeenAt, []);
      advanceTo(s, s.lastSeenAt + MINUTE_MS);
      expect(s.naturalDeathAtMinute).toBeNull();
    }
  });
});

describe('4.10 While ill, the struck stat can’t go above 3', () => {
  const cases: [IllnessStat, ActionId, Values][] = [
    ['hunger', 'burger', { hunger: 2.5 }],
    ['energy', 'spa', { energy: 2.5 }],
    ['energy', 'powerNap', { energy: 2.5 }],
    ['happiness', 'therapy', { happiness: 2.5 }],
    ['happiness', 'drinks', { happiness: 2.5 }],
    ['hygiene', 'bath', { hygiene: 0.5 }],
  ];
  it.each(cases)('%s, whatever raises it: %s', (stat, action, values) => {
    const s = ill(stat, values);
    perform(s, s.lastSeenAt, action);
    expect(s.stats[stat]).toBe(3);
  });

  it('the cap goes at the cure, and nothing comes back', () => {
    const s = ill('hygiene', { hygiene: 3 });
    perform(s, s.lastSeenAt, 'doctor');
    expect(s.ill).toBeNull();
    expect(s.stats.hygiene).toBe(3.5); // the visit's own +0.5
    perform(s, s.lastSeenAt, 'bath');
    expect(s.stats.hygiene).toBe(5);
  });

  it('a lower cap still wins, and doesn’t lose the 2 points too', () => {
    const sadEnergy = ill('energy', { happiness: 0 });
    setStats(sadEnergy, { energy: 5 });
    expect(sadEnergy.stats.energy).toBe(3);
    const anorexic = ill('hunger', { happiness: 2 }, 'anorexic');
    setStats(anorexic, { hunger: 5 });
    expect(anorexic.stats.hunger).toBe(2);
    setStats(anorexic, { happiness: 5, hunger: 5 });
    expect(anorexic.stats.hunger).toBe(3);
  });

  it('at the capped Hunger, meals are refused, the restaurant included, and drinks are not', () => {
    const s = ill('hunger', { hunger: 3 });
    for (const id of ['burger', 'salad', 'ketchup', 'restaurant'] as const) {
      expect(startAction(s, s.lastSeenAt, id), id).toMatchObject({ ok: false, reason: 'ill-capped', headShake: true });
    }
    expect(actionStatus(s, s.lastSeenAt, 'water')).toEqual({ kind: 'available' });
    setStats(s, { hunger: 2.5 });
    expect(actionStatus(s, s.lastSeenAt, 'burger')).toEqual({ kind: 'available' });
    const other = ill('energy', { hunger: 4 });
    expect(actionStatus(other, other.lastSeenAt, 'burger')).toEqual({ kind: 'available' });
  });

  it('at the capped Happiness, therapy is refused, so no coins are wasted', () => {
    const s = ill('happiness', { happiness: 3 });
    expect(startAction(s, s.lastSeenAt, 'therapy')).toMatchObject({ reason: 'ill-capped', headShake: true });
    setStats(s, { happiness: 2.5 });
    expect(actionStatus(s, s.lastSeenAt, 'therapy')).toEqual({ kind: 'available' });
  });

  it('meals are still measured against the usual maximum: no overeat, no overflow for the types', () => {
    for (const type of ['regular', 'hyperphagic', 'anorexic'] as const) {
      const s = ill('hunger', { hunger: 1.5, happiness: 5 }, type);
      const events = perform(s, s.lastSeenAt, 'burger');
      expect(s.stats.hunger, type).toBe(3);
      expect(s.stats.happiness, type).toBe(5);
      expect(events.some((e) => e.type === 'overate')).toBe(false);
    }
  });

  it('the restaurant always goes over the usual maximum, so the types feel it', () => {
    const s = ill('hunger', { hunger: 1.5, happiness: 3 }, 'hyperphagic');
    expect(completedChanges(perform(s, s.lastSeenAt, 'restaurant'))).toMatchObject({ hunger: 1.5, happiness: 1.5 });
  });

  it('asleep at the capped Energy, the pet wakes up by itself 3 to 5 h later', () => {
    const s = ill('energy', { energy: 2.5, happiness: 5, hunger: 5 });
    s.inBed = true;
    syncConditionalTimers(s);
    const start = s.lastSeenAt;
    advanceTo(s, start + 45 * MINUTE_MS); // +0.5: at the cap
    expect(s.stats.energy).toBe(3);
    advanceTo(s, start + (45 + 179) * MINUTE_MS);
    expect(s.inBed).toBe(true);
    advanceTo(s, start + (45 + 301) * MINUTE_MS);
    expect(s.inBed).toBe(false);
  });

  it('waking a tired pet still costs Happiness, and one at its cap doesn’t', () => {
    for (const [energy, happiness] of [
      [2, 2.5],
      [3, 3],
    ] as const) {
      const s = ill('energy', { energy });
      s.inBed = true;
      wakeUp(s, s.lastSeenAt);
      expect(s.stats.happiness).toBe(happiness);
    }
  });
});

describe('4.10 The illness costs Health', () => {
  const steady = (s: GameState) => {
    // Refilled every 30 min, so that nothing but the illness and the regen moves Health.
    const start = s.lastSeenAt;
    return (hours: number) => {
      while (s.lastSeenAt < start + hours * HOUR_MS) {
        setStats(s, { hunger: 4, happiness: 4, hygiene: 4, energy: 4 });
        advanceTo(s, s.lastSeenAt + 30 * MINUTE_MS);
      }
      return s.stats.health;
    };
  };

  it('−0.5 every 4 h, with no passive regen', () => {
    const s = ill('energy', { health: 4 });
    const health = steady(s);
    expect(timerInfo(s, 'illnessLoss')).toMatchObject({ periodMin: 240 });
    expect(health(3.5)).toBe(4);
    expect(health(4)).toBe(3.5);
    expect(health(8)).toBe(3);
    const healthy = adult('regular', { health: 3 });
    expect(steady(healthy)(4)).toBe(5);
  });

  it('also under the vitamins’ protection', () => {
    const s = ill('energy', { health: 4 });
    perform(s, s.lastSeenAt, 'vitamins');
    expect(s.stats.health).toBe(5);
    expect(s.ill).toBe('energy');
    expect(steady(s)(4)).toBe(4.5);
  });

  it('the salad still heals, and doesn’t cure', () => {
    const s = ill('energy', { hunger: 1, health: 2 });
    expect(completedChanges(perform(s, s.lastSeenAt, 'salad')).health).toBe(0.5);
    expect(s.ill).toBe('energy');
  });

  it('at Health 0.5, the pet dies 4 h later', () => {
    const s = ill('energy', { health: 0.5 });
    const health = steady(s);
    health(3.5);
    expect(s.phase).toBe('alive');
    advanceTo(s, s.lastSeenAt + 30 * MINUTE_MS);
    expect(s.phase).toBe('dead');
  });
});

describe('5.7 The cure', () => {
  it('at Health 5, the doctor and the hospital refuse a healthy pet and accept an ill one', () => {
    const healthy = adult('regular', { health: 5, money: 50 });
    const sick = ill('energy', { health: 5 });
    for (const id of ['doctor', 'hospital'] as const) {
      expect(actionStatus(healthy, healthy.lastSeenAt, id)).toEqual({ kind: 'refused', reason: 'health-full' });
      expect(actionStatus(sick, sick.lastSeenAt, id)).toEqual({ kind: 'available' });
    }
  });

  it('a waiting doctor gets its turn with an ill pet at Health 5', () => {
    const s = ill('energy', { health: 5 });
    begin(s, s.lastSeenAt, 'reading');
    expect(startAction(s, s.lastSeenAt, 'doctor').ok).toBe(true);
    advanceTo(s, s.action!.endsAt);
    expect(s.action?.id).toBe('doctor');
  });

  it.each(['doctor', 'hospital'] as const)('a completed visit cures, %s: immune for 6 h, then its Health', (id) => {
    const s = ill('energy', { health: 2 });
    const events = perform(s, s.lastSeenAt, id);
    const end = s.lastSeenAt;
    expect(s.ill).toBeNull();
    expect(s.immuneUntil).toBe(end + 6 * HOUR_MS);
    expect(s.timers.illnessLoss).toBeNull();
    expect(events).toContainEqual({ type: 'cured', at: end, by: id });
    expect(completedChanges(events).health).toBe(id === 'doctor' ? 2.5 : 1);
  });

  it('the cure comes first, so the capped stat gains too', () => {
    const s = ill('hunger', { hunger: 5, health: 2 }); // cut to 3 by the illness
    begin(s, s.lastSeenAt, 'doctor');
    setStats(s, { hunger: 3 });
    advanceTo(s, s.action!.endsAt);
    expect(s.stats.hunger).toBe(3.5);
  });

  it('a cancelled visit doesn’t cure', () => {
    const s = ill('energy');
    begin(s, s.lastSeenAt, 'doctor');
    cancelAction(s, s.lastSeenAt + MINUTE_MS);
    expect(s.ill).toBe('energy');
    expect(s.immuneUntil).toBeNull();
  });

  it('a healthy patient gets no immunity', () => {
    for (const id of ['doctor', 'hospital'] as const) {
      const s = adult('regular', { health: 2, money: 50 });
      const events = perform(s, s.lastSeenAt, id);
      expect(s.immuneUntil).toBeNull();
      expect(events.some((e) => e.type === 'cured')).toBe(false);
    }
  });
});

describe('8.4 A new pet starts healthy', () => {
  it('not ill, sneezing or immune', () => {
    const s = ill('energy');
    s.immuneUntil = s.lastSeenAt + 1;
    s.sneezing = { strikesAt: s.lastSeenAt + HOUR_MS, seen: true };
    debugNewEgg(s, s.lastSeenAt);
    expect(s).toMatchObject({ ill: null, immuneUntil: null, sneezing: null });
  });
});

describe('Debug tools', () => {
  it('make the pet fall ill on a chosen stat, and healthy again with no immunity', () => {
    const s = petWithCakes('regular', 1, { age: ADULT_FROM_AGE, health: 5, hygiene: 5 });
    expect(fell(debugFallIll(s, s.lastSeenAt, 'hygiene'))).toMatchObject({ stat: 'hygiene' });
    expect(s.stats.hygiene).toBe(3);
    expect(s.timers.illnessLoss).toBe(0);
    debugSetField(s, s.lastSeenAt, 'hygiene', 5);
    expect(s.stats.hygiene).toBe(3);
    debugCure(s, s.lastSeenAt);
    expect(s).toMatchObject({ ill: null, immuneUntil: null });
    expect(s.timers.illnessLoss).toBeNull();
    expect(illStats(s)).toHaveLength(4);
  });

  it('leave an egg alone', () => {
    const s = petWithCakes('regular', 1, { age: ADULT_FROM_AGE });
    debugNewEgg(s, s.lastSeenAt);
    expect(debugFallIll(s, s.lastSeenAt, 'hygiene')).toEqual([]);
    expect(s.ill).toBeNull();
  });
});

const WELL: Values = { health: 5, happiness: 5, hunger: 5, hygiene: 5, energy: 5 };

/** Run `minutes`, putting these stats back every 10 min, so that they never drift. */
function hold(s: GameState, minutes: number, values: Values = WELL): SimEvent[] {
  const events: SimEvent[] = [];
  const end = s.lastSeenAt + minutes * MINUTE_MS;
  while (s.lastSeenAt < end && s.phase === 'alive') {
    setStats(s, values);
    events.push(...advanceTo(s, Math.min(end, s.lastSeenAt + 10 * MINUTE_MS)));
  }
  if (s.phase === 'alive') setStats(s, values);
  return events;
}
/** A well-kept adult, its count at zero. */
const well = (values: Values = {}): GameState => adult('regular', { ...WELL, money: 50, ...values });
/** One that sneezes from now on: it strikes in `minutes`. */
function sneezing(minutes = 90, seen = true): GameState {
  const s = well();
  s.sneezing = { strikesAt: s.lastSeenAt + minutes * MINUTE_MS, seen };
  syncConditionalTimers(s);
  return s;
}
const counted = (s: GameState) => (s.timers.illnessCount! / TIMER_UNITS) * 360;

describe('4.10 Catching it: the count', () => {
  it('draws nothing before 6 h, one number on a miss, two on a hit', () => {
    const s = well();
    const before = s.rng;
    hold(s, 359);
    expect(s.rng).toBe(before);
    const miss = structuredClone(s);
    rigNextRoll(miss, 0.5);
    const missFrom = miss.rng;
    hold(miss, 1);
    expect(drawsBetween(missFrom, miss.rng)).toBe(1);
    expect(miss.sneezing).toBeNull();
    expect(counted(miss)).toBe(0);
    rigNextRoll(s, 0.05);
    const hitFrom = s.rng;
    expect(hold(s, 1)).toContainEqual({ type: 'sneezing', at: s.lastTickAt });
    expect(drawsBetween(hitFrom, s.rng)).toBe(2);
    expect(s.sneezing).not.toBeNull();
    expect(s.timers.illnessCount).toBeNull();
  });

  it('at 20 years: 10%', () => {
    for (const [roll, hit] of [
      [0.098, true],
      [0.1, false],
    ] as const) {
      const s = well();
      hold(s, 359);
      setStats(s, { age: 20 });
      rigNextRoll(s, roll);
      hold(s, 1);
      expect(s.sneezing !== null, String(roll)).toBe(hit);
    }
  });

  it('the chance grows by 1% every 2 years', () => {
    const chances = { 20: 0.1, 21: 0.1, 22: 0.11, 50: 0.25, 72: 0.36, 96: 0.48 };
    for (const [age, chance] of Object.entries(chances)) expect(illnessChance(Number(age))).toBeCloseTo(chance, 10);
  });

  it('is a total: time not well enough pauses it, and never starts it again', () => {
    for (const pause of [{ hunger: 3, energy: 3, hygiene: 3 }, { health: 3 }]) {
      const s = well();
      hold(s, 180);
      const before = s.rng;
      // Exactly 3 is not above 3. No regen: it would lift the Health above it for a minute.
      for (let i = 0; i < 300; i++) {
        setStats(s, { ...WELL, ...pause });
        s.timers.healthRegen = 0;
        advanceTo(s, s.lastSeenAt + MINUTE_MS);
      }
      expect(counted(s)).toBe(180);
      hold(s, 179);
      expect(s.rng).toBe(before);
      hold(s, 1);
      expect(drawsBetween(before, s.rng)).toBeGreaterThan(0);
    }
  });

  it('needs Health and any 3 others above 3: they can change on the way', () => {
    const s = well();
    hold(s, 60, { ...WELL, hunger: 3 });
    expect(counted(s)).toBe(60);
    hold(s, 60, { ...WELL, hygiene: 3 });
    expect(counted(s)).toBe(120);
    hold(s, 60, { ...WELL, hygiene: 3, hunger: 3 });
    expect(counted(s)).toBe(120);
  });

  it('never before the adult cake, even past 20 with the cake waiting', () => {
    const s = petWithCakes('regular', 0, { age: ADULT_FROM_AGE, ...WELL });
    const before = s.rng;
    hold(s, 800);
    expect(s.timers.illnessCount).toBeNull();
    expect(s.rng).toBe(before);
  });

  it('the vitamins’ protection pauses it: 3 h in, it ends 6 h later than it would have', () => {
    const s = well();
    hold(s, 180);
    perform(s, s.lastSeenAt, 'vitamins');
    const before = s.rng;
    hold(s, 360);
    expect(counted(s)).toBeCloseTo(180, 5);
    hold(s, 179);
    expect(s.rng).toBe(before);
    hold(s, 1);
    expect(s.rng).not.toBe(before);
  });

  it('is off while immune, and starts from zero after it', () => {
    const s = well();
    hold(s, 180);
    s.ill = 'hunger';
    s.stats.health = 4;
    syncConditionalTimers(s);
    perform(s, s.lastSeenAt, 'doctor');
    expect(s.immuneUntil).toBe(s.lastSeenAt + 6 * HOUR_MS);
    hold(s, 359);
    expect(s.timers.illnessCount).toBeNull();
    hold(s, 1);
    expect(counted(s)).toBe(0);
  });
});

describe('4.10 Sneezing, then ill', () => {
  it('strikes 1 h to 2 h later, both ends included', () => {
    const delays = new Set<number>();
    const ready = well();
    hold(ready, 359);
    for (let seed = 1; seed <= 6000; seed++) {
      const s = structuredClone(ready);
      s.rng = seed * 7919;
      advanceTo(s, s.lastSeenAt + MINUTE_MS);
      if (s.sneezing) delays.add((s.sneezing.strikesAt - s.lastTickAt) / MINUTE_MS);
    }
    expect(Math.min(...delays)).toBe(60);
    expect(Math.max(...delays)).toBe(120);
  });

  it('strikes at its moment, whatever the stats have become', () => {
    const s = sneezing(90);
    hold(s, 89, { health: 3, happiness: 3, hunger: 3, hygiene: 3, energy: 3 });
    expect(s.ill).toBeNull();
    const events = hold(s, 1, { health: 3, happiness: 3, hunger: 3, hygiene: 3, energy: 3 });
    expect(fell(events)).toMatchObject({ at: s.lastTickAt });
    expect(s.ill).not.toBeNull();
    expect(s.sneezing).toBeNull();
  });

  it('vitamins a minute before prevent it, and leave no immunity', () => {
    const s = sneezing(90);
    hold(s, 89);
    const events = perform(s, s.lastSeenAt, 'vitamins');
    expect(events).toContainEqual({ type: 'sneezingStopped', at: s.lastSeenAt, by: 'vitamins' });
    expect(s).toMatchObject({ sneezing: null, immuneUntil: null });
    expect(counted(s)).toBe(0);
    hold(s, 60);
    expect(s.ill).toBeNull();
  });

  it('a completed doctor’s visit stops it, even at Health 5, with 6 h of immunity', () => {
    const s = sneezing(90);
    const events = perform(s, s.lastSeenAt, 'doctor');
    expect(s).toMatchObject({ sneezing: null, ill: null, immuneUntil: s.lastSeenAt + 6 * HOUR_MS });
    expect(events).toContainEqual({ type: 'sneezingStopped', at: s.lastSeenAt, by: 'doctor' });
    expect(events.some((e) => e.type === 'cured')).toBe(false);
  });

  it('a cancelled visit doesn’t', () => {
    const s = sneezing(90);
    begin(s, s.lastSeenAt, 'doctor');
    cancelAction(s, s.lastSeenAt + MINUTE_MS);
    expect(s.sneezing).not.toBeNull();
    expect(s.immuneUntil).toBeNull();
  });

  it('the hospital doesn’t either, and refuses a sneezing pet at Health 5', () => {
    const s = sneezing(90);
    expect(actionStatus(s, s.lastSeenAt, 'hospital')).toEqual({ kind: 'refused', reason: 'health-full' });
    setStats(s, { health: 4 });
    perform(s, s.lastSeenAt, 'hospital');
    expect(s.sneezing).not.toBeNull();
    expect(s.immuneUntil).toBeNull();
  });

  it.each(['doctor', 'hospital'] as const)('striking during a visit, it is cured at its end: %s', (id) => {
    const s = sneezing(5);
    setStats(s, { health: 3 });
    const events = perform(s, s.lastSeenAt, id);
    expect(fell(events)).toBeDefined();
    expect(events.some((e) => e.type === 'cured')).toBe(true);
    expect(s.ill).toBeNull();
  });
});

describe('4.10 Sneezing while the player is away', () => {
  it('waits for the first return, and leaves an hour from it', () => {
    const s = well();
    hold(s, 359);
    setAway(s, s.lastSeenAt, true);
    rigNextRoll(s, 0.05);
    advanceTo(s, s.lastSeenAt + MINUTE_MS);
    expect(s.sneezing).toMatchObject({ seen: false });
    advanceTo(s, s.lastSeenAt + 20 * HOUR_MS);
    expect(s.phase).toBe('alive');
    expect(s.ill).toBeNull();
    setAway(s, s.lastSeenAt, false);
    const back = s.lastSeenAt;
    expect(s.sneezing).toEqual({ strikesAt: back + HOUR_MS, seen: true });
    hold(s, 59);
    expect(s.ill).toBeNull();
    hold(s, 1);
    expect(s.ill).not.toBeNull();
  });

  it('a return early in the sneezing keeps its moment', () => {
    const s = sneezing(120, false);
    s.away = true;
    const { strikesAt } = s.sneezing!;
    setAway(s, s.lastSeenAt + 10 * MINUTE_MS, false);
    expect(s.sneezing).toEqual({ strikesAt, seen: true });
  });

  it('once seen, it strikes at its time even if the player has left', () => {
    const s = sneezing(90);
    setAway(s, s.lastSeenAt + MINUTE_MS, true);
    advanceTo(s, s.lastSeenAt + 90 * MINUTE_MS);
    expect(s.ill).not.toBeNull();
  });

  it('short, frequent visits don’t hold it back', () => {
    const s = sneezing(90, false);
    s.away = true;
    for (let i = 0; i < 4 && s.ill === null; i++) {
      advanceTo(s, s.lastSeenAt + 42 * MINUTE_MS);
      setAway(s, s.lastSeenAt, false);
      setStats(s, WELL);
      setAway(s, s.lastSeenAt + 3 * MINUTE_MS, true);
    }
    expect(s.ill).not.toBeNull();
  });

  it('a second return doesn’t push it back', () => {
    const s = sneezing(61);
    const { strikesAt } = s.sneezing!;
    setAway(s, s.lastSeenAt + 50 * MINUTE_MS, true);
    setAway(s, s.lastSeenAt + 5 * MINUTE_MS, false);
    expect(s.sneezing!.strikesAt).toBe(strikesAt);
  });
});

describe('4.10 Live and offline', () => {
  it.each([false, true])('give the same illness (the player leaving: %s)', (leaves) => {
    let fellIll = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const start = well({ age: 60 });
      start.rng = seed * 7919;
      // 1 min short of the roll, so the sneezing, the strike and the losses all fall in the run.
      start.timers.illnessCount = TIMER_UNITS - TIMER_UNITS / 360;
      if (leaves) setAway(start, start.lastSeenAt, true);
      const live = structuredClone(start);
      const offline = structuredClone(start);
      const half = start.lastSeenAt + 3 * HOUR_MS;
      const end = start.lastSeenAt + 9 * HOUR_MS;
      for (let t = start.lastSeenAt; t < half; t += 7_000) advanceTo(live, t);
      for (const s of [live, offline]) setAway(s, half, false);
      for (let t = half; t < end; t += 7_000) advanceTo(live, t);
      advanceTo(live, end);
      advanceTo(offline, end);
      expect(live).toEqual(offline);
      if (live.ill !== null) fellIll++;
    }
    expect(fellIll).toBeGreaterThan(0);
  });
});

describe('Debug tools: sneezing', () => {
  it('make a living pet sneeze now, seen when the player is there', () => {
    const s = well();
    expect(debugSneeze(s, s.lastSeenAt)).toEqual([{ type: 'sneezing', at: s.lastSeenAt }]);
    expect(s.sneezing).toMatchObject({ seen: true });
    const delay = (s.sneezing!.strikesAt - s.lastSeenAt) / MINUTE_MS;
    expect(delay).toBeGreaterThanOrEqual(60);
    expect(delay).toBeLessThanOrEqual(120);
    debugCure(s, s.lastSeenAt);
    expect(s.sneezing).toBeNull();
  });
});
