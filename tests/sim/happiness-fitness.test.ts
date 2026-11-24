import { describe, expect, it } from 'vitest';
import { goToBed, timerInfo, wakeUp } from '../../src/sim';
import { at, begin, newborn, pet, runTo, setStats, surviveTo } from '../helpers';

describe('4.3 Happiness', () => {
  describe('decay', () => {
    it('−0.5 every 6 h, from birth', () => {
      const s = newborn();
      surviveTo(s, 359);
      expect(s.stats.happiness).toBe(2);
      surviveTo(s, 360);
      expect(s.stats.happiness).toBe(1.5);
      surviveTo(s, 720);
      expect(s.stats.happiness).toBe(1);
    });

    it('is unconditional: it also happens at Fitness ≥ 4 (4.6 no longer stops it)', () => {
      const s = newborn();
      setStats(s, { fitness: 5 });
      surviveTo(s, 359);
      expect(s.stats.happiness).toBe(2);
      surviveTo(s, 360);
      expect(s.stats.happiness).toBe(1.5);
    });

    it('a Fitness change keeps its progress, and it runs while asleep too', () => {
      const s = pet();
      surviveTo(s, 300);
      setStats(s, { fitness: 4 });
      expect(s.timers.happinessDecay).not.toBeNull();
      surviveTo(s, 330);
      setStats(s, { fitness: 3.5, energy: 2 });
      expect(goToBed(s, at(s, 330)).ok).toBe(true);
      surviveTo(s, 359, { health: 5, hunger: 4, hygiene: 4 });
      expect(s.stats.happiness).toBe(2);
      surviveTo(s, 360, { health: 5, hunger: 4, hygiene: 4 });
      expect(s.inBed).toBe(true);
      expect(s.stats.happiness).toBe(1.5);
    });
  });

  // Life support keeps the pet going without touching the stats that shorten the period. In bed,
  // Energy stays at 1 so the pet never auto-wakes.
  const AWAKE_HUNGRY = { health: 5, hygiene: 4, energy: 4 };
  const ASLEEP_HUNGRY = { health: 5, hygiene: 4, energy: 1 };
  const AWAKE_DIRTY = { health: 5, hunger: 4, energy: 4 };

  describe('Hunger 0: the decay is 2 h faster awake (4 h), 1 h faster asleep (5 h)', () => {
    it('awake: every 4 h, on the same timer (no other Hunger-0 Happiness rule)', () => {
      const s = pet('regular', { hunger: 0, happiness: 4 });
      expect(timerInfo(s, 'happinessDecay').periodMin).toBe(240);
      surviveTo(s, 239, AWAKE_HUNGRY);
      expect(s.stats.happiness).toBe(4);
      surviveTo(s, 240, AWAKE_HUNGRY);
      expect(s.stats.happiness).toBe(3.5);
      surviveTo(s, 479, AWAKE_HUNGRY);
      expect(s.stats.happiness).toBe(3.5);
      surviveTo(s, 480, AWAKE_HUNGRY);
      expect(s.stats.happiness).toBe(3);
    });

    it('asleep (in bed): every 5 h', () => {
      const s = pet('regular', { hunger: 0, happiness: 4 });
      expect(goToBed(s, at(s, 0)).ok).toBe(true);
      expect(timerInfo(s, 'happinessDecay').periodMin).toBe(300);
      surviveTo(s, 299, ASLEEP_HUNGRY);
      expect(s.inBed).toBe(true);
      expect(s.stats.happiness).toBe(4);
      surviveTo(s, 300, ASLEEP_HUNGRY);
      expect(s.stats.happiness).toBe(3.5);
    });

    it('Hunger reaching 0 is a rate change: the progress is kept', () => {
      const s = pet('regular', { happiness: 4 });
      surviveTo(s, 180); // half of the 6 h period
      setStats(s, { hunger: 0 });
      // The remaining half of a 4 h period is 2 h → fires at minute 300.
      surviveTo(s, 299, AWAKE_HUNGRY);
      expect(s.stats.happiness).toBe(4);
      surviveTo(s, 300, AWAKE_HUNGRY);
      expect(s.stats.happiness).toBe(3.5);
    });

    it('falling asleep is a rate change: the progress is kept', () => {
      const s = pet('regular', { hunger: 0, happiness: 4 });
      surviveTo(s, 120, { ...AWAKE_HUNGRY, energy: 2 }); // half of the 4 h period
      expect(goToBed(s, at(s, 120)).ok).toBe(true);
      // The remaining half of a 5 h period is 2.5 h → fires at minute 270.
      surviveTo(s, 269, ASLEEP_HUNGRY);
      expect(s.stats.happiness).toBe(4);
      surviveTo(s, 270, ASLEEP_HUNGRY);
      expect(s.stats.happiness).toBe(3.5);
    });

    it('a power nap counts as asleep', () => {
      const s = pet('regular', { hunger: 0, happiness: 4 });
      begin(s, at(s, 0), 'powerNap');
      expect(timerInfo(s, 'happinessDecay').periodMin).toBe(300);
    });
  });

  describe('Hygiene < 2: the decay is 1 h faster awake (5 h), unchanged asleep', () => {
    it('from Hygiene 1.5 down, not at 2', () => {
      const s = pet('regular', { hygiene: 2 });
      expect(timerInfo(s, 'happinessDecay').periodMin).toBe(360);
      setStats(s, { hygiene: 1.5 });
      expect(timerInfo(s, 'happinessDecay').periodMin).toBe(300);
      setStats(s, { hygiene: 0 });
      expect(timerInfo(s, 'happinessDecay').periodMin).toBe(300);
    });

    it('awake: every 5 h', () => {
      const s = pet('regular', { hygiene: 1.5, happiness: 4 });
      surviveTo(s, 299, AWAKE_DIRTY);
      expect(s.stats.happiness).toBe(4);
      surviveTo(s, 300, AWAKE_DIRTY);
      expect(s.stats.happiness).toBe(3.5);
    });

    it('asleep: the Hygiene does not matter, and waking is a rate change that keeps the progress', () => {
      const s = pet('regular', { hygiene: 0, happiness: 4 });
      expect(goToBed(s, at(s, 0)).ok).toBe(true);
      expect(timerInfo(s, 'happinessDecay').periodMin).toBe(360);
      surviveTo(s, 180, { health: 5, hunger: 4, energy: 1 }); // half of the 6 h period
      setStats(s, { energy: 3 });
      expect(wakeUp(s, at(s, 180)).ok).toBe(true);
      // The remaining half of a 5 h period is 2.5 h → fires at minute 330.
      surviveTo(s, 329, AWAKE_DIRTY);
      expect(s.stats.happiness).toBe(4);
      surviveTo(s, 330, AWAKE_DIRTY);
      expect(s.stats.happiness).toBe(3.5);
    });
  });

  it('Hunger 0 and Hygiene < 2 add up awake: every 3 h', () => {
    const s = pet('regular', { hunger: 0, hygiene: 1, happiness: 4 });
    expect(timerInfo(s, 'happinessDecay').periodMin).toBe(180);
    surviveTo(s, 179, { health: 5, energy: 4 });
    expect(s.stats.happiness).toBe(4);
    surviveTo(s, 180, { health: 5, energy: 4 });
    expect(s.stats.happiness).toBe(3.5);
    surviveTo(s, 360, { health: 5, energy: 4 });
    expect(s.stats.happiness).toBe(3);
  });

  describe('random sleep', () => {
    it('Happiness < 1 and awake: 10% chance every 60 min to fall asleep in bed', () => {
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
      expect(asleep / N).toBeGreaterThan(0.06);
      expect(asleep / N).toBeLessThan(0.14);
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
        setStats(s, { happiness: 0.5, energy: 3.5 }); // 3.5: the Energy cap at Happiness 0.5 (4.5)
        runTo(s, 60);
        if (s.inBed) {
          expect(s.stats.energy).toBe(3.5);
          return;
        }
      }
      throw new Error('no seed fell asleep');
    });

    it('never happens with Happiness ≥ 1', () => {
      for (let seed = 1; seed <= 50; seed++) {
        const s = newborn({ seed });
        setStats(s, { happiness: 1 });
        // Happiness is topped up too: the 6 h decay would take it below 1 at minute 360.
        const events = surviveTo(s, 600, { health: 5, hunger: 4, hygiene: 4, energy: 4, happiness: 1 });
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
