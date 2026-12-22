import { describe, expect, it } from 'vitest';
import { BACK_HOME, DEPARTURE_MS, GHOST_RISE_MS, GHOST_RISE_OFFSETS, HATCH_POP_MS } from '../../src/ui/constants';
import {
  actionClock,
  ghostRiseOffset,
  backHomeSprite,
  hatchPopFrame,
  headShakeOffset,
  idleClock,
  isHeadShaking,
} from '../../src/ui/effects';

describe('idleClock (7.1, 9.5)', () => {
  it('starts when the idle trip pose begins, is kept while it plays, and is dropped for any other pose', () => {
    expect(idleClock(null, true, 50)).toBe(50);
    expect(idleClock(50, true, 999_999)).toBe(50);
    expect(idleClock(50, false, 60)).toBeNull();
    expect(idleClock(null, false, 60)).toBeNull();
  });
});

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
    expect([-1, 0, 1999, 2000].map((t) => isHeadShaking(at, at + t))).toEqual([false, true, true, false]);
    expect(isHeadShaking(null, at)).toBe(false);
  });

  it('hatching (pose.hatch): jump, pop, done after 1 s', () => {
    expect(HATCH_POP_MS).toBe(1000);
    expect([0, 500, 999, 1000].map((t) => hatchPopFrame(0, t))).toEqual([0, 1, 1, null]);
    expect(hatchPopFrame(null, 0)).toBeNull();
  });

  it('the sparkle of a new haircut (5.9): two frames, done after 1 s', () => {
    const [first, second] = BACK_HOME.stars;
    const at = (t: number) => backHomeSprite({ look: 'stars', at: 0 }, t);
    expect([-1, 0, 499, 500, 999, 1000].map(at)).toEqual([null, first, first, second, second, null]);
    expect(backHomeSprite(null, 0)).toBeNull();
  });

  it('the crosses of a cure (4.10): two frames twice, done after 2 s', () => {
    const [first, second] = BACK_HOME.crosses;
    const at = (t: number) => backHomeSprite({ look: 'crosses', at: 0 }, t);
    expect([0, 500, 1000, 1500, 1999, 2000].map(at)).toEqual([first, second, first, second, second, null]);
  });

  it('a stream’s result (5.8): two frames twice, done after 2 s, like the cure', () => {
    for (const look of ['climb', 'viral', 'badBuzz'] as const) {
      const [first, second] = BACK_HOME[look];
      expect(BACK_HOME[look]).toEqual([first, second, first, second]);
      expect(first, look).toBe(`fx.fame.${look}.1`);
      expect(second, look).toBe(`fx.fame.${look}.2`);
      const at = (t: number) => backHomeSprite({ look, at: 0 }, t);
      expect([0, 500, 1000, 1500, 1999, 2000].map(at), look).toEqual([first, second, first, second, second, null]);
    }
  });

  it('the farewell (pose.farewell) lasts 17.5 s', () => {
    expect(DEPARTURE_MS).toBe(17_500);
  });

  it('the ghost rises faster and faster, off the screen after 3 s, and stays there', () => {
    expect(GHOST_RISE_MS).toBe(3000);
    expect(ghostRiseOffset(null, 0)).toBeNull();
    const at = 10_000;
    expect(
      [-100, 0, 499, 500, 1000, 1500, 2000, 2500, 2999, 3000, 9000].map((t) => ghostRiseOffset(at, at + t)),
    ).toEqual([-3, -3, -3, -9, -19, -34, -56, -90, -90, -90, -90]);
    // Each step longer than the one before.
    const steps = GHOST_RISE_OFFSETS.map((y, i) => (GHOST_RISE_OFFSETS[i - 1] ?? 0) - y);
    for (let i = 1; i < steps.length; i++) expect(steps[i]).toBeGreaterThan(steps[i - 1]!);
  });
});
