import { describe, expect, it } from 'vitest';
import { HOUR_MS, MINUTE_MS } from '../../src/sim';
import { formatCountdown, formatJobLevel, formatMoney, minutesLeft } from '../../src/ui/format';

describe('job level (5.8, 9.3)', () => {
  it('"Lv" then the level', () => {
    expect(formatJobLevel(0)).toBe('Lv 0');
    expect(formatJobLevel(4)).toBe('Lv 4');
    expect(formatJobLevel(10)).toBe('Lv 10');
  });
});

describe('money (9.2, 9.3)', () => {
  it('the whole number of coins, as on the Money row and in a menu title', () => {
    expect(formatMoney(0)).toBe('0');
    expect(formatMoney(12)).toBe('12');
    expect(formatMoney(123_456)).toBe('123456');
  });
});

describe('minutes left beside the busy clock (9.4)', () => {
  it('whole minutes, rounded down, then "m"; nothing under a minute', () => {
    expect(minutesLeft(12 * MINUTE_MS)).toBe('12m');
    expect(minutesLeft(13 * MINUTE_MS - 1)).toBe('12m');
    expect(minutesLeft(HOUR_MS + 30 * MINUTE_MS)).toBe('90m');
    expect(minutesLeft(MINUTE_MS)).toBe('1m');
    expect(minutesLeft(MINUTE_MS - 1)).toBeNull();
    expect(minutesLeft(0)).toBeNull();
  });
});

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
