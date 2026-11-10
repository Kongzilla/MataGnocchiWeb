import { describe, expect, it } from 'vitest';
import { goToBed } from '../../src/sim';
import { at, newborn, runTo, setStats, statAt } from '../helpers';

describe('4.1 Health', () => {
  describe('H1 regen', () => {
    it('+0.5 every 60 min with Hunger ≥ 3 and Happiness ≥ 1', () => {
      const s = newborn();
      setStats(s, { hunger: 3.5 }); // decays to 3 at minute 60, still ≥ 3
      expect(statAt(s, 59, 'health')).toBe(2);
      expect(statAt(s, 60, 'health')).toBe(2.5);
    });

    it('+0.5 every 60 min with Happiness 5 and Hunger ≥ 1', () => {
      const s = newborn();
      setStats(s, { hunger: 1.5, happiness: 5 });
      expect(statAt(s, 60, 'health')).toBe(2.5);
    });

    it('not with Hunger 2 and Happiness 2 (the newborn)', () => {
      const s = newborn();
      expect(statAt(s, 239, 'health')).toBe(2);
    });

    it('not when Happiness < 1', () => {
      const s = newborn();
      setStats(s, { hunger: 4, happiness: 0.5 });
      expect(statAt(s, 120, 'health')).toBe(2);
    });

    it('not when Hunger < 1, even with Happiness 5', () => {
      const s = newborn();
      setStats(s, { hunger: 0.5, happiness: 5 }); // hunger hits 0 at minute 60, before gains
      expect(statAt(s, 60, 'health')).toBe(2);
    });
  });

  describe('H2 full regen', () => {
    it('+1 every 60 min while Hunger = 5, and H1 takes over on the same timer once Hunger drops', () => {
      const s = newborn();
      expect(goToBed(s, at(s, 0)).ok).toBe(true); // asleep: hunger decays every 180 min
      setStats(s, { hunger: 5 });
      expect(statAt(s, 59, 'health')).toBe(2);
      expect(statAt(s, 60, 'health')).toBe(3);
      expect(statAt(s, 120, 'health')).toBe(4);
      // At 180 hunger drops to 4.5 first (losses before gains), so the regen that fires is H1.
      expect(statAt(s, 179, 'health')).toBe(4);
      expect(statAt(s, 180, 'health')).toBe(4.5);
    });

    it('shares its timer with H1: switching H1 → H2 keeps the progress', () => {
      const s = newborn();
      goToBed(s, at(s, 0));
      setStats(s, { hunger: 3.5 }); // H1 timer starts at minute 0
      runTo(s, 30);
      setStats(s, { hunger: 5 }); // now H2
      expect(statAt(s, 59, 'health')).toBe(2);
      expect(statAt(s, 60, 'health')).toBe(3); // fires at 60 (not 90) with the H2 amount
    });
  });

  // These pets get Energy 5 so the Hunger overflow (4.0) can't make them collapse mid-test.
  describe('H3 starving', () => {
    it('−0.5 every 3 h, counted from the moment Hunger reached 0', () => {
      const s = newborn();
      setStats(s, { health: 4, energy: 5 });
      runTo(s, 10);
      setStats(s, { hunger: 0 });
      expect(statAt(s, 189, 'health')).toBe(4);
      expect(statAt(s, 190, 'health')).toBe(3.5);
      setStats(s, { energy: 5 }); // the overflow has been draining Energy
      expect(statAt(s, 369, 'health')).toBe(3.5);
      expect(statAt(s, 370, 'health')).toBe(3);
    });

    it('first hits one full period after Hunger decays to 0 during a minute', () => {
      const s = newborn();
      setStats(s, { health: 4, hunger: 0.5, energy: 5 }); // hunger decays to 0 at minute 60
      expect(statAt(s, 60, 'hunger')).toBe(0);
      expect(statAt(s, 239, 'health')).toBe(4);
      expect(statAt(s, 240, 'health')).toBe(3.5);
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
      expect(statAt(s, 190, 'health')).toBe(4);
      expect(statAt(s, 234, 'health')).toBe(4);
      expect(statAt(s, 235, 'health')).toBe(3.5);
    });

    it('applies while asleep too', () => {
      const s = newborn();
      goToBed(s, at(s, 0));
      setStats(s, { health: 4, hunger: 0 });
      expect(statAt(s, 179, 'health')).toBe(4);
      expect(statAt(s, 180, 'health')).toBe(3.5);
    });
  });

  describe('H4 filthy', () => {
    it('−0.5 every 4 h while Hygiene = 0, and resets when Hygiene goes above 0', () => {
      const s = newborn();
      // Hunger 2.5: no H1 regen, and Hunger only reaches 0 at minute 300.
      setStats(s, { health: 4, hunger: 2.5, energy: 5 });
      runTo(s, 10);
      setStats(s, { hygiene: 0 });
      expect(statAt(s, 249, 'health')).toBe(4);
      expect(statAt(s, 250, 'health')).toBe(3.5);
      setStats(s, { hygiene: 2 });
      expect(s.timers.filthy).toBeNull();
      expect(statAt(s, 400, 'health')).toBe(3.5);
    });

    it('stacks with H3', () => {
      const s = newborn();
      setStats(s, { health: 4, hunger: 0, hygiene: 0, energy: 5 });
      expect(statAt(s, 179, 'health')).toBe(4);
      expect(statAt(s, 180, 'health')).toBe(3.5); // H3
      expect(statAt(s, 240, 'health')).toBe(3); // H4
      setStats(s, { energy: 5 }); // the overflow has been draining Energy
      expect(statAt(s, 360, 'health')).toBe(2.5); // H3
      expect(statAt(s, 480, 'health')).toBe(2); // H4
      setStats(s, { energy: 5 });
      expect(statAt(s, 540, 'health')).toBe(1.5); // H3
      expect(statAt(s, 719, 'health')).toBe(1.5);
      expect(statAt(s, 720, 'health')).toBe(0.5); // H3 and H4 in the same minute
    });
  });

  describe('H5 exhausted', () => {
    it('−1 once, at the moment Energy reaches 0', () => {
      const s = newborn();
      setStats(s, { energy: 0.5 }); // reaches 0 at minute 75
      expect(statAt(s, 74, 'health')).toBe(2);
      expect(statAt(s, 75, 'health')).toBe(1);
      // Energy stays at 0 for a while in bed; no further H5 loss.
      expect(statAt(s, 130, 'health')).toBe(1);
    });
  });

  it('Health 0 kills the pet', () => {
    const s = newborn();
    setStats(s, { health: 0.5, hunger: 0, energy: 5 });
    expect(runTo(s, 179).map((e) => e.type)).not.toContain('diedOfHealth');
    const events = runTo(s, 180);
    expect(s.phase).toBe('dead');
    expect(events.map((e) => e.type)).toContain('diedOfHealth');
  });
});
