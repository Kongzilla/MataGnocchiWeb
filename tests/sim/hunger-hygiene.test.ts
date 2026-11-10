import { describe, expect, it } from 'vitest';
import { goToBed, wakeUp } from '../../src/sim';
import { at, newborn, runTo, setStats, statAt } from '../helpers';

describe('4.2 Hunger', () => {
  it('decays 0.5 every 60 min awake, first one full period after birth', () => {
    const s = newborn();
    expect(statAt(s, 59, 'hunger')).toBe(2);
    expect(statAt(s, 60, 'hunger')).toBe(1.5);
    expect(statAt(s, 120, 'hunger')).toBe(1);
  });

  it('decays 0.5 every 180 min asleep', () => {
    const s = newborn();
    goToBed(s, at(s, 0));
    expect(statAt(s, 179, 'hunger')).toBe(2);
    expect(statAt(s, 180, 'hunger')).toBe(1.5);
  });

  it('keeps fractional progress when going to sleep (awake → asleep)', () => {
    const s = newborn();
    runTo(s, 30); // half of the 60-min period done
    goToBed(s, at(s, 30));
    // The remaining half of a 180-min period is 90 min → fires at minute 120.
    expect(statAt(s, 119, 'hunger')).toBe(2);
    expect(statAt(s, 120, 'hunger')).toBe(1.5);
  });

  it('keeps fractional progress when waking up (asleep → awake)', () => {
    const s = newborn();
    goToBed(s, at(s, 0));
    runTo(s, 90); // half of the 180-min period done
    expect(wakeUp(s, at(s, 90)).ok).toBe(true);
    // The remaining half of a 60-min period is 30 min → fires at minute 120, then every 60.
    expect(statAt(s, 119, 'hunger')).toBe(2);
    expect(statAt(s, 120, 'hunger')).toBe(1.5);
    expect(statAt(s, 180, 'hunger')).toBe(1);
  });

  it('never goes below 0', () => {
    const s = newborn();
    expect(statAt(s, 300, 'hunger')).toBe(0);
  });

  describe('hyperphagic', () => {
    it('decays every 45 min when awake with Happiness < 3', () => {
      const s = newborn({ type: 'hyperphagic' });
      expect(statAt(s, 44, 'hunger')).toBe(2);
      expect(statAt(s, 45, 'hunger')).toBe(1.5);
      expect(statAt(s, 90, 'hunger')).toBe(1);
    });

    it('uses the normal 60 min rate with Happiness ≥ 3', () => {
      const s = newborn({ type: 'hyperphagic' });
      setStats(s, { happiness: 3 });
      expect(statAt(s, 59, 'hunger')).toBe(2);
      expect(statAt(s, 60, 'hunger')).toBe(1.5);
    });

    it('uses the 180 min rate when asleep', () => {
      const s = newborn({ type: 'hyperphagic' });
      goToBed(s, at(s, 0));
      expect(statAt(s, 179, 'hunger')).toBe(2);
      expect(statAt(s, 180, 'hunger')).toBe(1.5);
    });

    it('keeps fractional progress when Happiness drops below 3', () => {
      const s = newborn({ type: 'hyperphagic' });
      setStats(s, { happiness: 3 });
      runTo(s, 30); // half of 60
      setStats(s, { happiness: 2.5 });
      // Remaining half of 45 min = 22.5 min → fires on the 23rd minute, at minute 53.
      expect(statAt(s, 52, 'hunger')).toBe(2);
      expect(statAt(s, 53, 'hunger')).toBe(1.5);
    });

    it('does not apply to other types', () => {
      const s = newborn({ type: 'regular' });
      expect(statAt(s, 45, 'hunger')).toBe(2);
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
