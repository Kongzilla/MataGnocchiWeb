import { describe, expect, it } from 'vitest';
import { frameAt } from '../../src/render/animation';
import type { PoseFrame } from '../../src/render/animation';
import type { Appearance } from '../../src/render/appearance';
import { composeAppearance } from '../../src/render/compose';
import type { DrawCommand } from '../../src/render/compose';
import { FRAME_MS, IDLE_TRIP, PET_SCREEN_ORIGIN, SCREEN_WIDTH } from '../../src/render/constants';
import { LIBRARY } from '../../src/render/sprites';
import { IDLE } from '../../src/render/sprites/gnocchi';
import {
  IDLE_TRIP_POSE,
  cycleFrames,
  cycleLength,
  idleTripFrame,
  idleTripInMiddle,
  tripCycle,
} from '../../src/render/sprites/idleTrip';
import type { TripCycle } from '../../src/render/sprites/idleTrip';
import { walkStep } from '../../src/render/sprites/walk';
import { HAIR_STYLES, PET_TYPES } from '../../src/sim/types';
import { noEffects } from '../../src/ui/effects';
import { sceneLayers } from '../../src/ui/scene';
import { pet } from '../helpers';

// The idle side trip (7.1): wait 2-8 s in the middle, walk to one side, stay 2-8 s, walk back.

const { pxPerFrame } = IDLE_TRIP;
const x = (f: PoseFrame) => f.offset?.[0] ?? 0;

function look(overrides: Partial<Appearance> = {}): Appearance {
  return {
    phase: 'alive',
    petType: 'regular',
    recolor: null,
    ageStage: 'old',
    hair: null,
    mustache: true,
    cane: true,
    statuses: {
      depressed: false,
      happy: true,
      blush: true,
      fit: true,
      dirty: true,
      tired: true,
      wired: false,
      ill: null,
    },
    asleep: false,
    inBed: false,
    action: null,
    actionStartedAt: null,
    art: 0,
    fame: 0,
    shaking: false,
    sneezing: false,
    ...overrides,
  };
}

const pixels = (c: Pick<DrawCommand, 'sprite' | 'x' | 'y'>) =>
  c.sprite.rows.flatMap((row, y) => [...row].flatMap((ch, i) => (ch === '.' ? [] : [[c.x + i, c.y + y] as const])));

/** Many cycles, from several idle clocks. */
const CYCLES: TripCycle[] = [0, 1234.5, 1_700_000_000_000, 98_765].flatMap((start) =>
  Array.from({ length: 2500 }, (_, loop) => tripCycle(start, loop)),
);

describe('a cycle', () => {
  it('idle in the middle, walk out 4 px a frame facing the way, stay in front view, walk back facing the middle', () => {
    for (const c of CYCLES.slice(0, 300)) {
      const frames = cycleFrames(c);
      const dir = c.side === 'right' ? 1 : -1;
      const far = dir * pxPerFrame * c.steps;
      const wait = frames.slice(0, c.waitFrames);
      const out = frames.slice(c.waitFrames, c.waitFrames + c.steps);
      const there = frames.slice(c.waitFrames + c.steps, c.waitFrames + c.steps + c.stayFrames);
      const back = frames.slice(c.waitFrames + c.steps + c.stayFrames);
      const label = JSON.stringify(c);

      expect(frames, label).toHaveLength(cycleLength(c));
      expect(wait, label).toEqual(wait.map((_, i) => IDLE.frames[i % 8]));
      expect(out.map(x), label).toEqual(out.map((_, k) => dir * pxPerFrame * (k + 1)));
      expect(there.map(x), label).toEqual(there.map(() => far));
      expect(back.map(x), label).toEqual(back.map((_, k) => far - dir * pxPerFrame * (k + 1)));
      expect(x(back.at(-1)!), label).toBe(0); // back in the middle as the cycle ends
      // Walking: the walk's steps, facing the way it goes (left means flipped).
      expect(
        out.map(({ offset, flip, ...rest }) => rest),
        label,
      ).toEqual(out.map((_, k) => walkStep(k % 4)));
      for (const f of out) expect(f.flip ?? false, label).toBe(dir < 0);
      for (const f of back) expect(f.flip ?? false, label).toBe(dir > 0);
      // Over there: the idle bob and blink, in front view, from its first frame.
      expect(
        there.map(({ offset, ...rest }) => rest),
        label,
      ).toEqual(there.map((_, k) => IDLE.frames[k % 8]));
      for (const f of frames) expect(f.offset?.[1] ?? 0, label).toBe(0);
    }
  });

  it('waits and stays of 2 to 8 s, either side, 2 to 14 steps: every value about as often as the others', () => {
    const spread = (values: number[], from: number, to: number) => {
      const counts = new Map<number, number>();
      for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
      expect([...counts.keys()].sort((a, b) => a - b)).toEqual(
        Array.from({ length: to - from + 1 }, (_, i) => from + i),
      );
      const even = values.length / counts.size;
      for (const n of counts.values()) expect(Math.abs(n - even) / even).toBeLessThan(0.15);
    };
    spread(
      CYCLES.map((c) => c.waitFrames),
      4,
      16,
    );
    spread(
      CYCLES.map((c) => c.stayFrames),
      4,
      16,
    );
    spread(
      CYCLES.map((c) => c.steps),
      2,
      14,
    );
    spread(
      CYCLES.map((c) => (c.side === 'right' ? 1 : 0)),
      0,
      1,
    );
    expect(4 * FRAME_MS).toBe(2000);
    expect(16 * FRAME_MS).toBe(8000);
  });

  it('a hash of the idle clock’s start and the cycle number: the same every time, different for another start', () => {
    expect(tripCycle(1234.5, 7)).toEqual(tripCycle(1234.5, 7));
    const a = Array.from({ length: 20 }, (_, loop) => tripCycle(1000, loop));
    const b = Array.from({ length: 20 }, (_, loop) => tripCycle(2000, loop));
    expect(a).not.toEqual(b);
  });
});

