import { describe, expect, it } from 'vitest';
import { goToBed } from '../../src/sim';
import { at, newborn, pet, runTo, setStats, statAt } from '../helpers';

describe('4.1 Health', () => {
  describe('H1 regen', () => {
    it('+0.5 every 2 h with Hunger ≥ 2.5', () => {
      const s = newborn();
      setStats(s, { hunger: 4.5 }); // decays to 3.5 at minute 90, still ≥ 2.5 at 120
      expect(statAt(s, 119, 'health')).toBe(2);
      expect(statAt(s, 120, 'health')).toBe(2.5);
    });

    it('whatever the Happiness', () => {
      const s = newborn();
      setStats(s, { hunger: 4.5, happiness: 0 });
      expect(statAt(s, 119, 'health')).toBe(2);
      expect(statAt(s, 120, 'health')).toBe(2.5);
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
      setStats(s, { hunger: 3 }); // 2.5 at minute 45, 2 at 90: the timer resets before it fires
      runTo(s, 89);
      expect(s.timers.healthRegen).not.toBeNull();
      expect(statAt(s, 239, 'health')).toBe(2);
    });
  });

  describe('H2 full regen', () => {
    it('+1 every 60 min while Hunger = 5, and H1 takes over on the same timer once Hunger drops', () => {
      const s = pet();
      expect(goToBed(s, at(s, 0)).ok).toBe(true); // asleep: hunger decays every 90 min
      setStats(s, { hunger: 5 });
      expect(statAt(s, 59, 'health')).toBe(2);
      expect(statAt(s, 60, 'health')).toBe(3);
      // At 90 hunger drops to 4.5, before that minute's gain: H1's rate and amount from then on.
      // Minutes 61-89 at H2's rate fill 29/60 of the period; the rest takes 62 minutes at H1's (90-151).
      expect(statAt(s, 90, 'hunger')).toBe(4.5);
      expect(statAt(s, 150, 'health')).toBe(3);
      expect(statAt(s, 151, 'health')).toBe(3.5);
    });

    it('needs Happiness ≥ 2: at Hunger 5 and Happiness 1.5 it is H1', () => {
      const s = pet();
      goToBed(s, at(s, 0));
      setStats(s, { hunger: 5, happiness: 1.5 });
      expect(statAt(s, 60, 'health')).toBe(2);
      expect(statAt(s, 119, 'health')).toBe(2);
      expect(statAt(s, 120, 'health')).toBe(2.5);
    });

    it('shares its timer with H1: switching H1 → H2 is a rate change that keeps the progress', () => {
      const s = pet();
      goToBed(s, at(s, 0));
      setStats(s, { hunger: 3.5 }); // H1 timer starts at minute 0
      runTo(s, 30); // a quarter of H1's 2 h
      setStats(s, { hunger: 5 }); // now H2: the other three quarters of 60 min
      expect(statAt(s, 74, 'health')).toBe(2);
      expect(statAt(s, 75, 'health')).toBe(3); // with the H2 amount
    });
  });

  // These pets get Energy 5 so the Hunger-0 Energy drain (4.2) can't make them collapse mid-test.
  describe('H3 starving', () => {
    it('−0.5 every 6 h, counted from the moment Hunger reached 0', () => {
      const s = newborn();
      setStats(s, { health: 4, energy: 5 });
      runTo(s, 10);
      setStats(s, { hunger: 0 });
      expect(statAt(s, 369, 'health')).toBe(4);
      expect(statAt(s, 370, 'health')).toBe(3.5);
      setStats(s, { energy: 5 }); // energy decay and the Hunger-0 drain have been draining it
      expect(statAt(s, 729, 'health')).toBe(3.5);
      expect(statAt(s, 730, 'health')).toBe(3);
    });

    it('first hits one full period after Hunger decays to 0 during a minute', () => {
      const s = newborn();
      setStats(s, { health: 4, hunger: 0.5, energy: 5 }); // hunger decays to 0 at minute 45
      expect(statAt(s, 45, 'hunger')).toBe(0);
      expect(statAt(s, 404, 'health')).toBe(4);
      expect(statAt(s, 405, 'health')).toBe(3.5);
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
      expect(statAt(s, 370, 'health')).toBe(4);
      expect(statAt(s, 414, 'health')).toBe(4);
      expect(statAt(s, 415, 'health')).toBe(3.5);
    });

    it('applies while asleep too (the Hunger-0 Energy drain does not)', () => {
      const s = pet();
      goToBed(s, at(s, 0));
      setStats(s, { health: 4, hunger: 0 });
      runTo(s, 359);
      expect(s.stats).toMatchObject({ health: 4, energy: 4.5 }); // +0.5 regen every hour, no drain
      expect(statAt(s, 360, 'health')).toBe(3.5);
    });
  });

  describe('H4 filthy', () => {
    it('−0.5 every 9 h while Hygiene = 0, and resets when Hygiene goes above 0', () => {
      const s = newborn();
      // Hunger 2.5: no H1 regen, and Hunger only reaches 0 at minute 225 (H3 would first hit at 585).
      setStats(s, { health: 4, hunger: 2.5, energy: 5 });
      runTo(s, 10);
      setStats(s, { hygiene: 0 });
      expect(statAt(s, 549, 'health')).toBe(4);
      expect(statAt(s, 550, 'health')).toBe(3.5);
      setStats(s, { hygiene: 2 });
      expect(s.timers.filthy).toBeNull();
      expect(statAt(s, 584, 'health')).toBe(3.5);
    });

    it('applies while asleep too', () => {
      const s = pet();
      goToBed(s, at(s, 0));
      // Hunger 2: no health regen, and asleep it only reaches 0 at minute 360 (H3 would first hit at 720).
      // Happiness < 2: the slow sleep regen keeps it in bed (Energy only reaches 5 at minute 540).
      setStats(s, { health: 4, hygiene: 0, hunger: 2, happiness: 0.5 });
      expect(statAt(s, 539, 'health')).toBe(4);
      expect(s.inBed).toBe(true);
      expect(statAt(s, 540, 'health')).toBe(3.5);
    });

    it('stacks with H3', () => {
      const s = newborn();
      setStats(s, { health: 4, hunger: 0, hygiene: 0, energy: 5 });
      expect(statAt(s, 359, 'health')).toBe(4);
      expect(statAt(s, 360, 'health')).toBe(3.5); // H3
      setStats(s, { energy: 5 }); // energy decay and the Hunger-0 drain have been draining it
      expect(statAt(s, 540, 'health')).toBe(3); // H4
      setStats(s, { energy: 5 });
      expect(statAt(s, 720, 'health')).toBe(2.5); // H3
      setStats(s, { energy: 5 });
      expect(statAt(s, 1079, 'health')).toBe(2.5);
      expect(statAt(s, 1080, 'health')).toBe(1.5); // H3 and H4 in the same minute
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
    expect(runTo(s, 359).map((e) => e.type)).not.toContain('diedOfHealth');
    const events = runTo(s, 360);
    expect(s.phase).toBe('dead');
    expect(events.map((e) => e.type)).toContain('diedOfHealth');
  });
});
