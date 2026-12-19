import { describe, expect, it } from 'vitest';
import {
  advanceTo,
  celebrateBirthday,
  createGame,
  energyCap,
  energyCapAt,
  goToBed,
  sendGhostToHeaven,
  setAway,
  timerInfo,
  wakeUp,
} from '../../src/sim';
import type { SimEvent } from '../../src/sim';
import {
  T0,
  adult,
  at,
  begin,
  newborn,
  perform,
  pet,
  petWithCakes,
  runTo,
  setStats,
  statAt,
  surviveTo,
} from '../helpers';

describe('4.5 Energy', () => {
  describe('decay', () => {
    it('−0.5 every 90 min awake', () => {
      const s = pet();
      expect(statAt(s, 89, 'energy')).toBe(2);
      expect(statAt(s, 90, 'energy')).toBe(1.5);
      expect(statAt(s, 179, 'energy')).toBe(1.5);
      expect(statAt(s, 180, 'energy')).toBe(1);
    });

    it('every 105 min with Fitness 5', () => {
      const s = pet();
      setStats(s, { fitness: 5 });
      expect(statAt(s, 104, 'energy')).toBe(2);
      expect(statAt(s, 105, 'energy')).toBe(1.5);
    });

    it('keeps fractional progress when Fitness reaches 5 (rate change)', () => {
      const s = pet();
      runTo(s, 54); // 54/90 = 0.6 of a period
      setStats(s, { fitness: 5 });
      // Remaining 0.4 × 105 = 42 min → fires at minute 96.
      expect(statAt(s, 95, 'energy')).toBe(2);
      expect(statAt(s, 96, 'energy')).toBe(1.5);
    });

    it('15 min faster at Hunger 0: every 75 min, or 90 with Fitness 5', () => {
      const s = pet('regular', { hunger: 0 });
      expect(statAt(s, 74, 'energy')).toBe(2);
      expect(statAt(s, 75, 'energy')).toBe(1.5);
      const fit = pet('regular', { hunger: 0, fitness: 5 });
      expect(statAt(fit, 89, 'energy')).toBe(2);
      expect(statAt(fit, 90, 'energy')).toBe(1.5);
    });

    it('Hunger reaching 0 is a rate change that keeps the progress', () => {
      const s = pet('regular', { hunger: 2.5 });
      runTo(s, 36); // 36/90 = 0.4 of a period
      setStats(s, { hunger: 0 });
      // Remaining 0.6 × 75 = 45 min → fires at minute 81.
      expect(statAt(s, 80, 'energy')).toBe(2);
      expect(statAt(s, 81, 'energy')).toBe(1.5);
    });

    it('does not happen while asleep', () => {
      const s = pet();
      goToBed(s, at(s, 0));
      expect(s.timers.energyDecay).toBeNull();
      expect(statAt(s, 89, 'energy')).toBe(2.5); // only regen
    });

    it('resets when the pet goes to bed (conditional on being awake)', () => {
      const s = pet();
      runTo(s, 70);
      goToBed(s, at(s, 70));
      runTo(s, 80);
      expect(wakeUp(s, at(s, 80)).ok).toBe(true);
      // Without the reset it would fire at minute 100. It restarts at 80 → fires at 170.
      expect(statAt(s, 100, 'energy')).toBe(2);
      expect(statAt(s, 169, 'energy')).toBe(2);
      expect(statAt(s, 170, 'energy')).toBe(1.5);
    });

    describe('from the adult cake, 15 min slower', () => {
      it('every 105 min, or 120 at Fitness 5, for an adult and an old pet', () => {
        for (const cakes of [1, 2]) {
          const s = petWithCakes('regular', cakes, { age: 50 });
          expect(statAt(s, 104, 'energy')).toBe(2);
          expect(statAt(s, 105, 'energy')).toBe(1.5);
          const fit = petWithCakes('regular', cakes, { age: 50, fitness: 5 });
          expect(statAt(fit, 119, 'energy')).toBe(2);
          expect(statAt(fit, 120, 'energy')).toBe(1.5);
        }
      });

      it('Hunger 0 still takes 15 min off: 90 min, or 105 at Fitness 5', () => {
        const s = adult('regular', { hunger: 0 });
        expect(timerInfo(s, 'energyDecay').periodMin).toBe(90);
        setStats(s, { fitness: 5 });
        expect(timerInfo(s, 'energyDecay').periodMin).toBe(105);
      });

      it('follows the cake, not the age, and the cake is a rate change that keeps the progress', () => {
        const s = petWithCakes('regular', 0, { age: 25 });
        expect(timerInfo(s, 'energyDecay').periodMin).toBe(90);
        runTo(s, 60); // two thirds of 90
        expect(celebrateBirthday(s, at(s, 60)).ok).toBe(true);
        // The remaining third of 105 = 35 min → fires at minute 95.
        expect(statAt(s, 94, 'energy')).toBe(2);
        expect(statAt(s, 95, 'energy')).toBe(1.5);
      });
    });
  });

  describe('sleep regen', () => {
    it('+0.5 every 45 min asleep with Happiness ≥ 2', () => {
      const s = pet();
      goToBed(s, at(s, 0));
      expect(statAt(s, 44, 'energy')).toBe(2);
      expect(statAt(s, 45, 'energy')).toBe(2.5);
    });

    it('+0.5 every 60 min asleep with Happiness < 2', () => {
      const s = pet();
      setStats(s, { happiness: 1.5 });
      goToBed(s, at(s, 0));
      expect(statAt(s, 59, 'energy')).toBe(2);
      expect(statAt(s, 60, 'energy')).toBe(2.5);
    });

    it('keeps fractional progress when Happiness drops below 2 (rate change)', () => {
      const s = pet();
      goToBed(s, at(s, 0));
      runTo(s, 30); // two thirds of 45
      setStats(s, { happiness: 1.5 });
      // Remaining third of 60 = 20 min → fires at 50.
      expect(statAt(s, 49, 'energy')).toBe(2);
      expect(statAt(s, 50, 'energy')).toBe(2.5);
    });

    it('after a collapse, the first regen lands one full period later', () => {
      const s = newborn();
      setStats(s, { energy: 0.5 });
      runTo(s, 90); // collapse
      expect(statAt(s, 134, 'energy')).toBe(0);
      expect(statAt(s, 135, 'energy')).toBe(0.5);
    });

    it('resets when the pet wakes up (conditional on being asleep)', () => {
      const s = pet();
      setStats(s, { happiness: 3 }); // stays ≥ 2 after the tired-wake Happiness cost
      goToBed(s, at(s, 0));
      runTo(s, 40);
      wakeUp(s, at(s, 40));
      expect(s.timers.energyRegen).toBeNull();
      runTo(s, 45);
      goToBed(s, at(s, 45));
      // Without the reset it would fire at minute 50. It restarts at 45 → fires at 90.
      expect(statAt(s, 50, 'energy')).toBe(2);
      expect(statAt(s, 89, 'energy')).toBe(2);
      expect(statAt(s, 90, 'energy')).toBe(2.5);
    });

    it('is capped at 5', () => {
      const s = pet();
      // Happiness 3: still ≥ 2 after the decay at minute 360, so the cap stays 5 (4.5).
      setStats(s, { health: 5, happiness: 3 });
      goToBed(s, at(s, 0));
      runTo(s, 440); // reaches 5 at 270; auto-wake can't happen before 450
      expect(s.stats.energy).toBe(5);
      expect(s.inBed).toBe(true);
    });
  });
});

