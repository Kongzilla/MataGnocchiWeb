import { describe, expect, it } from 'vitest';
import { goToBed } from '../../src/sim';
import { at, newborn, pet, runTo, setStats, surviveTo } from '../helpers';

describe('4.3 Happiness', () => {
  describe('decay', () => {
    it('−0.5 every 12 h while Fitness < 4', () => {
      const s = newborn();
      surviveTo(s, 719);
      expect(s.stats.happiness).toBe(2);
      surviveTo(s, 720);
      expect(s.stats.happiness).toBe(1.5);
      surviveTo(s, 1440);
      expect(s.stats.happiness).toBe(1);
    });

    it('does not happen while Fitness ≥ 4, and restarts from zero when Fitness drops below 4', () => {
      const s = newborn();
      setStats(s, { fitness: 4 });
      surviveTo(s, 1439);
      expect(s.stats.happiness).toBe(2);
      surviveTo(s, 1440); // fitness decay: 4 → 3.5, the happiness decay timer starts now
      expect(s.stats.fitness).toBe(3.5);
      surviveTo(s, 2159);
      expect(s.stats.happiness).toBe(2);
      surviveTo(s, 2160);
      expect(s.stats.happiness).toBe(1.5);
    });

    it('resets when Fitness goes to 4 and back', () => {
      const s = newborn();
      surviveTo(s, 600);
      setStats(s, { fitness: 4 });
      expect(s.timers.happinessDecay).toBeNull();
      surviveTo(s, 660);
      setStats(s, { fitness: 3.5 });
      surviveTo(s, 1379);
      expect(s.stats.happiness).toBe(2);
      surviveTo(s, 1380);
      expect(s.stats.happiness).toBe(1.5);
    });
  });

  describe('random sleep', () => {
    it('Happiness < 1 and awake: 25% chance every 60 min to fall asleep in bed', () => {
      const N = 400;
      let asleep = 0;
      for (let seed = 1; seed <= N; seed++) {
        const s = newborn({ seed });
        setStats(s, { happiness: 0.5 });
        runTo(s, 59);
        expect(s.inBed).toBe(false);
        const events = runTo(s, 60);
        if (s.inBed) {
          asleep++;
          expect(events).toContainEqual({ type: 'fellAsleep', at: at(s, 60), cause: 'random' });
        }
      }
      expect(asleep / N).toBeGreaterThan(0.18);
      expect(asleep / N).toBeLessThan(0.32);
    });

    it('keeps rolling every hour', () => {
      let sleptLater = 0;
      for (let seed = 1; seed <= 100; seed++) {
        const s = newborn({ seed });
        setStats(s, { happiness: 0.5, energy: 4 });
        const events = surviveTo(s, 300, { health: 5, hunger: 4, hygiene: 4 });
        const first = events.find((e) => e.type === 'fellAsleep');
        if (first) {
          const minute = (first.at - s.bornAt!) / 60_000;
          expect(minute % 60).toBe(0);
          if (minute > 60) sleptLater++;
        }
      }
      expect(sleptLater).toBeGreaterThan(0);
    });

    it('can put the pet to bed even with Energy ≥ 3', () => {
      for (let seed = 1; seed <= 50; seed++) {
        const s = newborn({ seed });
        setStats(s, { happiness: 0.5, energy: 4 });
        runTo(s, 60);
        if (s.inBed) {
          expect(s.stats.energy).toBe(4);
          return;
        }
      }
      throw new Error('no seed fell asleep');
    });

    it('never happens with Happiness ≥ 1', () => {
      for (let seed = 1; seed <= 50; seed++) {
        const s = newborn({ seed });
        setStats(s, { happiness: 1 });
        const events = surviveTo(s, 600);
        expect(events.some((e) => e.type === 'fellAsleep')).toBe(false);
      }
    });

    it('its timer resets when Happiness goes back to ≥ 1, and is off while asleep', () => {
      const s = pet();
      setStats(s, { happiness: 0.5 });
      expect(s.timers.randomSleep).toBe(0);
      runTo(s, 50);
      setStats(s, { happiness: 1 });
      expect(s.timers.randomSleep).toBeNull();
      runTo(s, 55);
      setStats(s, { happiness: 0.5 });
      expect(s.timers.randomSleep).toBe(0);
      goToBed(s, at(s, 55));
      expect(s.timers.randomSleep).toBeNull();
    });
  });
});

describe('4.6 Fitness', () => {
  it('−0.5 every 24 h counted from birth when no workout happens', () => {
    const s = newborn();
    setStats(s, { fitness: 1 });
    surviveTo(s, 1439);
    expect(s.stats.fitness).toBe(1);
    surviveTo(s, 1440);
    expect(s.stats.fitness).toBe(0.5);
    surviveTo(s, 2880);
    expect(s.stats.fitness).toBe(0);
    surviveTo(s, 4320);
    expect(s.stats.fitness).toBe(0);
  });
});

describe('4.7 Intelligence', () => {
  it('no passive rule changes it', () => {
    const s = newborn();
    setStats(s, { intelligence: 3 });
    surviveTo(s, 3000);
    expect(s.stats.intelligence).toBe(3);
  });
});
