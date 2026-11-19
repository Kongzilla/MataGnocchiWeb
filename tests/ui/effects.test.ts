import { describe, expect, it } from 'vitest';
import { DEPARTURE_MS, DEPARTURE_STEP_PX, HATCH_POP_MS } from '../../src/ui/constants';
import { departureOffset, eggWobbleOffset, hatchPopFrame, headShakeOffset } from '../../src/ui/effects';

describe('cosmetic effects (real time, 500 ms frames)', () => {
  it('head shake: left, right, left, right, then still (2 s)', () => {
    const at = 10_000;
    expect([0, 499, 500, 1000, 1500, 1999].map((t) => headShakeOffset(at, at + t))).toEqual([-1, -1, 1, -1, 1, 1]);
    expect(headShakeOffset(at, at + 2000)).toBe(0);
    expect(headShakeOffset(at, at - 1)).toBe(0);
    expect(headShakeOffset(null, at)).toBe(0);
  });

  it('egg wobble loops', () => {
    expect([0, 500, 1000, 1500, 2000].map(eggWobbleOffset)).toEqual([0, -1, 0, 1, 0]);
  });

  it('hatching pop: jump, pop, done after 1 s', () => {
    expect(HATCH_POP_MS).toBe(1000);
    expect([0, 500, 999, 1000].map((t) => hatchPopFrame(0, t))).toEqual([0, 1, 1, null]);
    expect(hatchPopFrame(null, 0)).toBeNull();
  });

  it('departure: one step right per frame, off screen after 3 s', () => {
    expect(DEPARTURE_MS).toBe(3000);
    expect([0, 499, 500, 2999, 3000, 9000].map((t) => departureOffset(0, t))).toEqual([
      0,
      0,
      DEPARTURE_STEP_PX,
      5 * DEPARTURE_STEP_PX,
      6 * DEPARTURE_STEP_PX,
      6 * DEPARTURE_STEP_PX,
    ]);
  });
});
