import { describe, expect, it } from 'vitest';
import { DEPARTURE_MS, DEPARTURE_STEP_PX, HATCH_POP_MS } from '../../src/ui/constants';
import { actionClock, departureOffset, eggWobbleOffset, hatchPopFrame, headShakeOffset } from '../../src/ui/effects';

describe('actionClock (9.5)', () => {
  it('starts a new action’s pose now, or as far back as it has run in game time', () => {
    expect(actionClock(null, 1000, 1000, 50)).toEqual({ actionStartedAt: 1000, realStartedAt: 50 });
    expect(actionClock(null, 1000, 4000, 50_000)).toEqual({ actionStartedAt: 1000, realStartedAt: 47_000 });
    expect(actionClock(null, 1000, 900, 50)).toEqual({ actionStartedAt: 1000, realStartedAt: 50 }); // never ahead
  });

  it('keeps the clock while the same action runs, restarts it for another one, drops it without one', () => {
    const c = { actionStartedAt: 1000, realStartedAt: 50 };
    expect(actionClock(c, 1000, 999_999, 999_999)).toBe(c);
    expect(actionClock(c, 2000, 2000, 80)).toEqual({ actionStartedAt: 2000, realStartedAt: 80 });
    expect(actionClock(c, null, 2000, 80)).toBeNull();
  });
});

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
