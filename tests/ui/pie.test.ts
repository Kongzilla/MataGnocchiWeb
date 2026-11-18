import { describe, expect, it } from 'vitest';
import { PIE_SIZE, PIE_STEPS } from '../../src/ui/constants';
import { pieSprite, pieStep } from '../../src/ui/pie';

const count = (fraction: number, key: string) => pieSprite(fraction).rows.join('').split(key).length - 1;

describe('busy clock pie (9.4)', () => {
  it('starts full and ends empty', () => {
    expect(count(1, 'w')).toBe(0);
    expect(count(1, 'u')).toBeGreaterThan(100);
    expect(count(0, 'u')).toBe(0);
    expect(pieSprite(1).width).toBe(PIE_SIZE);
  });

  it('empties in a sweep: the filled area never grows as time passes', () => {
    let prev = Infinity;
    for (let step = PIE_STEPS; step >= 0; step--) {
      const filled = count(step / PIE_STEPS, 'u');
      expect(filled).toBeLessThanOrEqual(prev);
      prev = filled;
    }
  });

  it('half time: the elapsed half (swept clockwise from 12 o\'clock, so the right one) is empty', () => {
    const rows = pieSprite(0.5).rows;
    const mid = (PIE_SIZE - 1) / 2;
    expect(rows[mid + 2]![2]).toBe('u');
    expect(rows[mid + 2]![PIE_SIZE - 3]).toBe('w');
  });

  it('anything left shows at least one step; sprites are built once per step', () => {
    expect(pieStep(0.0001)).toBe(1);
    expect(pieStep(0)).toBe(0);
    expect(pieStep(2)).toBe(PIE_STEPS);
    expect(pieSprite(0.5)).toBe(pieSprite(0.5));
  });
});
