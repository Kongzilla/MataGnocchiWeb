import { describe, expect, it } from 'vitest';
import { goToBed, timerInfo, wakeUp } from '../../src/sim';
import { at, begin, newborn, pet, runTo, setStats, surviveTo } from '../helpers';

describe('4.3 Happiness', () => {
  describe('decay', () => {
    it('−0.5 every 12 h, from birth', () => {
      const s = newborn();
      surviveTo(s, 719);
      expect(s.stats.happiness).toBe(2);
      surviveTo(s, 720);
      expect(s.stats.happiness).toBe(1.5);
      surviveTo(s, 1440);
      expect(s.stats.happiness).toBe(1);
    });

    it('is unconditional: it also happens at Fitness ≥ 4 (4.6 no longer stops it)', () => {
      const s = newborn();
      setStats(s, { fitness: 5 });
      surviveTo(s, 719);
      expect(s.stats.happiness).toBe(2);
      surviveTo(s, 720);
      expect(s.stats.happiness).toBe(1.5);
    });

    it('a Fitness change keeps its progress, and it runs while asleep too', () => {
      const s = pet();
      surviveTo(s, 600);
      setStats(s, { fitness: 4 });
      expect(s.timers.happinessDecay).not.toBeNull();
      surviveTo(s, 660);
      setStats(s, { fitness: 3.5, energy: 2 });
      expect(goToBed(s, at(s, 660)).ok).toBe(true);
      surviveTo(s, 719, { health: 5, hunger: 4, hygiene: 4 });
      expect(s.stats.happiness).toBe(2);
      surviveTo(s, 720, { health: 5, hunger: 4, hygiene: 4 });
      expect(s.inBed).toBe(true);
      expect(s.stats.happiness).toBe(1.5);
    });
  });

  // Life support keeps the pet going without touching the stat at 0. In bed, Energy stays at 1 so
  // the pet never auto-wakes. The plain 12 h decay also fires at minute 720.
  const AWAKE_HUNGRY = { health: 5, hygiene: 4, energy: 4 };
  const ASLEEP_HUNGRY = { health: 5, hygiene: 4, energy: 1 };
  const AWAKE_DIRTY = { health: 5, hunger: 4, energy: 4 };

  describe('Hunger 0: −0.5 every 6 h awake, every 12 h asleep', () => {
    it('awake: first one full period after Hunger reached 0', () => {
      const s = pet('regular', { hunger: 0, happiness: 4 });
      expect(s.timers.starvingSad).toBe(0);
      surviveTo(s, 359, AWAKE_HUNGRY);
      expect(s.stats.happiness).toBe(4);
      surviveTo(s, 360, AWAKE_HUNGRY);
      expect(s.stats.happiness).toBe(3.5);
      surviveTo(s, 719, AWAKE_HUNGRY);
      expect(s.stats.happiness).toBe(3.5);
      surviveTo(s, 720, AWAKE_HUNGRY); // this one and the 12 h decay
      expect(s.stats.happiness).toBe(2.5);
    });

    it('asleep (in bed): every 12 h', () => {
      const s = pet('regular', { hunger: 0, happiness: 4 });
      expect(goToBed(s, at(s, 0)).ok).toBe(true);
      surviveTo(s, 719, ASLEEP_HUNGRY);
      expect(s.inBed).toBe(true);
      expect(s.stats.happiness).toBe(4);
      surviveTo(s, 720, ASLEEP_HUNGRY); // this one and the 12 h decay
      expect(s.stats.happiness).toBe(3);
    });

    it('falling asleep is a rate change: the progress is kept', () => {
      const s = pet('regular', { hunger: 0, happiness: 4 });
      surviveTo(s, 180, { ...AWAKE_HUNGRY, energy: 2 }); // half of the 6 h period
      expect(goToBed(s, at(s, 180)).ok).toBe(true);
      // The remaining half of a 12 h period is 6 h → fires at minute 540.
      surviveTo(s, 539, ASLEEP_HUNGRY);
      expect(s.stats.happiness).toBe(4);
      surviveTo(s, 540, ASLEEP_HUNGRY);
      expect(s.stats.happiness).toBe(3.5);
    });

    it('a power nap counts as asleep', () => {
      const s = pet('regular', { hunger: 0, happiness: 4 });
      begin(s, at(s, 0), 'powerNap');
      expect(timerInfo(s, 'starvingSad').periodMin).toBe(720);
    });

    it('resets when Hunger goes above 0', () => {
      const s = pet('regular', { hunger: 0, happiness: 4 });
      surviveTo(s, 300, AWAKE_HUNGRY);
      setStats(s, { hunger: 1 });
      expect(s.timers.starvingSad).toBeNull();
      setStats(s, { hunger: 0 }); // restarts at minute 300: fires at 660, not 360
      surviveTo(s, 659, AWAKE_HUNGRY);
      expect(s.stats.happiness).toBe(4);
      surviveTo(s, 660, AWAKE_HUNGRY);
      expect(s.stats.happiness).toBe(3.5);
    });
  });

  describe('Hygiene 0: −0.5 every 6 h awake, every 12 h asleep', () => {
    it('awake: first one full period after Hygiene reached 0', () => {
      const s = pet('regular', { hygiene: 0, happiness: 4 });
      expect(s.timers.filthySad).toBe(0);
      surviveTo(s, 359, AWAKE_DIRTY);
      expect(s.stats.happiness).toBe(4);
      surviveTo(s, 360, AWAKE_DIRTY);
      expect(s.stats.happiness).toBe(3.5);
    });

    it('asleep: every 12 h, and waking is a rate change that keeps the progress', () => {
      const s = pet('regular', { hygiene: 0, happiness: 4 });
      expect(goToBed(s, at(s, 0)).ok).toBe(true);
      surviveTo(s, 360, { health: 5, hunger: 4, energy: 1 }); // half of the 12 h period
      setStats(s, { energy: 3 });
      expect(wakeUp(s, at(s, 360)).ok).toBe(true);
      // The remaining half of a 6 h period is 3 h → fires at minute 540.
      surviveTo(s, 539, AWAKE_DIRTY);
      expect(s.stats.happiness).toBe(4);
      surviveTo(s, 540, AWAKE_DIRTY);
      expect(s.stats.happiness).toBe(3.5);
    });

    it('resets when Hygiene goes above 0', () => {
      const s = pet('regular', { hygiene: 0, happiness: 4 });
      surviveTo(s, 300, AWAKE_DIRTY);
      setStats(s, { hygiene: 2 });
      expect(s.timers.filthySad).toBeNull();
    });
  });

  it('Hunger 0 and Hygiene 0 are separate timers: they stack', () => {
    const s = pet('regular', { hunger: 0, hygiene: 0, happiness: 4 });
    surviveTo(s, 359, { health: 5, energy: 4 });
    expect(s.stats.happiness).toBe(4);
    surviveTo(s, 360, { health: 5, energy: 4 });
    expect(s.stats.happiness).toBe(3);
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
