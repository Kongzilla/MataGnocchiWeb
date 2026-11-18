import { describe, expect, it } from 'vitest';
import { HOUR_MS, MINUTE_MS } from '../../src/sim';
import { formatCountdown } from '../../src/ui/format';

describe('cooldown countdown', () => {
  it('minutes and seconds below one hour, rounded up to the second', () => {
    expect(formatCountdown(5 * MINUTE_MS - 1)).toBe('5:00');
    expect(formatCountdown(4 * MINUTE_MS + 59_000)).toBe('4:59');
    expect(formatCountdown(1)).toBe('0:01');
    expect(formatCountdown(0)).toBe('0:00');
    expect(formatCountdown(-5)).toBe('0:00');
  });

  it('hours and minutes from one hour on', () => {
    expect(formatCountdown(3 * HOUR_MS)).toBe('3h 00m');
    expect(formatCountdown(HOUR_MS + 5 * MINUTE_MS + 30_000)).toBe('1h 05m');
    expect(formatCountdown(HOUR_MS)).toBe('1h 00m');
    expect(formatCountdown(HOUR_MS - 1)).toBe('1h 00m'); // rounded up
    expect(formatCountdown(HOUR_MS - 1000)).toBe('59:59');
  });
});
