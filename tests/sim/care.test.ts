import { describe, expect, it } from 'vitest';
import {
  HOUR_MS,
  MINUTE_MS,
  advanceTo,
  createGame,
  debugFallIll,
  debugSneeze,
  deserialize,
  goToBed,
  happinessCap,
  isPerfumed,
  petThePet,
  serialize,
  startAction,
  timerInfo,
} from '../../src/sim';
import type { GameState } from '../../src/sim';
import { T0, adult, at, begin, completedChanges, perform, pet, runTo, setStats } from '../helpers';

// Petting (4.3) and the perfume's hours without a Hygiene loss (4.4).

describe('petting (4.3)', () => {
  it('gives 0.5 Happiness, then nothing for a hidden wait of 2 to 6 h, in whole minutes', () => {
    const s = pet('regular', { happiness: 2 });
    const now = at(s, 1);
    expect(petThePet(s, now)).toEqual({ ok: true, events: [{ type: 'petted', at: now }] });
    expect(s.stats.happiness).toBe(2.5);
    const waitMin = (s.pettingReadyAt! - now) / MINUTE_MS;
    expect(Number.isInteger(waitMin)).toBe(true);
    expect(waitMin).toBeGreaterThanOrEqual(120);
    expect(waitMin).toBeLessThanOrEqual(360);
    expect(petThePet(s, now + 1000)).toMatchObject({ ok: false, reason: 'petted-lately', headShake: false });
    expect(s.stats.happiness).toBe(2.5);
  });

  it('works again exactly when the wait is over', () => {
    const s = pet();
    const ready = at(s, 3) + 500;
    s.pettingReadyAt = ready;
    expect(petThePet(s, ready - 1).ok).toBe(false);
    expect(s.pettingReadyAt).toBe(ready);
    expect(petThePet(s, ready).ok).toBe(true);
  });

  it('draws every wait from 2 h to 6 h, both ends included', () => {
    const s = pet();
    const now = at(s, 1);
    const waits = new Set<number>();
    for (let i = 0; i < 3000; i++) {
      s.pettingReadyAt = null;
      petThePet(s, now);
      waits.add((s.pettingReadyAt! - now) / MINUTE_MS);
    }
    expect([Math.min(...waits), Math.max(...waits)]).toEqual([120, 360]);
  });

  it.each(['regular', 'depressive'] as const)('%s: at the Happiness cap, the wait still starts', (type) => {
    const s = pet(type, { happiness: happinessCap(type) });
    expect(petThePet(s, s.lastSeenAt)).toMatchObject({ ok: true, events: [{ type: 'petted' }] });
    expect(s.stats.happiness).toBe(happinessCap(type));
    expect(s.pettingReadyAt).not.toBeNull();
  });

  it('works in bed, and the pet sleeps on', () => {
    const s = pet('regular', { happiness: 2 });
    goToBed(s, s.lastSeenAt);
    expect(petThePet(s, s.lastSeenAt).ok).toBe(true);
    expect(s.inBed).toBe(true);
    expect(s.stats.happiness).toBe(2.5);
  });

  it.each<[string, (s: GameState) => void]>([
    ['sad', (s) => setStats(s, { happiness: 0 })],
    ['dirty', (s) => setStats(s, { hygiene: 0 })],
    ['ill', (s) => debugFallIll(s, s.lastSeenAt, 'energy')],
    ['sneezing', (s) => debugSneeze(s, s.lastSeenAt)],
  ])('works on a pet that is %s', (_, make) => {
    const s = adult('regular', { happiness: 2 });
    make(s);
    const before = s.stats.happiness;
    expect(petThePet(s, s.lastSeenAt).ok).toBe(true);
    expect(s.stats.happiness).toBe(before + 0.5);
  });

  it.each<[string, string, () => GameState]>([
    ['in the egg', 'not-alive', () => createGame(1, T0)],
    [
      'dead',
      'not-alive',
      () => {
        const s = pet();
        setStats(s, { health: 0 });
        runTo(s, 1);
        return s;
      },
    ],
    ...(['reading', 'powerNap', 'boardGames'] as const).map((id): [string, string, () => GameState] => [
      `busy with ${id}`,
      'busy',
      () => {
        const s = adult('regular', { hunger: 4, happiness: 3, energy: 3, hygiene: 3 });
        expect(startAction(s, s.lastSeenAt, id).ok).toBe(true);
        return s;
      },
    ]),
  ])('is refused when %s, and nothing is drawn', (_, reason, make) => {
    const s = make();
    const { rng, stats } = structuredClone(s);
    expect(petThePet(s, s.lastSeenAt)).toMatchObject({ ok: false, reason, headShake: false });
    expect(s).toMatchObject({ rng, stats, pettingReadyAt: null });
  });
});