describe('4.5 Energy cap', () => {
  it('depends on Happiness: 3 at 0, 0.5 more per 0.5 Happiness, 5 from 2', () => {
    const caps = [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5].map(energyCapAt);
    expect(caps).toEqual([3, 3.5, 4, 4.5, 5, 5, 5, 5, 5, 5, 5]);
    const s = pet('regular', { happiness: 1 });
    expect(energyCap(s)).toBe(4);
  });

  it('no gain goes above it: the excess is lost', () => {
    const coffee = adult('regular', { happiness: 1.5, energy: 4 });
    perform(coffee, at(coffee, 0), 'coffee'); // +1
    expect(coffee.stats.energy).toBe(4.5);

    const nap = adult('regular', { happiness: 0.5, energy: 3 });
    perform(nap, at(nap, 0), 'powerNap'); // +1.5
    expect(nap.stats.energy).toBe(3.5);
  });

  it('a Happiness drop cuts Energy above the new cap down to it, at that moment', () => {
    // The happiness decay at minute 360 (2 → 1.5).
    const s = newborn();
    surviveTo(s, 359, { health: 5, hunger: 4, hygiene: 4, energy: 5 });
    expect(s.stats).toMatchObject({ happiness: 2, energy: 5 });
    runTo(s, 360);
    expect(s.stats).toMatchObject({ happiness: 1.5, energy: 4.5 });

    // Ketchup's −0.5 Happiness (2 → 1.5).
    const k = pet('regular', { energy: 5 });
    perform(k, at(k, 0), 'ketchup');
    expect(k.stats).toMatchObject({ happiness: 1.5, energy: 4.5 });
  });

  it('Energy at or below the new cap is untouched, and nothing comes back when Happiness rises', () => {
    const s = pet('regular', { energy: 3 });
    setStats(s, { happiness: 0.5 });
    expect(s.stats.energy).toBe(3);
    setStats(s, { energy: 5 });
    expect(s.stats.energy).toBe(3.5);
    setStats(s, { happiness: 3 });
    expect(s.stats.energy).toBe(3.5);
  });

  it('never empties Energy: at Happiness 0 it is cut to 3, without collapse or overflow', () => {
    const s = newborn();
    const health = s.stats.health;
    setStats(s, { happiness: 0 });
    expect(s.stats.energy).toBe(3);
    expect(s.pendingCollapse).toBe(false);
    expect(s.stats.health).toBe(health);
  });

  it('the debug setters respect it, whatever the order', () => {
    const a = newborn();
    setStats(a, { energy: 5, happiness: 0.5 });
    expect(a.stats.energy).toBe(3.5);
    const b = newborn();
    setStats(b, { happiness: 0.5, energy: 5 });
    expect(b.stats.energy).toBe(3.5);
  });

  it('decreases still overflow from the capped value', () => {
    const s = pet('regular', { happiness: 0, energy: 5 });
    expect(s.stats.energy).toBe(3);
    setStats(s, { hunger: 2 });
    perform(s, at(s, 0), 'deskJob'); // −0.5 Energy
    expect(s.stats.energy).toBe(2.5);
  });
});

