import { describe, expect, it } from 'vitest';
import { BIRTHDAY_BAR_DARK, birthdayBarSprite, birthdayDotColumn } from '../../src/ui/birthdayBar';
import { BAR_SEGMENTS, BAR_SEGMENT_STEP, BAR_SEGMENT_WIDTH, BIRTHDAY_BAR } from '../../src/ui/constants';

// The birthday bar (9.2): a thin grey line as wide as the stat bars, a tick at its right end, a round
// dot on it. No outlines; the tick and the dot turn bright white on the dark page.

const { lineWidth, height, margin } = BIRTHDAY_BAR;
const column = (rows: readonly string[], x: number) => rows.map((r) => r[x]).join('');
/** Sprite column of a line column. */
const sx = (x: number) => x + margin;

describe('the birthday bar (9.2)', () => {
  it('the line is exactly as wide as a stat bar of 5 segments', () => {
    expect(lineWidth).toBe((BAR_SEGMENTS - 1) * BAR_SEGMENT_STEP + BAR_SEGMENT_WIDTH);
    expect(lineWidth).toBe(34);
  });

  it('a 1 px grey line and a 1 px upright tick at its right end, no outlines', () => {
    const { rows, width } = birthdayBarSprite(0.5);
    expect({ width, height: rows.length }).toEqual({ width: lineWidth + 2 * margin, height });
    expect(rows.join('')).toMatch(/^[.gk]+$/);
    expect(column(rows, sx(5))).toBe('.g.');
    expect(column(rows, sx(lineWidth - 1))).toBe('kkk');
    expect(column(rows, sx(-1))).toBe('...');
    expect(column(rows, sx(lineWidth))).toBe('...');
  });

  it('a small square dot, 3×3, centered on the line', () => {
    const { rows } = birthdayBarSprite(0.5);
    const x = sx(birthdayDotColumn(0.5));
    expect(rows.map((r) => r.slice(x - 1, x + 2))).toEqual(['kkk', 'kkk', 'kkk']);
  });

  it('the tick and the dot are bright white on the dark page; the line stays grey', () => {
    expect(BIRTHDAY_BAR_DARK).toEqual({ k: 'w' });
  });

  it('from the line’s first column to the tick, one pixel at a time; on the tick only when the cake is waiting', () => {
    expect(birthdayDotColumn(0)).toBe(0);
    expect(birthdayDotColumn(1)).toBe(lineWidth - 1);
    expect(birthdayDotColumn(0.9999)).toBe(lineWidth - 2);
    let last = 0;
    for (let i = 0; i <= 1000; i++) {
      const c = birthdayDotColumn(i / 1000);
      expect(c - last).toBeLessThanOrEqual(1);
      expect(c).toBeGreaterThanOrEqual(last);
      last = c;
    }
    // Whole at both ends, inside the sprite's blank margins.
    expect(birthdayBarSprite(0).rows.map((r) => r.slice(0, 3))).toEqual(['kkk', 'kkk', 'kkk']);
    expect(column(birthdayBarSprite(1).rows, sx(lineWidth - 1))).toBe('kkk');
  });
});
