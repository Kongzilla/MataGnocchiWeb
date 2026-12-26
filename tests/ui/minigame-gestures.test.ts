import { describe, expect, it } from 'vitest';
import { DRAG } from '../../src/ui/constants';
import { droppedOn, heldAt, rubTo, slideAt, touchBox } from '../../src/ui/minigame/gestures';
import type { Box, Hold, Rub } from '../../src/ui/minigame/gestures';
import { stageLayout } from '../../src/ui/minigame/stage';
import type { Point } from '../../src/render/sprite';

// Dragging and rubbing on the minigame stage (milestone 12).

/** The strokes of a rub that goes through these points. */
function strokes(from: Point, ...points: Point[]): number {
  let rub: Rub = { from, dir: null, strokes: 0 };
  for (const p of points) rub = rubTo(rub, p);
  return rub.strokes;
}

describe('rubbing', () => {
  it('one long swipe is one stroke, however many points it has', () => {
    expect(strokes([0, 0], [100, 0])).toBe(1);
    expect(strokes([0, 0], ...Array.from({ length: 100 }, (_, i): Point => [i + 1, i % 3]))).toBe(1);
  });

  it('there and back and there is 3 strokes', () => {
    expect(strokes([0, 0], [12, 0], [0, 0], [12, 0])).toBe(3);
    const slowly: Point[] = [];
    for (let x = 1; x <= 12; x++) slowly.push([x, 0]);
    for (let x = 11; x >= 0; x--) slowly.push([x, 0]);
    for (let x = 1; x <= 12; x++) slowly.push([x, 0]);
    expect(strokes([0, 0], ...slowly)).toBe(3);
  });

  it('trembling by 9 px is none, 10 px is one', () => {
    expect(strokes([0, 0], [9, 0], [0, 0], [0, 9], [-9, 0])).toBe(0);
    expect(strokes([0, 0], [10, 0])).toBe(1);
  });

  it('trembling at the end of a stroke adds none', () => {
    expect(strokes([0, 0], [20, 0], [11, 0], [20, 0], [11, 0], [20, 0])).toBe(1);
  });

  it('two turns of a circle of radius 8 are at least 3 strokes', () => {
    const turn: Point[] = [];
    for (let deg = 10; deg <= 720; deg += 10) {
      const a = (deg * Math.PI) / 180;
      turn.push([Math.round(8 * Math.cos(a)), Math.round(8 * Math.sin(a))]);
    }
    expect(strokes([8, 0], ...turn)).toBeGreaterThanOrEqual(3);
  });

  it('a rub that starts sideways then goes up and down still counts', () => {
    expect(strokes([0, 0], [10, 0], [10, 12], [10, 0], [10, 12])).toBe(4);
  });
});

describe('dragging', () => {
  const HOLD: Hold = { item: 'box', orientation: 'upright', home: [40, 100], start: [45, 105], at: [45, 105] };
  const SIZE: Point = [10, 20];
  const TARGET: Box = [50, 50, 20, 10];

  it('the item follows the pointer, held where it was taken', () => {
    expect(heldAt(HOLD)).toEqual([40, 100]);
    expect(heldAt({ ...HOLD, at: [55, 100] })).toEqual([50, 95]);
  });

  it(`a drop ${DRAG.dropMargin} px beside the target counts, one more doesn't`, () => {
    // Taken by its corner, so that the item's centre is far from the target.
    const dropAt = (at: Point) => droppedOn({ ...HOLD, home: [0, 0], start: [400, 400], at }, SIZE, TARGET);
    expect(DRAG.dropMargin).toBe(8);
    for (const [near, far] of [
      [
        [42, 55],
        [41, 55],
      ],
      [
        [77, 55],
        [78, 55],
      ],
      [
        [60, 42],
        [60, 41],
      ],
      [
        [60, 67],
        [60, 68],
      ],
    ] as [Point, Point][]) {
      expect(dropAt(near)).toBe(true);
      expect(dropAt(far)).toBe(false);
    }
  });

  it("the item's centre on the target counts too, wherever the finger is", () => {
    // Centre at home + (5, 10) + the drag.
    const drop = (at: Point) => droppedOn({ ...HOLD, home: [0, 0], start: [200, 200], at }, SIZE, TARGET);
    expect(drop([255, 245])).toBe(true); // centre at (60, 55)
    expect(drop([255, 270])).toBe(false);
  });

  it('a slide back is home after 200 ms, on whole pixels all the way', () => {
    const slide = { item: 'box', from: [10, 31] as Point, startedAt: 1000 };
    expect(slideAt(slide, [40, 100], 1000)).toEqual([10, 31]);
    const half = slideAt(slide, [40, 100], 1000 + DRAG.slideBackMs / 2)!;
    expect(half.every(Number.isInteger)).toBe(true);
    expect(half[1]).toBeGreaterThan(31);
    expect(half[1]).toBeLessThan(100);
    expect(slideAt(slide, [40, 100], 1199)).not.toBeNull();
    expect(slideAt(slide, [40, 100], 1200)).toBeNull();
  });

  it('a small item answers over 48 css px at every scale, around the same centre', () => {
    for (const [w, h, dpr] of [
      [320, 568, 2],
      [390, 750, 3],
      [844, 390, 3],
      [1920, 1080, 1],
      [300, 600, 2],
    ] as const) {
      const layout = stageLayout(w, h, dpr);
      const [x, y, width, height] = touchBox([30, 40, 9, 12], layout);
      expect(width * layout.scale).toBeGreaterThanOrEqual(48);
      expect(height * layout.scale).toBeGreaterThanOrEqual(48);
      expect([x + width / 2, y + height / 2]).toEqual([34.5, 46]);
    }
  });

  it('a big item answers over itself', () => {
    expect(touchBox([30, 40, 60, 50], stageLayout(390, 750, 3))).toEqual([30, 40, 60, 50]);
  });
});