describe('Sleeping in bed and waking up', () => {
  it('going to bed is only allowed when Energy < 3', () => {
    const s = newborn();
    setStats(s, { energy: 3 });
    const refused = goToBed(s, at(s, 0));
    expect(refused).toMatchObject({ ok: false, reason: 'energy-too-high' });
    expect(s.inBed).toBe(false);
    setStats(s, { energy: 2.5 });
    expect(goToBed(s, at(s, 0)).ok).toBe(true);
    expect(s.inBed).toBe(true);
    expect(goToBed(s, at(s, 0))).toMatchObject({ ok: false, reason: 'already-in-bed' });
  });

  it('cannot go to bed during the egg phase', () => {
    const s = createGame(1, T0);
    expect(goToBed(s, T0 + 1000)).toMatchObject({ ok: false, reason: 'not-alive' });
  });

  it('the player can only wake the pet when Energy ≥ 0.5', () => {
    const s = newborn();
    setStats(s, { energy: 0 });
    goToBed(s, at(s, 0));
    expect(wakeUp(s, at(s, 0))).toMatchObject({ ok: false, reason: 'energy-too-low' });
    expect(s.inBed).toBe(true);
    setStats(s, { energy: 0.5 });
    expect(wakeUp(s, at(s, 0)).ok).toBe(true);
    expect(s.inBed).toBe(false);
    expect(wakeUp(s, at(s, 0))).toMatchObject({ ok: false, reason: 'not-in-bed' });
  });

  it('a sad pet (Happiness < 1) can still be woken by the player', () => {
    const s = pet();
    setStats(s, { happiness: 0.5 });
    goToBed(s, at(s, 0));
    expect(wakeUp(s, at(s, 0)).ok).toBe(true);
  });

  describe('waking a tired pet (Energy ≤ 2) costs 0.5 Happiness', () => {
    for (const [energy, cost] of [
      [0.5, 0.5],
      [2, 0.5],
      [2.5, 0],
      [4, 0],
    ] as const) {
      it(`Energy ${energy}: −${cost} Happiness`, () => {
        const s = newborn();
        setStats(s, { energy: 2 });
        goToBed(s, at(s, 0));
        setStats(s, { energy, happiness: 3 });
        expect(wakeUp(s, at(s, 0)).ok).toBe(true);
        expect(s.stats.happiness).toBe(3 - cost);
      });
    }

    it('a refused wake-up (Energy 0) costs nothing', () => {
      const s = newborn();
      setStats(s, { energy: 0.5 });
      runTo(s, 90); // collapse
      setStats(s, { happiness: 3 });
      expect(wakeUp(s, at(s, 90)).ok).toBe(false);
      expect(s.stats.happiness).toBe(3);
    });

    it('auto-wake costs nothing', () => {
      // Energy reaches 5 at minute 270, auto-wake 180-300 min later: clear of the happiness decays
      // at 360 and 720.
      const s = pet('regular', { health: 5, happiness: 3, hunger: 5, hygiene: 5 });
      goToBed(s, at(s, 0));
      runTo(s, 270);
      const wakeAt = s.autoWakeAtMinute!;
      runTo(s, wakeAt - 1);
      const happiness = s.stats.happiness;
      const events = runTo(s, wakeAt);
      expect(events).toContainEqual(expect.objectContaining({ type: 'wokeUp', cause: 'auto' }));
      expect(s.stats.happiness).toBe(happiness);
    });
  });

  describe('collapse', () => {
    it('when Energy reaches 0: −1 Health (H5) and the pet falls asleep in bed', () => {
      const s = newborn();
      setStats(s, { energy: 0.5 });
      runTo(s, 89);
      expect(s.inBed).toBe(false);
      const events = runTo(s, 90);
      expect(s.stats.energy).toBe(0);
      expect(s.stats.health).toBe(1);
      expect(s.inBed).toBe(true);
      expect(events).toContainEqual({ type: 'collapsed', at: at(s, 90) });
      expect(events).toContainEqual({ type: 'fellAsleep', at: at(s, 90), cause: 'collapse' });
      expect(s.pendingCollapse).toBe(false);
    });

    it('the pet must sleep until Energy is back to 0.5 before it can be woken', () => {
      const s = newborn();
      setStats(s, { energy: 0.5 });
      runTo(s, 90);
      expect(wakeUp(s, at(s, 90)).ok).toBe(false);
      runTo(s, 134);
      expect(wakeUp(s, at(s, 134)).ok).toBe(false);
      runTo(s, 135); // +0.5 → 0.5
      expect(wakeUp(s, at(s, 135)).ok).toBe(true);
    });
  });

  describe('auto-wake', () => {
    it('wakes 180–300 min (3 to 5 h) after Energy reached 5 in bed', () => {
      const delays: number[] = [];
      for (let seed = 1; seed <= 40; seed++) {
        const s = newborn({ seed });
        // Happiness 3: still ≥ 2 after the decay at minute 360, so the regen stays every 45 min.
        setStats(s, { health: 5, energy: 2, happiness: 3 });
        goToBed(s, at(s, 0));
        runTo(s, 269);
        expect(s.stats.energy).toBe(4.5);
        expect(s.autoWakeAtMinute).toBeNull();
        runTo(s, 270);
        expect(s.stats.energy).toBe(5);
        const wakeAt = s.autoWakeAtMinute!;
        const delay = wakeAt - 270;
        expect(delay).toBeGreaterThanOrEqual(180);
        expect(delay).toBeLessThanOrEqual(300);
        delays.push(delay);
        runTo(s, wakeAt - 1);
        expect(s.inBed).toBe(true);
        const events = runTo(s, wakeAt);
        expect(s.inBed).toBe(false);
        expect(events).toContainEqual({ type: 'wokeUp', at: at(s, wakeAt), cause: 'auto' });
      }
      expect(new Set(delays).size).toBeGreaterThan(10);
    });

    it('is not blocked by low Happiness', () => {
      const s = newborn({ seed: 3 });
      setStats(s, { happiness: 0.5, energy: 2 });
      expect(goToBed(s, at(s, 0)).ok).toBe(true);
      // Sad regen is every 60 min: 2 → 3.5 (the cap at Happiness 0.5) takes 180 min; auto-wake at
      // most 300 min later.
      const events: SimEvent[] = surviveTo(s, 700, { health: 5, hunger: 4, hygiene: 4 });
      expect(events.some((e) => e.type === 'wokeUp' && e.cause === 'auto')).toBe(true);
    });

    it('starts when Energy reaches the cap of the current Happiness', () => {
      // In bed at Happiness 2 (regen every 45 min), then Happiness 1 at minute 30 (cap 4): the regen
      // slows to every 60 min, so the last third of its period takes 20 min.
      const s = pet('regular', { health: 5, energy: 2.5 });
      goToBed(s, at(s, 0));
      setStats(s, { energy: 3.5 });
      runTo(s, 30);
      setStats(s, { happiness: 1 });
      runTo(s, 49);
      expect(s.stats.energy).toBe(3.5);
      expect(s.autoWakeAtMinute).toBeNull();
      runTo(s, 50); // 4: the cap at Happiness 1
      expect(s.stats.energy).toBe(4);
      const wakeAt = s.autoWakeAtMinute!;
      expect(wakeAt - 50).toBeGreaterThanOrEqual(180);
      expect(wakeAt - 50).toBeLessThanOrEqual(300);
      // The Happiness sleep regen (4.3) at minute 90 raises the cap to 4.5: Energy is below it again,
      // so the wait restarts.
      runTo(s, 90);
      expect(s.stats).toMatchObject({ happiness: 1.5, energy: 4 });
      expect(s.autoWakeAtMinute).toBeNull();
    });

    it('a cap dropping onto the Energy counts as reached', () => {
      // Regen every 45 min from 1: 4.5 at minute 315. At 360 the happiness decay (2 → 1.5) brings the
      // cap down to 4.5, and the regen slows to every 60 min (it doesn't fire at 360).
      const s = pet('regular', { health: 5, hunger: 5, hygiene: 5, energy: 1 });
      goToBed(s, at(s, 0));
      runTo(s, 359);
      expect(s.stats).toMatchObject({ energy: 4.5, happiness: 2 });
      expect(s.autoWakeAtMinute).toBeNull();
      runTo(s, 360);
      expect(s.stats).toMatchObject({ energy: 4.5, happiness: 1.5 });
      expect(s.autoWakeAtMinute).not.toBeNull();
    });

    it('is cleared when the player wakes the pet', () => {
      const s = pet();
      setStats(s, { health: 5, happiness: 3 });
      goToBed(s, at(s, 0));
      runTo(s, 270);
      expect(s.autoWakeAtMinute).not.toBeNull();
      wakeUp(s, at(s, 270));
      expect(s.autoWakeAtMinute).toBeNull();
    });
  });

  describe('while the player is away', () => {
    it('an awake pet reaching Energy 0.5 goes to bed on its own, without collapsing', () => {
      const s = pet('regular', { health: 3, energy: 1 });
      setAway(s, at(s, 10), true);
      runTo(s, 89);
      expect(s.inBed).toBe(false);
      const events = runTo(s, 90);
      expect(s.stats).toMatchObject({ energy: 0.5, health: 3 });
      expect(s.inBed).toBe(true);
      expect(events).toContainEqual({ type: 'fellAsleep', at: at(s, 90), cause: 'away' });
      expect(events.some((e) => e.type === 'collapsed')).toBe(false);
      // In bed: the energy decay stops, the regen starts.
      runTo(s, 150);
      expect(s.stats.energy).toBe(1);
    });

    it('a present pet at Energy 0.5 stays awake (and collapses at 0)', () => {
      const s = pet('regular', { health: 3, energy: 1 });
      setAway(s, at(s, 10), true);
      setAway(s, at(s, 20), false);
      runTo(s, 90);
      expect(s.inBed).toBe(false);
      const events = runTo(s, 180);
      expect(s.stats).toMatchObject({ energy: 0, health: 2 });
      expect(events).toContainEqual({ type: 'fellAsleep', at: at(s, 180), cause: 'collapse' });
    });

    it('leaving at Energy 0.5 or less puts the pet to bed at once; above, it stays up', () => {
      const tired = pet('regular', { energy: 0.5 });
      const r = setAway(tired, at(tired, 3) + 500, true);
      expect(r.ok).toBe(true);
      expect(r.events).toContainEqual({ type: 'fellAsleep', at: at(tired, 3) + 500, cause: 'away' });
      expect(tired.inBed).toBe(true);
      expect(tired.away).toBe(true);
      const fine = pet('regular', { energy: 1 });
      expect(setAway(fine, at(fine, 3), true).events).toEqual([]);
      expect(fine.inBed).toBe(false);
    });

    it('a busy pet finishes its action first, then goes to bed', () => {
      const s = pet('regular', { energy: 0.5 });
      const endsAt = begin(s, at(s, 1), 'reading');
      setAway(s, at(s, 2), true);
      expect(s.inBed).toBe(false);
      const events = advanceTo(s, endsAt);
      expect(events.map((e) => e.type)).toEqual(['actionCompleted', 'fellAsleep']);
      expect(events[1]).toEqual({ type: 'fellAsleep', at: endsAt, cause: 'away' });
      expect(s.inBed).toBe(true);
    });

    it('an action cost taking Energy to 0 still collapses (−1 Health)', () => {
      // Manual labor at Fitness 1 costs −0.5 Energy (5.8).
      const s = pet('regular', { health: 4, hunger: 3, fitness: 1, energy: 0.5 });
      const endsAt = begin(s, at(s, 1), 'manualLabor');
      setAway(s, at(s, 2), true);
      const events = advanceTo(s, endsAt);
      expect(s.stats).toMatchObject({ energy: 0, health: 3 });
      expect(events).toContainEqual({ type: 'collapsed', at: endsAt });
      expect(events).toContainEqual({ type: 'fellAsleep', at: endsAt, cause: 'collapse' });
      expect(events.some((e) => e.type === 'fellAsleep' && e.cause === 'away')).toBe(false);
    });

    it('the passive decay reaching 0 during an action still collapses (the player’s risk)', () => {
      const s = pet('regular', { health: 4, energy: 0.5 });
      const endsAt = begin(s, at(s, 80), 'reading');
      expect(endsAt).toBeGreaterThan(at(s, 90));
      setAway(s, at(s, 81), true);
      runTo(s, 90); // the decay fires mid-action: Energy 0, the collapse waits for the action
      expect(s.stats.energy).toBe(0);
      expect(s.inBed).toBe(false);
      const events = advanceTo(s, endsAt);
      expect(s.stats.health).toBe(3);
      expect(events).toContainEqual({ type: 'fellAsleep', at: endsAt, cause: 'collapse' });
    });

    it('does nothing to a pet already in bed, or to an egg', () => {
      const s = pet('regular', { energy: 0.5 });
      goToBed(s, at(s, 0));
      expect(setAway(s, at(s, 1), true).events).toEqual([]);
      const egg = createGame(1, T0);
      expect(setAway(egg, T0 + 1_000, true).events).toEqual([]);
      expect(egg.away).toBe(true);
    });

    it('auto-wake is held, and a due wake happens when the player returns', () => {
      const s = pet('regular', { health: 5, happiness: 3 });
      goToBed(s, at(s, 0));
      setAway(s, at(s, 1), true);
      runTo(s, 270); // Energy 5: the delay is drawn as usual
      const wakeAt = s.autoWakeAtMinute!;
      expect(wakeAt).not.toBeNull();
      const events = runTo(s, wakeAt + 100);
      expect(s.inBed).toBe(true);
      expect(events.some((e) => e.type === 'wokeUp')).toBe(false);
      const happiness = s.stats.happiness;
      const back = at(s, wakeAt + 100) + 12_345;
      const r = setAway(s, back, false);
      expect(r.events).toEqual([{ type: 'wokeUp', at: back, cause: 'auto' }]);
      expect(s.inBed).toBe(false);
      expect(s.stats.happiness).toBe(happiness); // no tired-wake cost
    });

    it('returning before the wake is due leaves the pet asleep until then', () => {
      const s = pet('regular', { health: 5, happiness: 3 });
      goToBed(s, at(s, 0));
      setAway(s, at(s, 1), true);
      runTo(s, 270);
      const wakeAt = s.autoWakeAtMinute!;
      expect(setAway(s, at(s, wakeAt - 10), false).events).toEqual([]);
      expect(s.inBed).toBe(true);
      expect(runTo(s, wakeAt)).toContainEqual({ type: 'wokeUp', at: at(s, wakeAt), cause: 'auto' });
    });

    it('a new generation keeps it: it is the player who is away, not the pet', () => {
      const s = newborn();
      setAway(s, at(s, 0), true);
      setStats(s, { health: 0 });
      sendGhostToHeaven(s, at(s, 1));
      expect(s.generation).toBe(2);
      expect(s.away).toBe(true);
    });
  });

  it('live play with commands between minutes catches up before applying them', () => {
    const s = pet();
    advanceTo(s, at(s, 30) + 25_000);
    expect(goToBed(s, at(s, 30) + 25_000).ok).toBe(true);
    expect(s.minutesAlive).toBe(30);
  });
});