describe('playing the cycles', () => {
  it('one after the other from the idle clock’s start, beginning in the middle', () => {
    const start = 5000;
    const expected = Array.from({ length: 30 }, (_, loop) => cycleFrames(tripCycle(start, loop))).flat();
    expect(idleTripFrame(start, -300)).toBe(IDLE.frames[0]);
    // Every frame, then some again in any order (the answer doesn't depend on the last question).
    const times = [...expected.keys(), 400, 3, 250, 0, 399];
    for (const i of times) expect(idleTripFrame(start, i * FRAME_MS + 250), `frame ${i}`).toEqual(expected[i]);
  });

  it('the gallery’s animation is what an idle clock started at 0 plays', () => {
    expect(IDLE_TRIP_POSE.frames.length).toBe(
      Array.from({ length: IDLE_TRIP.sampleCycles }, (_, l) => cycleLength(tripCycle(0, l))).reduce((s, n) => s + n),
    );
    IDLE_TRIP_POSE.frames.forEach((_, i) => {
      expect(idleTripFrame(0, i * FRAME_MS)).toEqual(frameAt(IDLE_TRIP_POSE, 0, i * FRAME_MS));
    });
  });
});

describe('on the screen', () => {
  /** Walking up to the farthest point on both sides, and idling there. */
  const farthest = (steps: number): PoseFrame[] =>
    (['left', 'right'] as const).flatMap((side) => {
      const c: TripCycle = { waitFrames: 0, side, steps, stayFrames: 8 };
      return cycleFrames(c).slice(steps - 4, steps + 8);
    });
  const reach = (frames: PoseFrame[], shaking: boolean) => {
    let lo = Number.POSITIVE_INFINITY;
    let hi = Number.NEGATIVE_INFINITY;
    for (const petType of PET_TYPES)
      for (const hair of [null, ...HAIR_STYLES])
        for (const f of frames)
          for (const shake of shaking ? [-1, 1] : [0])
            for (const c of composeAppearance(look({ petType, hair, shaking }), f, LIBRARY, PET_SCREEN_ORIGIN, {
              shift: [shake, 0],
            }))
              for (const [px] of pixels(c)) {
                lo = Math.min(lo, px);
                hi = Math.max(hi, px);
              }
    return { lo, hi };
  };

  it('at its farthest, every type × haircut, shaking its head or not, stays clear of both edges; a step more would touch', () => {
    const max = IDLE_TRIP.steps[1];
    for (const shaking of [false, true]) {
      const { lo, hi } = reach(farthest(max), shaking);
      expect(lo).toBeGreaterThan(0);
      expect(hi).toBeLessThan(SCREEN_WIDTH - 1);
    }
    const beyond = reach(farthest(max + 1), true);
    expect(beyond.lo <= 0 || beyond.hi >= SCREEN_WIDTH - 1).toBe(true);
  }, 30_000);

  it('the pet never reaches the bars', () => {
    const s = pet();
    const hud = new Set(
      sceneLayers({ state: s, gameNow: s.lastTickAt, realNow: 0, effects: noEffects() }).overlay.flatMap((c) =>
        pixels(c).map(([px, py]) => px * 1000 + py),
      ),
    );
    expect(hud.size).toBeGreaterThan(0);
    const frames = [...farthest(IDLE_TRIP.steps[1]), ...IDLE.frames];
    const clashes: string[] = [];
    for (const petType of PET_TYPES)
      for (const hair of HAIR_STYLES)
        for (const f of frames)
          for (const c of composeAppearance(look({ petType, hair, shaking: true }), f, LIBRARY, PET_SCREEN_ORIGIN))
            for (const [px, py] of pixels(c)) if (hud.has(px * 1000 + py)) clashes.push(`${petType} ${hair}`);
    expect([...new Set(clashes)]).toEqual([]);
  }, 30_000);
});

describe('the middle of the screen, where the birthday cake waits for the pet (8.5)', () => {
  it('only while it idles in the middle in front view: not walking out or back, nor at the far end', () => {
    const start = 123_456;
    for (let loop = 0; loop < 3; loop++) {
      const first = Array.from({ length: loop }, (_, l) => cycleLength(tripCycle(start, l))).reduce((a, b) => a + b, 0);
      const c = tripCycle(start, loop);
      for (let i = 0; i < cycleLength(c); i++) {
        const elapsed = (first + i) * FRAME_MS;
        const f = idleTripFrame(start, elapsed);
        const middle = x(f) === 0 && f.view !== 'side' && !f.flip;
        expect(idleTripInMiddle(start, elapsed)).toBe(i < c.waitFrames);
        if (i < c.waitFrames) expect(middle).toBe(true);
      }
    }
  });
});
