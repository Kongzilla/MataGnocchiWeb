import { describe, expect, it } from 'vitest';
import { advanceTo, createGame, goToBed, wakeUp } from '../../src/sim';
import type { SimEvent } from '../../src/sim';
import { T0, at, newborn, pet, runTo, setStats, statAt, surviveTo } from '../helpers';

describe('4.5 Energy', () => {
  describe('decay', () => {
    it('−0.5 every 75 min awake', () => {
      const s = pet();
      expect(statAt(s, 74, 'energy')).toBe(2);
      expect(statAt(s, 75, 'energy')).toBe(1.5);
      expect(statAt(s, 150, 'energy')).toBe(1);
    });

    it('every 90 min with Fitness 5', () => {
      const s = pet();
      setStats(s, { fitness: 5 });
      expect(statAt(s, 89, 'energy')).toBe(2);
      expect(statAt(s, 90, 'energy')).toBe(1.5);
    });

    it('keeps fractional progress when Fitness reaches 5 (rate change)', () => {
      const s = pet();
      runTo(s, 45); // 45/75 = 0.6 of a period
      setStats(s, { fitness: 5 });
      // Remaining 0.4 × 90 = 36 min → fires at minute 81.
      expect(statAt(s, 80, 'energy')).toBe(2);
      expect(statAt(s, 81, 'energy')).toBe(1.5);
    });

    it('15 min faster at Hunger 0: every 60 min, or 75 with Fitness 5', () => {
      const s = pet('regular', { hunger: 0 });
      expect(statAt(s, 59, 'energy')).toBe(2);
      expect(statAt(s, 60, 'energy')).toBe(1.5);
      const fit = pet('regular', { hunger: 0, fitness: 5 });
      expect(statAt(fit, 74, 'energy')).toBe(2);
      expect(statAt(fit, 75, 'energy')).toBe(1.5);
    });

    it('Hunger reaching 0 is a rate change that keeps the progress', () => {
      const s = pet('regular', { hunger: 2.5 });
      runTo(s, 30); // 30/75 = 0.4 of a period
      setStats(s, { hunger: 0 });
      // Remaining 0.6 × 60 = 36 min → fires at minute 66.
      expect(statAt(s, 65, 'energy')).toBe(2);
      expect(statAt(s, 66, 'energy')).toBe(1.5);
    });

    it('does not happen while asleep', () => {
      const s = pet();
      goToBed(s, at(s, 0));
      expect(s.timers.energyDecay).toBeNull();
      expect(statAt(s, 75, 'energy')).toBe(2.5); // only regen
    });

    it('resets when the pet goes to bed (conditional on being awake)', () => {
      const s = pet();
      runTo(s, 70);
      goToBed(s, at(s, 70));
      runTo(s, 80);
      expect(wakeUp(s, at(s, 80)).ok).toBe(true);
      // Without the reset it would fire at minute 85. It restarts at 80 → fires at 155.
      expect(statAt(s, 85, 'energy')).toBe(2);
      expect(statAt(s, 154, 'energy')).toBe(2);
      expect(statAt(s, 155, 'energy')).toBe(1.5);
    });
  });

  describe('sleep regen', () => {
    it('+0.5 every 60 min asleep with Happiness ≥ 2', () => {
      const s = pet();
      goToBed(s, at(s, 0));
      expect(statAt(s, 59, 'energy')).toBe(2);
      expect(statAt(s, 60, 'energy')).toBe(2.5);
    });

    it('+0.5 every 90 min asleep with Happiness < 2', () => {
      const s = pet();
      setStats(s, { happiness: 1.5 });
      goToBed(s, at(s, 0));
      expect(statAt(s, 89, 'energy')).toBe(2);
      expect(statAt(s, 90, 'energy')).toBe(2.5);
    });

    it('keeps fractional progress when Happiness drops below 2 (rate change)', () => {
      const s = pet();
      goToBed(s, at(s, 0));
      runTo(s, 30); // half of 60
      setStats(s, { happiness: 1.5 });
      // Remaining half of 90 = 45 min → fires at 75.
      expect(statAt(s, 74, 'energy')).toBe(2);
      expect(statAt(s, 75, 'energy')).toBe(2.5);
    });

    it('after a collapse, the first regen lands one full period later', () => {
      const s = newborn();
      setStats(s, { energy: 0.5 });
      runTo(s, 75); // collapse
      expect(statAt(s, 134, 'energy')).toBe(0);
      expect(statAt(s, 135, 'energy')).toBe(0.5);
    });

    it('resets when the pet wakes up (conditional on being asleep)', () => {
      const s = pet();
      setStats(s, { happiness: 3 }); // stays ≥ 2 after the tired-wake Happiness cost
      goToBed(s, at(s, 0));
      runTo(s, 50);
      wakeUp(s, at(s, 50));
      expect(s.timers.energyRegen).toBeNull();
      runTo(s, 55);
      goToBed(s, at(s, 55));
      expect(statAt(s, 114, 'energy')).toBe(2);
      expect(statAt(s, 115, 'energy')).toBe(2.5);
    });

    it('is capped at 5', () => {
      const s = pet();
      setStats(s, { health: 5 });
      goToBed(s, at(s, 0));
      runTo(s, 380); // reaches 5 at 360; auto-wake can't happen before 390
      expect(s.stats.energy).toBe(5);
      expect(s.inBed).toBe(true);
    });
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
      runTo(s, 75); // collapse
      setStats(s, { happiness: 3 });
      expect(wakeUp(s, at(s, 75)).ok).toBe(false);
      expect(s.stats.happiness).toBe(3);
    });

    it('auto-wake costs nothing', () => {
      // Energy reaches 5 at minute 360, auto-wake 30-120 min later: clear of the happiness decay.
      const s = pet('regular', { health: 5, happiness: 3, hunger: 5, hygiene: 5 });
      goToBed(s, at(s, 0));
      runTo(s, 360);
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
      runTo(s, 74);
      expect(s.inBed).toBe(false);
      const events = runTo(s, 75);
      expect(s.stats.energy).toBe(0);
      expect(s.stats.health).toBe(1);
      expect(s.inBed).toBe(true);
      expect(events).toContainEqual({ type: 'collapsed', at: at(s, 75) });
      expect(events).toContainEqual({ type: 'fellAsleep', at: at(s, 75), cause: 'collapse' });
      expect(s.pendingCollapse).toBe(false);
    });

    it('the pet must sleep until Energy is back to 0.5 before it can be woken', () => {
      const s = newborn();
      setStats(s, { energy: 0.5 });
      runTo(s, 75);
      expect(wakeUp(s, at(s, 75)).ok).toBe(false);
      runTo(s, 134);
      expect(wakeUp(s, at(s, 134)).ok).toBe(false);
      runTo(s, 135); // +0.5 → 0.5
      expect(wakeUp(s, at(s, 135)).ok).toBe(true);
    });
  });

  describe('auto-wake', () => {
    it('wakes 30–120 min after Energy reached 5 in bed', () => {
      const delays: number[] = [];
      for (let seed = 1; seed <= 40; seed++) {
        const s = newborn({ seed });
        // Happiness 3: still ≥ 2 after the decay at minute 360, so the regen stays hourly.
        setStats(s, { health: 5, energy: 2, happiness: 3 });
        goToBed(s, at(s, 0));
        runTo(s, 359);
        expect(s.stats.energy).toBe(4.5);
        expect(s.autoWakeAtMinute).toBeNull();
        runTo(s, 360);
        expect(s.stats.energy).toBe(5);
        const wakeAt = s.autoWakeAtMinute!;
        const delay = wakeAt - 360;
        expect(delay).toBeGreaterThanOrEqual(30);
        expect(delay).toBeLessThanOrEqual(120);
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
      setStats(s, { happiness: 0.5 });
      goToBed(s, at(s, 0));
      // Sad regen is every 90 min: 2 → 5 takes 540 min; auto-wake at most 120 min later.
      const events: SimEvent[] = surviveTo(s, 700, { health: 5, hunger: 4, hygiene: 4 });
      expect(events.some((e) => e.type === 'wokeUp' && e.cause === 'auto')).toBe(true);
    });

    it('is cleared when the player wakes the pet', () => {
      const s = pet();
      setStats(s, { health: 5, happiness: 3 });
      goToBed(s, at(s, 0));
      runTo(s, 360);
      expect(s.autoWakeAtMinute).not.toBeNull();
      wakeUp(s, at(s, 360));
      expect(s.autoWakeAtMinute).toBeNull();
    });
  });

  it('live play with commands between minutes catches up before applying them', () => {
    const s = pet();
    advanceTo(s, at(s, 30) + 25_000);
    expect(goToBed(s, at(s, 30) + 25_000).ok).toBe(true);
    expect(s.minutesAlive).toBe(30);
  });
});