describe('the perfume keeps the Hygiene (4.4)', () => {
  const wellPet = () =>
    adult('regular', { hunger: 3, energy: 5, happiness: 3, hygiene: 4, health: 4, money: 50, fitness: 2 });

  it('pauses the decay, which keeps its progress and goes on after', () => {
    const s = pet();
    runTo(s, 10);
    const progress = () => timerInfo(s, 'hygieneDecay').progress!;
    const before = progress();
    runTo(s, 11);
    const perMinute = progress() - before;
    expect(perMinute).toBeGreaterThan(0);
    s.perfumedUntil = at(s, 191);
    runTo(s, 190);
    expect(progress()).toBe(before + perMinute);
    runTo(s, 192); // the minute that ends with it counts again, like the vitamins' (4.1)
    expect(progress()).toBe(before + 3 * perMinute);
  });

  it.each([
    'burger',
    'workout',
    'deskJob',
    'manualLabor',
    'busking',
    'influencer',
    'restaurant',
    'cinema',
    'drinks',
  ] as const)('%s costs no Hygiene while perfumed, and its usual cost when it ends with the perfume', (id) => {
    const cost = (until: (end: number) => number | null) => {
      const s = wellPet();
      const end = begin(s, s.lastSeenAt, id);
      s.perfumedUntil = until(end);
      return completedChanges(advanceTo(s, end)).hygiene ?? 0;
    };
    const usual = cost(() => null);
    expect(usual).toBeLessThan(0);
    expect(cost((end) => end + 1)).toBe(0);
    expect(cost((end) => end)).toBe(usual);
  });

  it('a delayed meal loss due inside is gone for good', () => {
    const s = wellPet();
    perform(s, s.lastSeenAt, 'burger'); // before the perfume: −1 now
    const due = s.mealHygieneDue[0]!;
    s.perfumedUntil = due + 1;
    const { hygiene } = s.stats;
    advanceTo(s, due + 2 * MINUTE_MS);
    expect(s.stats.hygiene).toBe(hygiene);
    expect(s.mealHygieneDue).toEqual([]);
  });

  it('a delayed meal loss due just before it, in the same minute, is still lost', () => {
    const s = wellPet();
    perform(s, s.lastSeenAt, 'burger');
    const due = s.mealHygieneDue[0]!;
    const { hygiene } = s.stats;
    s.perfumedUntil = due + 1 + 3 * HOUR_MS; // the 3 h start 1 ms after it falls due
    advanceTo(s, due + 2 * MINUTE_MS);
    expect(s.stats.hygiene).toBe(hygiene - 0.5);
  });

  it('a delayed meal loss due after it is still lost, from a meal eaten inside', () => {
    const s = wellPet();
    const end = begin(s, s.lastSeenAt, 'burger');
    s.perfumedUntil = end + 30 * MINUTE_MS; // exactly when it falls due: over
    advanceTo(s, end);
    expect(s.stats.hygiene).toBe(4);
    advanceTo(s, end + 32 * MINUTE_MS);
    expect(s.stats.hygiene).toBe(3.5);
    expect(s.mealHygieneDue).toEqual([]);
  });

  it('an illness striking the Hygiene still takes it', () => {
    const [bare, perfumed] = [wellPet(), wellPet()];
    perfumed.perfumedUntil = perfumed.lastSeenAt + HOUR_MS;
    for (const s of [bare, perfumed]) debugFallIll(s, s.lastSeenAt, 'hygiene');
    expect(perfumed.stats.hygiene).toBeLessThan(4);
    expect(perfumed.stats.hygiene).toBe(bare.stats.hygiene);
  });

  it('the bath and washing hands still clean', () => {
    for (const id of ['bath', 'washHands'] as const) {
      const s = pet('regular', { hygiene: 1 });
      s.perfumedUntil = s.lastSeenAt + HOUR_MS;
      perform(s, s.lastSeenAt, id);
      expect(s.stats.hygiene, id).toBeGreaterThan(1);
    }
  });

  it('gives the same pet live, offline and reloaded, with a petting wait and two meal losses waiting', () => {
    const start = wellPet();
    perform(start, start.lastSeenAt, 'burger');
    start.mealHygieneDue.push(start.mealHygieneDue[0]! + 3 * HOUR_MS); // one inside the 3 h, one after
    petThePet(start, start.lastSeenAt);
    start.perfumedUntil = start.lastSeenAt + 3 * HOUR_MS;
    expect(isPerfumed(start)).toBe(true);
    const from = start.lastSeenAt;
    const [live, offline, reloaded] = [structuredClone(start), structuredClone(start), deserialize(serialize(start))!];
    for (let m = 1; m <= 400; m++) advanceTo(live, from + m * MINUTE_MS);
    for (const s of [offline, reloaded]) advanceTo(s, from + 400 * MINUTE_MS);
    expect(offline).toEqual(live);
    expect(reloaded).toEqual(live);
  });
});
