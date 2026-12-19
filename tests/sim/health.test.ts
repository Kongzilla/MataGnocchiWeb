import { describe, expect, it } from 'vitest';
import { celebrateBirthday, goToBed, healthRegenAmount, timerInfo } from '../../src/sim';
import { at, newborn, pet, petWithCakes, runTo, setStats, statAt, surviveTo } from '../helpers';

describe('4.1 Health', () => {
  describe('H1 regen', () => {
    it('+0.5 every hour with Hunger ≥ 2.5 (and Happiness ≥ 0.5, Energy ≥ 2)', () => {
      const s = newborn();
      setStats(s, { hunger: 4.5 }); // decays to 3.5 at minute 90, still ≥ 2.5 at 120
      expect(statAt(s, 59, 'health')).toBe(2);
      expect(statAt(s, 60, 'health')).toBe(2.5);
      expect(statAt(s, 119, 'health')).toBe(2.5);
      expect(statAt(s, 120, 'health')).toBe(3);
    });

    it('needs Happiness ≥ 0.5: it heals at 0.5, not at 0', () => {
      const s = newborn();
      setStats(s, { hunger: 4.5, happiness: 0.5 });
      expect(statAt(s, 59, 'health')).toBe(2);
      expect(statAt(s, 60, 'health')).toBe(2.5);
      const t = newborn();
      setStats(t, { hunger: 4.5, happiness: 0 });
      expect(t.timers.healthRegen).toBeNull();
      expect(statAt(t, 239, 'health')).toBe(2);
    });

    it('not with Hunger 2 and Happiness 2 (the newborn)', () => {
      const s = newborn();
      expect(statAt(s, 239, 'health')).toBe(2);
    });

    it('not below Hunger 2.5, even with Happiness 5', () => {
      const s = newborn();
      setStats(s, { hunger: 2, happiness: 5 });
      expect(statAt(s, 239, 'health')).toBe(2);
      expect(s.timers.healthRegen).toBeNull();
    });

    it('stops when Hunger decays below 2.5', () => {
      const s = newborn();
      setStats(s, { hunger: 3 }); // 2.5 at minute 45, 2 at 90: one regen at 60, then the timer resets
      expect(statAt(s, 60, 'health')).toBe(2.5);
      runTo(s, 89);
      expect(s.timers.healthRegen).not.toBeNull();
      runTo(s, 90);
      expect(s.timers.healthRegen).toBeNull();
      expect(statAt(s, 239, 'health')).toBe(2.5);
    });
  });

  describe('H1b slow regen', () => {
    it('below Energy 2, H1 heals at half its pace: +0.5 every 2 h', () => {
      const s = newborn();
      setStats(s, { hunger: 4.5, energy: 1.5 }); // the energy decay takes it to 0.5 at minute 180
      expect(timerInfo(s, 'healthRegen').periodMin).toBe(120);
      expect(healthRegenAmount(s)).toBe(0.5);
      expect(statAt(s, 119, 'health')).toBe(2);
      expect(statAt(s, 120, 'health')).toBe(2.5);
    });

    it('needs the rest of H1: Hunger ≥ 2.5 and Happiness ≥ 0.5', () => {
      for (const values of [
        { hunger: 2, energy: 1.5 },
        { hunger: 4.5, happiness: 0, energy: 1.5 },
      ]) {
        const s = newborn();
        setStats(s, values);
        expect(healthRegenAmount(s)).toBe(0);
        expect(s.timers.healthRegen).toBeNull();
      }
    });

    it('shares the timer with H1: Energy dropping below 2 is a rate change that keeps the progress', () => {
      const s = newborn();
      setStats(s, { hunger: 4.5, energy: 3 }); // H1 from minute 0
      runTo(s, 30); // half of H1's hour
      setStats(s, { energy: 1.5 }); // now H1b: the other half of its 2 h
      expect(statAt(s, 89, 'health')).toBe(2);
      expect(statAt(s, 90, 'health')).toBe(2.5);
    });

    it('asleep in bed at low Energy: slow, then H1 once the sleep regen brings Energy back to 2', () => {
      const s = pet('regular', { hunger: 4.5, energy: 0.5 });
      expect(goToBed(s, at(s, 0)).ok).toBe(true);
      // +0.5 Energy every 45 min: 1.5 at minute 90, 2 at 135. Hunger asleep: 3.5 at 180.
      expect(statAt(s, 119, 'health')).toBe(2);
      expect(statAt(s, 120, 'health')).toBe(2.5); // H1b's 2 h
      expect(statAt(s, 134, 'energy')).toBe(1.5);
      expect(statAt(s, 135, 'energy')).toBe(2);
      // 14 minutes at H1b's rate (121-134), then H1's from 135: the rest of the period takes 52 minutes.
      expect(statAt(s, 186, 'health')).toBe(2.5);
      expect(statAt(s, 187, 'health')).toBe(3);
    });
  });

  describe('H2 full regen', () => {
    it('+1 every 60 min while Hunger = 5, and H1 takes over on the same timer once Hunger drops', () => {
      const s = pet();
      expect(goToBed(s, at(s, 0)).ok).toBe(true); // asleep: hunger decays every 90 min
      setStats(s, { hunger: 5 });
      expect(statAt(s, 59, 'health')).toBe(2);
      expect(statAt(s, 60, 'health')).toBe(3);
      // At 90 hunger drops to 4.5: H1, at the same hourly pace, with its amount.
      expect(statAt(s, 90, 'hunger')).toBe(4.5);
      expect(statAt(s, 119, 'health')).toBe(3);
      expect(statAt(s, 120, 'health')).toBe(3.5);
    });

    it('needs Happiness ≥ 2: at Hunger 5 and Happiness 1.5 it is H1', () => {
      const s = pet();
      goToBed(s, at(s, 0));
      setStats(s, { hunger: 5 });
      runTo(s, 1);
      // From minute 1, so the Happiness sleep regen (4.3) brings it back to 2 at 61, after H1 at 60.
      setStats(s, { happiness: 1.5 });
      expect(statAt(s, 59, 'health')).toBe(2);
      expect(statAt(s, 60, 'health')).toBe(2.5);
      expect(statAt(s, 120, 'health')).toBe(3);
    });

    it('needs Energy ≥ 2 too: at Hunger 5, Happiness 3 and Energy 1.5, it is H1b', () => {
      const s = newborn();
      setStats(s, { hunger: 5, happiness: 3, energy: 1.5 });
      expect(healthRegenAmount(s)).toBe(0.5);
      expect(timerInfo(s, 'healthRegen').periodMin).toBe(120);
      setStats(s, { energy: 2 });
      expect(healthRegenAmount(s)).toBe(1);
      expect(timerInfo(s, 'healthRegen').periodMin).toBe(60);
    });

    it('shares its timer with H1 and H1b: switching H1b → H2 is a rate change that keeps the progress', () => {
      const s = pet();
      goToBed(s, at(s, 0));
      setStats(s, { hunger: 3.5, energy: 1.5 }); // H1b's timer starts at minute 0
      runTo(s, 30); // a quarter of H1b's 2 h
      setStats(s, { hunger: 5, energy: 2.5 }); // now H2: the other three quarters of 60 min
      expect(statAt(s, 74, 'health')).toBe(2);
      expect(statAt(s, 75, 'health')).toBe(3); // with the H2 amount
    });
  });

  // These pets get Energy 5 so the faster energy decay at Hunger 0 (4.5) can't make them collapse mid-test.
  describe('H3 starving', () => {
    it('−0.5 every 4 h, counted from the moment Hunger reached 0', () => {
      const s = newborn();
      setStats(s, { health: 4, energy: 5 });
      runTo(s, 10);
      setStats(s, { hunger: 0 });
      expect(statAt(s, 249, 'health')).toBe(4);
      expect(statAt(s, 250, 'health')).toBe(3.5);
      setStats(s, { energy: 5 }); // the energy decay has been draining it
      expect(statAt(s, 489, 'health')).toBe(3.5);
      expect(statAt(s, 490, 'health')).toBe(3);
    });

    it('first hits one full period after Hunger decays to 0 during a minute', () => {
      const s = newborn();
      setStats(s, { health: 4, hunger: 0.5, energy: 5 }); // hunger decays to 0 at minute 45
      expect(statAt(s, 45, 'hunger')).toBe(0);
      expect(statAt(s, 284, 'health')).toBe(4);
      expect(statAt(s, 285, 'health')).toBe(3.5);
    });

    it('resets when Hunger goes above 0', () => {
      const s = newborn();
      setStats(s, { health: 4, energy: 5 });
      runTo(s, 10);
      setStats(s, { hunger: 0 });
      runTo(s, 50);
      setStats(s, { hunger: 1 });
      expect(s.timers.starving).toBeNull();
      runTo(s, 55);
      setStats(s, { hunger: 0 });
      expect(statAt(s, 250, 'health')).toBe(4);
      expect(statAt(s, 294, 'health')).toBe(4);
      expect(statAt(s, 295, 'health')).toBe(3.5);
    });

    it('applies while asleep too', () => {
      const s = pet();
      goToBed(s, at(s, 0));
      setStats(s, { health: 4, hunger: 0 });
      runTo(s, 239);
      expect(s.stats).toMatchObject({ health: 4, energy: 4.5 }); // +0.5 regen every 45 min
      expect(statAt(s, 240, 'health')).toBe(3.5);
    });
  });

  // Life support for the Hygiene-0 and Happiness-0 tests: Hunger 2 every hour (never 0, no regen).
  describe('H4 filthy', () => {
    it('−0.5 every 6 h while Hygiene = 0, and resets when Hygiene goes above 0', () => {
      const s = newborn();
      setStats(s, { health: 4 });
      runTo(s, 10);
      setStats(s, { hygiene: 0 });
      const refill = { hunger: 2, energy: 4, happiness: 3 };
      surviveTo(s, 369, refill);
      expect(s.stats.health).toBe(4);
      surviveTo(s, 370, refill);
      expect(s.stats.health).toBe(3.5);
      setStats(s, { hygiene: 2 });
      expect(s.timers.filthy).toBeNull();
      surviveTo(s, 1500, { ...refill, hygiene: 2 });
      expect(s.stats.health).toBe(3.5);
    });

    it('applies while asleep too', () => {
      const s = pet();
      goToBed(s, at(s, 0));
      setStats(s, { health: 4, hygiene: 0 });
      // Energy 1 every hour: never 5, so no auto-wake.
      const refill = { hunger: 2, energy: 1, happiness: 3 };
      surviveTo(s, 359, refill);
      expect(s.stats.health).toBe(4);
      surviveTo(s, 360, refill);
      expect(s.inBed).toBe(true);
      expect(s.stats.health).toBe(3.5);
    });

    it('stacks with H3', () => {
      const s = newborn();
      setStats(s, { health: 4, hunger: 0, hygiene: 0 });
      const refill = { energy: 4, happiness: 3 };
      surviveTo(s, 239, refill);
      expect(s.stats.health).toBe(4);
      surviveTo(s, 240, refill);
      expect(s.stats.health).toBe(3.5); // H3
      surviveTo(s, 360, refill);
      expect(s.stats.health).toBe(3); // H4
      surviveTo(s, 480, refill);
      expect(s.stats.health).toBe(2.5); // H3
      surviveTo(s, 719, refill);
      expect(s.stats.health).toBe(2.5);
      surviveTo(s, 720, refill);
      expect(s.stats.health).toBe(1.5); // H3 and H4 in the same minute
    });
  });

  describe('H6 miserable', () => {
    it('−0.5 every 9 h while Happiness = 0, and resets when Happiness goes above 0', () => {
      const s = pet('regular', { health: 4, happiness: 0 });
      expect(s.timers.miserable).toBe(0);
      const refill = { hunger: 2, hygiene: 4, energy: 2 };
      surviveTo(s, 539, refill);
      expect(s.stats.health).toBe(4);
      surviveTo(s, 540, refill);
      expect(s.stats.health).toBe(3.5);
      setStats(s, { happiness: 0.5 });
      expect(s.timers.miserable).toBeNull();
    });

    it('applies while asleep too, until the Happiness sleep regen lifts it off 0', () => {
      const s = pet('regular', { health: 4, happiness: 0 });
      const refill = { hunger: 2, hygiene: 4, energy: 2 };
      surviveTo(s, 500, refill);
      expect(goToBed(s, at(s, 500)).ok).toBe(true);
      surviveTo(s, 539, refill);
      expect(s.stats.health).toBe(4);
      surviveTo(s, 540, refill);
      expect(s.inBed).toBe(true);
      expect(s.stats).toMatchObject({ health: 3.5, happiness: 0 });
      // 60 min after going to bed, the sleep regen (4.3) gives +0.5: H6 resets.
      surviveTo(s, 560, refill);
      expect(s.stats.happiness).toBe(0.5);
      expect(s.timers.miserable).toBeNull();
    });
  });

  describe('H7 worn out: Energy < 2 from the adult cake', () => {
    // Life support that keeps the pet below Energy 2, and well otherwise: without H7, H1b would heal it.
    const tired = { hunger: 5, hygiene: 4, happiness: 4, energy: 1.5 };
    const worn = (cakes: number, values = {}) =>
      petWithCakes('regular', cakes, { age: 50, health: 4, ...tired, ...values });

    it('−0.5 every 6 h for an adult, every 4 h for an old pet, whatever the Hunger and the Happiness', () => {
      for (const [cakes, period] of [
        [1, 360],
        [2, 240],
      ] as const) {
        const s = worn(cakes);
        expect(timerInfo(s, 'lowEnergy').periodMin).toBe(period);
        surviveTo(s, period - 1, tired);
        expect(s.stats.health).toBe(4);
        surviveTo(s, period, tired);
        expect(s.stats.health).toBe(3.5);
        surviveTo(s, 2 * period, tired);
        expect(s.stats.health).toBe(3);
      }
    });

    it('replaces H1b: no regen below Energy 2, and the regen timer is off', () => {
      const s = worn(1);
      expect(healthRegenAmount(s)).toBe(0);
      expect(s.timers.healthRegen).toBeNull();
    });

    it('a young pet keeps H1b, also past 20 with its cake still waiting', () => {
      const s = worn(0);
      expect(s.timers.lowEnergy).toBeNull();
      expect(timerInfo(s, 'healthRegen').periodMin).toBe(120);
    });

    it('not at Energy 2: crossing it resets the loss one way and the regen the other way', () => {
      const s = worn(1, { energy: 2 });
      expect(s.timers.lowEnergy).toBeNull();
      runTo(s, 30);
      expect(s.timers.healthRegen).toBeGreaterThan(0);
      setStats(s, { energy: 1.5 });
      expect(s.timers).toMatchObject({ lowEnergy: 0, healthRegen: null });
      runTo(s, 60);
      expect(s.timers.lowEnergy).toBeGreaterThan(0);
      setStats(s, { energy: 2 });
      expect(s.timers).toMatchObject({ lowEnergy: null, healthRegen: 0 });
    });

    it('counts asleep too', () => {
      const asleep = { ...tired, energy: 0.5 }; // every hour: the sleep regen never brings it to 2
      const s = worn(1, asleep);
      expect(goToBed(s, at(s, 0)).ok).toBe(true);
      surviveTo(s, 359, asleep);
      expect(s.stats.health).toBe(4);
      surviveTo(s, 360, asleep);
      expect(s.inBed).toBe(true);
      expect(s.stats.health).toBe(3.5);
    });

    it('stacks with H3', () => {
      const starving = { ...tired, hunger: 0 };
      const s = worn(2, starving);
      surviveTo(s, 239, starving);
      expect(s.stats.health).toBe(4);
      surviveTo(s, 240, starving);
      expect(s.stats.health).toBe(3);
    });

    it('starts from zero at the adult cake, and the regen stops there', () => {
      const s = worn(0);
      runTo(s, 60);
      expect(s.timers.healthRegen).toBeGreaterThan(0);
      expect(celebrateBirthday(s, at(s, 60)).ok).toBe(true);
      expect(s.timers).toMatchObject({ lowEnergy: 0, healthRegen: null });
      surviveTo(s, 419, tired);
      expect(s.stats.health).toBe(4);
      surviveTo(s, 420, tired);
      expect(s.stats.health).toBe(3.5);
    });

    it('the old cake is a rate change that keeps the progress', () => {
      const s = worn(1);
      surviveTo(s, 180, tired); // half of 6 h
      expect(celebrateBirthday(s, at(s, 180)).ok).toBe(true);
      // The other half of 4 h is 2 h → fires at minute 300.
      surviveTo(s, 299, tired);
      expect(s.stats.health).toBe(4);
      surviveTo(s, 300, tired);
      expect(s.stats.health).toBe(3.5);
    });

    it('can kill the pet', () => {
      const s = worn(2, { health: 0.5 });
      surviveTo(s, 239, tired);
      expect(s.phase).toBe('alive');
      surviveTo(s, 240, tired);
      expect(s.phase).toBe('dead');
    });
  });

  describe('H5 exhausted', () => {
    it('−1 once, at the moment Energy reaches 0', () => {
      const s = newborn();
      setStats(s, { energy: 0.5 }); // reaches 0 at minute 90
      expect(statAt(s, 89, 'health')).toBe(2);
      expect(statAt(s, 90, 'health')).toBe(1);
      // Energy stays at 0 for a while in bed; no further H5 loss.
      expect(statAt(s, 130, 'health')).toBe(1);
    });
  });

  it('Health 0 kills the pet', () => {
    const s = newborn();
    setStats(s, { health: 0.5, hunger: 0, energy: 5 });
    expect(runTo(s, 239).map((e) => e.type)).not.toContain('diedOfHealth');
    const events = runTo(s, 240);
    expect(s.phase).toBe('dead');
    expect(events.map((e) => e.type)).toContain('diedOfHealth');
  });
});
