import { describe, expect, it } from 'vitest';
import { fittedFrameIndex, frameAt, frameIndex, poseFrameAt, sequence } from '../../src/render/animation';
import { FRAME_MS } from '../../src/render/constants';
import { fitScale } from '../../src/render/layout';
import { IDLE } from '../../src/render/sprites/gnocchi';

describe('frame selection (7.1: 1 frame per 500 ms)', () => {
  it('uses 500 ms frames', () => {
    expect(FRAME_MS).toBe(500);
  });

  it('picks the frame from elapsed time and loops', () => {
    expect(frameIndex(8, 0)).toBe(0);
    expect(frameIndex(8, 499)).toBe(0);
    expect(frameIndex(8, 500)).toBe(1);
    expect(frameIndex(8, 3999)).toBe(7);
    expect(frameIndex(8, 4000)).toBe(0);
    expect(frameIndex(8, 4000 * 1000 + 1500)).toBe(3);
    expect(frameIndex(1, 123_456)).toBe(0);
  });

  it('shows frame 0 before the start (clock moved back) and rejects empty animations', () => {
    expect(frameIndex(8, -1)).toBe(0);
    expect(frameIndex(8, Number.NaN)).toBe(0);
    expect(() => frameIndex(0, 100)).toThrow();
  });

  it('frameAt counts from the animation start, whatever the call rate', () => {
    const anim = { frames: ['a', 'b', 'c'] };
    const start = 1_000_000;
    expect(frameAt(anim, start, start)).toBe('a');
    expect(frameAt(anim, start, start + 500)).toBe('b');
    expect(frameAt(anim, start, start + 1499)).toBe('c');
    expect(frameAt(anim, start, start + 1500)).toBe('a');
    // A long gap (throttled tab) lands on the right frame directly.
    expect(frameAt(anim, start, start + 3_600_000 + 500)).toBe('b');
  });
});

describe('poses timed to their action, fitted to a shorter action', () => {
  it('an action as long as the pose shows every frame, like frameIndex', () => {
    for (const elapsed of [-1, 0, 499, 500, 1999, 2500, 29_999, 30_000])
      expect(fittedFrameIndex(60, elapsed, 30_000), `${elapsed} ms`).toBe(frameIndex(60, elapsed));
  });

  it('half as long: still one frame per 500 ms, every other frame of the pose, through to its end', () => {
    const shown = (frames: number, actionMs: number) =>
      Array.from({ length: actionMs / FRAME_MS }, (_, k) => fittedFrameIndex(frames, k * FRAME_MS + 250, actionMs));
    expect(shown(60, 15_000)).toEqual(Array.from({ length: 30 }, (_, k) => 2 * k)); // a burger: frames 0 to 58
    expect(shown(10, 2_500)).toEqual([0, 2, 4, 6, 8]); // coffee, water, ketchup
    expect(shown(6, 1_500)).toEqual([0, 2, 4]); // washing hands
  });

  it('rejects an action with no length', () => {
    expect(() => fittedFrameIndex(10, 0, 0)).toThrow();
  });

  it('poseFrameAt fits only a pose timed to its action, and only when the action length is known', () => {
    const frames = ['a', 'b', 'c', 'd'];
    const start = 1_000;
    expect(poseFrameAt({ frames, timedToAction: true }, start, start + 500, 1_000)).toBe('c');
    expect(poseFrameAt({ frames, timedToAction: true }, start, start + 500)).toBe('b');
    expect(poseFrameAt({ frames }, start, start + 500, 1_000)).toBe('b');
  });
});

describe('looping sub-sequences', () => {
  // Two short loops: "a b" for 2 s (4 frames), then "x y z" for 1.5 s (3 frames).
  const cycle = sequence([
    { frames: ['a', 'b'], ms: 2000 },
    { frames: ['x', 'y', 'z'], ms: 1500 },
  ]);

  it('repeats each segment’s loop for its time, then moves to the next', () => {
    expect(cycle).toEqual(['a', 'b', 'a', 'b', 'x', 'y', 'z']);
    // A segment shorter than its loop is cut short.
    expect(sequence([{ frames: ['a', 'b', 'c'], ms: 1000 }])).toEqual(['a', 'b']);
  });

  it('switches segments from elapsed time alone, and loops the whole cycle', () => {
    const anim = { frames: cycle };
    const start = 5_000_000;
    expect(frameAt(anim, start, start + 1999)).toBe('b');
    expect(frameAt(anim, start, start + 2000)).toBe('x');
    expect(frameAt(anim, start, start + 3499)).toBe('z');
    expect(frameAt(anim, start, start + 3500)).toBe('a');
    // An hour later (a throttled or hidden tab): 3 600 000 ms = 1028 cycles of 3500 ms + 2000 ms.
    expect(frameAt(anim, start, start + 3_600_000)).toBe('x');
  });

  it('rejects segments that are not a whole number of frames, empty segments and empty sequences', () => {
    expect(() => sequence([{ frames: ['a'], ms: 750 }])).toThrow(/multiple of 500/);
    expect(() => sequence([{ frames: ['a'], ms: 0 }])).toThrow();
    expect(() => sequence([{ frames: [], ms: 500 }])).toThrow();
    expect(() => sequence([])).toThrow();
  });
});

describe('idle animation', () => {
  it('bobs on every other frame and blinks once per loop', () => {
    expect(IDLE.frames).toHaveLength(8);
    IDLE.frames.forEach((f, i) => {
      const trunk = f.body.find((p) => p.id === 'gnocchi.trunk')!;
      expect(trunk.offset?.[1] ?? 0, `frame ${i}`).toBe(i % 2);
      // The legs never move: the feet stay on the ground.
      expect(f.body.find((p) => p.id === 'gnocchi.legs')!.offset).toBeUndefined();
    });
    expect(IDLE.frames.map((f) => f.eyes)).toEqual(['open', 'open', 'open', 'open', 'open', 'open', 'closed', 'open']);
  });
});

describe('integer scale', () => {
  it('is the largest integer that fits, at least 1', () => {
    expect(fitScale(800, 720, 160, 144)).toBe(5);
    expect(fitScale(799, 720, 160, 144)).toBe(4);
    expect(fitScale(360, 2000, 160, 144)).toBe(2);
    expect(fitScale(100, 100, 160, 144)).toBe(1);
  });
});
