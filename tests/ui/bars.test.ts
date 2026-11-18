import { describe, expect, it } from 'vitest';
import { BAR_STATS } from '../../src/sim';
import { STAT_ROWS, barRecolor, barSegments } from '../../src/ui/bars';

describe('stat bars (spec 2)', () => {
  it('5 segments, x.5 is a half-filled segment', () => {
    expect(barSegments(0)).toEqual(['empty', 'empty', 'empty', 'empty', 'empty']);
    expect(barSegments(0.5)).toEqual(['half', 'empty', 'empty', 'empty', 'empty']);
    expect(barSegments(2.5)).toEqual(['full', 'full', 'half', 'empty', 'empty']);
    expect(barSegments(5)).toEqual(['full', 'full', 'full', 'full', 'full']);
  });

  it('every 0–5 stat has a row, in the order of spec 2', () => {
    expect(STAT_ROWS.map((r) => r.stat)).toEqual(BAR_STATS);
  });

  it('green bars keep their color, the others swap it', () => {
    expect(barRecolor('health')).toBeNull();
    expect(barRecolor('energy')).toEqual({ l: 'y' });
  });
});
