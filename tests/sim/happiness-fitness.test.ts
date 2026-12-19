import { describe, expect, it } from 'vitest';
import { advanceTo, cancelAction, celebrateBirthday, goToBed, lifespanBonuses, timerInfo, wakeUp } from '../../src/sim';
import type { PetType } from '../../src/sim';
import { at, begin, newborn, perform, pet, petWithCakes, rigNextRoll, runTo, setStats, surviveTo } from '../helpers';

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

  describe('from the adult cake, the decay is 2 h faster awake, unchanged asleep', () => {
    const hours = (cakes: number, hunger: number, hygiene: number, asleep: boolean) => {
      const s = petWithCakes('regular', cakes, { age: 50, hunger, hygiene });
      if (asleep) expect(goToBed(s, at(s, 0)).ok).toBe(true);
      return timerInfo(s, 'happinessDecay').periodMin! / 60;
    };

    it('the table of 4.3: normal, Hygiene < 2, Hunger 0, both', () => {
      const row = (cakes: number, asleep: boolean) => [
        hours(cakes, 2, 2, asleep),
        hours(cakes, 2, 1.5, asleep),
        hours(cakes, 0, 2, asleep),
        hours(cakes, 0, 1.5, asleep),
      ];
      expect(row(0, false)).toEqual([6, 5, 4, 3]);
      for (const cakes of [1, 2]) expect(row(cakes, false)).toEqual([4, 3, 2, 1]);
      for (const cakes of [0, 1, 2]) expect(row(cakes, true)).toEqual([6, 6, 5, 5]);
    });

    it('awake: −0.5 every 4 h', () => {
      const s = petWithCakes('regular', 1, { age: 20, happiness: 4 });
      surviveTo(s, 239);
      expect(s.stats.happiness).toBe(4);
      surviveTo(s, 240);
      expect(s.stats.happiness).toBe(3.5);
      surviveTo(s, 480);
      expect(s.stats.happiness).toBe(3);
    });

    it('the cake is a rate change that keeps the progress: no point is lost at once', () => {
      const s = petWithCakes('regular', 0, { age: 25, happiness: 4 });
      surviveTo(s, 300); // five sixths of 6 h
      expect(celebrateBirthday(s, at(s, 300)).ok).toBe(true);
      expect(s.stats.happiness).toBe(4);
      // The remaining sixth of 4 h = 40 min → fires at minute 340.
      surviveTo(s, 339);
      expect(s.stats.happiness).toBe(4);
      surviveTo(s, 340);
      expect(s.stats.happiness).toBe(3.5);
    });

    it('falling asleep keeps the progress too, on the 6 h period', () => {
      const s = petWithCakes('regular', 1, { age: 20, happiness: 4 });
      surviveTo(s, 120, { health: 5, hunger: 4, hygiene: 4, energy: 1 }); // half of 4 h
      expect(goToBed(s, at(s, 120)).ok).toBe(true);
      // The other half of 6 h is 3 h → fires at minute 300.
      surviveTo(s, 299, { health: 5, hunger: 4, hygiene: 4, energy: 1 });
      expect(s.stats.happiness).toBe(4);
      surviveTo(s, 300, { health: 5, hunger: 4, hygiene: 4, energy: 1 });
      expect(s.stats.happiness).toBe(3.5);
    });
  });

  describe('sleep regen: asleep below Happiness 2, +0.5 every 60 min, up to 2', () => {
    it('+0.5 every 60 min in bed, and stops at 2', () => {
      const s = pet('regular', { happiness: 1 });
      goToBed(s, at(s, 0));
      expect(s.timers.happinessRegen).toBe(0);
      runTo(s, 59);
      expect(s.stats.happiness).toBe(1);
      runTo(s, 60);
      expect(s.stats.happiness).toBe(1.5);
      runTo(s, 119);
      expect(s.stats.happiness).toBe(1.5);
      runTo(s, 120);
      expect(s.stats.happiness).toBe(2);
      expect(s.timers.happinessRegen).toBeNull();
      runTo(s, 240);
      expect(s.stats.happiness).toBe(2);
    });

    it('not while awake', () => {
      const s = pet('regular', { happiness: 1 });
      expect(s.timers.happinessRegen).toBeNull();
      runTo(s, 120);
      expect(s.stats.happiness).toBe(1);
      expect(s.timers.happinessRegen).toBeNull();
    });

    it('a power nap counts as asleep: the timer runs during the nap and resets when it ends', () => {
      const s = pet('regular', { happiness: 1 });
      const endsAt = begin(s, at(s, 0), 'powerNap');
      runTo(s, 10);
      expect(timerInfo(s, 'happinessRegen')).toMatchObject({ periodMin: 60, minutesUntilFire: 50 });
      advanceTo(s, endsAt);
      expect(s.timers.happinessRegen).toBeNull();
    });

    it('starts when Happiness drops below 2 while asleep', () => {
      // Hunger and Hygiene 5: the happiness decay asleep fires at 360 (2 → 1.5).
      const s = pet('regular', { health: 5, hunger: 5, hygiene: 5 });
      goToBed(s, at(s, 0));
      runTo(s, 359);
      expect(s.stats.happiness).toBe(2);
      expect(s.timers.happinessRegen).toBeNull();
      runTo(s, 360);
      expect(s.stats.happiness).toBe(1.5);
      expect(s.timers.happinessRegen).toBe(0);
      runTo(s, 419);
      expect(s.stats.happiness).toBe(1.5);
      runTo(s, 420);
      expect(s.stats.happiness).toBe(2);
    });

    it('resets when the pet wakes up', () => {
      const s = pet('regular', { happiness: 1 });
      goToBed(s, at(s, 0));
      setStats(s, { energy: 2.5 }); // no tired wake: Happiness stays 1
      runTo(s, 50);
      expect(wakeUp(s, at(s, 50)).ok).toBe(true);
      expect(s.timers.happinessRegen).toBeNull();
      runTo(s, 55);
      goToBed(s, at(s, 55));
      // Without the reset it would fire at minute 65. It restarts at 55 → fires at 115.
      runTo(s, 114);
      expect(s.stats.happiness).toBe(1);
      runTo(s, 115);
      expect(s.stats.happiness).toBe(1.5);
    });

    it('keeps going at full Energy, and comes before the energy regen: the cap it raises counts', () => {
      // Happiness 1.5: Energy 4.5 is full (its cap). At 60 the regen takes Happiness to 2 first, so
      // the cap is 5 and the energy regen (now every 45 min, a rate change) fires in the same minute.
      const s = pet('regular', { happiness: 1.5 });
      goToBed(s, at(s, 0));
      setStats(s, { energy: 4.5 });
      runTo(s, 59);
      expect(s.stats).toMatchObject({ happiness: 1.5, energy: 4.5 });
      runTo(s, 60);
      expect(s.stats).toMatchObject({ happiness: 2, energy: 5 });
    });
  });

  describe('random sleep', () => {
    it('Happiness < 1 and awake: 10% chance every 60 min to fall asleep in bed', () => {
      const N = 400;
      let asleep = 0;
      for (let seed = 1; seed <= N; seed++) {
        const s = newborn({ seed });
        setStats(s, { happiness: 0.5, energy: 3 }); // below the cap of 3.5 (4.5)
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
        setStats(s, { happiness: 0.5, energy: 3 });
        const events = surviveTo(s, 300, { health: 5, hunger: 4, hygiene: 4, energy: 3 });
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
        setStats(s, { happiness: 0.5, energy: 3 }); // the player's bed needs < 3; the cap is 3.5 (4.5)
        runTo(s, 60);
        if (s.inBed) {
          expect(s.stats.energy).toBe(3);
          return;
        }
      }
      throw new Error('no seed fell asleep');
    });

    it('is skipped at the Energy cap, without drawing a random number', () => {
      for (let seed = 1; seed <= 50; seed++) {
        const s = newborn({ seed });
        setStats(s, { happiness: 0.5 }); // Energy 5 cut to the cap of 3.5 (4.5)
        runTo(s, 59);
        expect(s.stats.energy).toBe(3.5);
        const rng = s.rng;
        runTo(s, 60);
        expect(s.inBed).toBe(false);
        expect(s.rng).toBe(rng);
      }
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

  describe('from the old cake, every 12 h without exercise', () => {
    it('−0.5 every 12 h for an old pet, still 24 h for an adult', () => {
      const old = petWithCakes('regular', 2, { age: 50, fitness: 3 });
      surviveTo(old, 719);
      expect(old.stats.fitness).toBe(3);
      surviveTo(old, 720);
      expect(old.stats.fitness).toBe(2.5);
      surviveTo(old, 1440);
      expect(old.stats.fitness).toBe(2);
      // 50 years reached, its cake still waiting: the adult's 24 h.
      const adult = petWithCakes('regular', 1, { age: 50, fitness: 3 });
      surviveTo(adult, 1439);
      expect(adult.stats.fitness).toBe(3);
      surviveTo(adult, 1440);
      expect(adult.stats.fitness).toBe(2.5);
    });

    it('the cake is a rate change that keeps the progress: no point is lost at once', () => {
      const s = petWithCakes('regular', 1, { age: 50, fitness: 3 });
      surviveTo(s, 1200); // 20 of the 24 h
      expect(celebrateBirthday(s, at(s, 1200)).ok).toBe(true);
      expect(s.stats.fitness).toBe(3);
      // The remaining sixth of 12 h is 2 h → fires at minute 1320.
      surviveTo(s, 1319);
      expect(s.stats.fitness).toBe(3);
      surviveTo(s, 1320);
      expect(s.stats.fitness).toBe(2.5);
    });

    it('exercise restarts the 12 h, which also run asleep', () => {
      const s = petWithCakes('regular', 2, { age: 50, fitness: 3 });
      surviveTo(s, 600);
      setStats(s, { happiness: 3 }); // the normal pace: 10 min (5.6)
      perform(s, at(s, 600), 'workout'); // done at minute 610: Fitness 3.5
      expect(s.stats.fitness).toBe(3.5);
      setStats(s, { energy: 1 });
      expect(goToBed(s, at(s, 610)).ok).toBe(true);
      const asleep = { health: 5, hunger: 4, hygiene: 4, energy: 1 };
      surviveTo(s, 1329, asleep);
      expect(s.stats.fitness).toBe(3.5);
      surviveTo(s, 1330, asleep);
      expect(s.inBed).toBe(true);
      expect(s.stats.fitness).toBe(3);
    });
  });
});

describe('4.7 Intelligence', () => {
  it('no passive rule changes it before the old cake', () => {
    // Young, adult, and past 50 with the old cake still waiting.
    for (const s of [newborn(), petWithCakes('regular', 1, { age: 20 }), petWithCakes('regular', 1, { age: 50 })]) {
      setStats(s, { intelligence: 3 });
      expect(s.timers.intelligenceDecay).toBeNull();
      surviveTo(s, 1500);
      expect(s.stats.intelligence).toBe(3);
    }
  });

  describe('from the old cake, −0.5 every 12 h awake without training it', () => {
    const awake = { health: 5, hunger: 4, hygiene: 4, energy: 4, happiness: 3 };
    const asleep = { ...awake, energy: 1 }; // never at its cap, so no auto-wake
    const old = (values = {}, type: PetType = 'regular') =>
      petWithCakes(type, 2, { age: 50, intelligence: 3, ...awake, ...values });

    it('every 12 h awake, down to 0 and no lower', () => {
      const s = old({ intelligence: 1 });
      surviveTo(s, 719, awake);
      expect(s.stats.intelligence).toBe(1);
      surviveTo(s, 720, awake);
      expect(s.stats.intelligence).toBe(0.5);
      surviveTo(s, 1440, awake);
      expect(s.stats.intelligence).toBe(0);
      surviveTo(s, 2160, awake);
      expect(s.stats).toMatchObject({ intelligence: 0, health: 5 }); // no overflow
    });

    it('starts from zero at the old cake, whatever came before', () => {
      const s = petWithCakes('regular', 1, { age: 50, intelligence: 3, ...awake });
      surviveTo(s, 700, awake);
      expect(celebrateBirthday(s, at(s, 700)).ok).toBe(true);
      expect(s.timers.intelligenceDecay).toBe(0);
      surviveTo(s, 1419, awake);
      expect(s.stats.intelligence).toBe(3);
      surviveTo(s, 1420, awake);
      expect(s.stats.intelligence).toBe(2.5);
    });

    it('is paused in bed: it keeps its progress and goes on after waking', () => {
      const s = old();
      surviveTo(s, 600, { ...awake, energy: 2 });
      expect(goToBed(s, at(s, 600)).ok).toBe(true);
      const progress = s.timers.intelligenceDecay;
      expect(timerInfo(s, 'intelligenceDecay')).toMatchObject({ periodMin: 720, minutesUntilFire: null });
      surviveTo(s, 1000, asleep);
      expect(s.inBed).toBe(true);
      expect(s.timers.intelligenceDecay).toBe(progress);
      setStats(s, { energy: 4 });
      expect(wakeUp(s, at(s, 1000)).ok).toBe(true);
      expect(timerInfo(s, 'intelligenceDecay').minutesUntilFire).toBe(120);
      surviveTo(s, 1119, awake);
      expect(s.stats.intelligence).toBe(3);
      surviveTo(s, 1120, awake);
      expect(s.stats.intelligence).toBe(2.5);
    });

    it('is paused during a power nap too', () => {
      const s = old({ energy: 3 });
      runTo(s, 60);
      const progress = s.timers.intelligenceDecay!;
      expect(progress).toBeGreaterThan(0);
      begin(s, at(s, 60), 'powerNap');
      runTo(s, 74);
      expect(s.timers.intelligenceDecay).toBe(progress);
    });

    it('a completed reading or video game restarts it, a cancelled one does not', () => {
      for (const id of ['reading', 'videoGames'] as const) {
        const s = old();
        runTo(s, 60);
        begin(s, at(s, 60), id);
        cancelAction(s, at(s, 61));
        expect(s.timers.intelligenceDecay, id).toBeGreaterThan(0);
        perform(s, at(s, 61), id);
        expect(s.timers.intelligenceDecay, id).toBe(0);
      }
    });

    it('a reading at Intelligence 5 restarts it too', () => {
      const s = old({ intelligence: 5 });
      runTo(s, 60);
      perform(s, at(s, 60), 'reading');
      expect(s.stats.intelligence).toBe(5);
      expect(s.timers.intelligenceDecay).toBe(0);
    });

    it('no other activity or work restarts it', () => {
      for (const id of ['workout', 'arts', 'walk', 'deskJob', 'busking'] as const) {
        const s = old();
        runTo(s, 60);
        const progress = s.timers.intelligenceDecay!;
        perform(s, at(s, 60), id);
        expect(s.timers.intelligenceDecay, id).toBeGreaterThan(progress);
      }
    });

    it("the nerd's extra roll restarts it only when it succeeds", () => {
      for (const [roll, restarts] of [
        [0.05, true],
        [0.5, false],
      ] as const) {
        const s = old({}, 'nerd');
        runTo(s, 60);
        begin(s, at(s, 60), 'workout'); // no roll of its own
        rigNextRoll(s, roll);
        advanceTo(s, s.action!.endsAt);
        expect(s.stats.intelligence).toBe(restarts ? 3.5 : 3);
        expect(s.timers.intelligenceDecay === 0).toBe(restarts);
      }
    });

    it('training a young pet leaves the timer off', () => {
      const s = pet('regular', { energy: 3 });
      perform(s, at(s, 0), 'reading');
      expect(s.timers.intelligenceDecay).toBeNull();
    });

    it('ends the Intelligence lifespan bonus, which a reading brings back (4.8)', () => {
      const s = old({ intelligence: 5 });
      expect(lifespanBonuses(s).intelligence).toBe(true);
      surviveTo(s, 720, awake);
      expect(s.stats.intelligence).toBe(4.5);
      expect(lifespanBonuses(s).intelligence).toBe(false);
      perform(s, at(s, 720), 'reading');
      expect(lifespanBonuses(s).intelligence).toBe(true);
    });
  });
});
