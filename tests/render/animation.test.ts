import { describe, expect, it } from 'vitest';
import { frameAt, frameIndex } from '../../src/render/animation';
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
