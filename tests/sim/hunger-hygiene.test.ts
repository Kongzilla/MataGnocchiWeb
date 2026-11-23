import { describe, expect, it } from 'vitest';
import { goToBed, wakeUp } from '../../src/sim';
import { at, newborn, pet, runTo, setStats, statAt } from '../helpers';

describe('4.2 Hunger', () => {
  it('decays 0.5 every 45 min awake, first one full period after birth', () => {
    const s = newborn();
    expect(statAt(s, 44, 'hunger')).toBe(2);
    expect(statAt(s, 45, 'hunger')).toBe(1.5);
    expect(statAt(s, 90, 'hunger')).toBe(1);
  });

  it('decays 0.5 every 90 min asleep', () => {
    const s = pet();
    goToBed(s, at(s, 0));
    expect(statAt(s, 89, 'hunger')).toBe(2);
    expect(statAt(s, 90, 'hunger')).toBe(1.5);
  });

  it('keeps fractional progress when going to sleep (awake → asleep)', () => {
    const s = pet();
    runTo(s, 15); // a third of the 45-min period done
    goToBed(s, at(s, 15));
    // The remaining two thirds of a 90-min period are 60 min → fires at minute 75.
    expect(statAt(s, 74, 'hunger')).toBe(2);
    expect(statAt(s, 75, 'hunger')).toBe(1.5);
  });

  it('keeps fractional progress when waking up (asleep → awake)', () => {
    const s = pet();
    goToBed(s, at(s, 0));
    runTo(s, 45); // half of the 90-min period done
    expect(wakeUp(s, at(s, 45)).ok).toBe(true);
    // The remaining half of a 45-min period is 22.5 min → fires on the 23rd minute (68), then every 45.
    expect(statAt(s, 67, 'hunger')).toBe(2);
    expect(statAt(s, 68, 'hunger')).toBe(1.5);
    expect(statAt(s, 113, 'hunger')).toBe(1);
  });

  it('never goes below 0', () => {
    const s = newborn();
    expect(statAt(s, 300, 'hunger')).toBe(0);
  });

  describe('hyperphagic', () => {
    it('decays every 36 min when awake with Happiness < 3', () => {
      const s = newborn({ type: 'hyperphagic' });
      expect(statAt(s, 35, 'hunger')).toBe(2);
      expect(statAt(s, 36, 'hunger')).toBe(1.5);
      expect(statAt(s, 72, 'hunger')).toBe(1);
    });

    it('uses the normal 45 min rate with Happiness ≥ 3', () => {
      const s = newborn({ type: 'hyperphagic' });
      setStats(s, { happiness: 3 });
      expect(statAt(s, 44, 'hunger')).toBe(2);
      expect(statAt(s, 45, 'hunger')).toBe(1.5);
    });

    it('uses the 90 min rate when asleep', () => {
      const s = pet('hyperphagic');
      goToBed(s, at(s, 0));
      expect(statAt(s, 89, 'hunger')).toBe(2);
      expect(statAt(s, 90, 'hunger')).toBe(1.5);
    });

    it('keeps fractional progress when Happiness drops below 3', () => {
      const s = newborn({ type: 'hyperphagic' });
      setStats(s, { happiness: 3 });
      runTo(s, 15); // a third of 45
      setStats(s, { happiness: 2.5 });
      // The remaining two thirds of 36 min are 24 min → fires at minute 39.
      expect(statAt(s, 38, 'hunger')).toBe(2);
      expect(statAt(s, 39, 'hunger')).toBe(1.5);
    });

    it('does not apply to other types', () => {
      const s = newborn({ type: 'regular' });
      expect(statAt(s, 36, 'hunger')).toBe(2);
    });
  });
});

describe('4.4 Hygiene', () => {
  it('decays 0.5 every 90 min awake', () => {
    const s = newborn();
    expect(statAt(s, 89, 'hygiene')).toBe(2);
    expect(statAt(s, 90, 'hygiene')).toBe(1.5);
    expect(statAt(s, 180, 'hygiene')).toBe(1);
  });

  it('decays 0.5 every 90 min asleep too', () => {
    const s = newborn();
    goToBed(s, at(s, 0));
    expect(statAt(s, 90, 'hygiene')).toBe(1.5);
    expect(statAt(s, 359, 'hygiene')).toBe(0.5);
    expect(statAt(s, 360, 'hygiene')).toBe(0);
  });

  it('never goes below 0', () => {
    const s = newborn();
    expect(statAt(s, 450, 'hygiene')).toBe(0);
  });
});
