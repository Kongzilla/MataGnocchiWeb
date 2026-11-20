import { describe, expect, it } from 'vitest';
import { FRAME_MS, SCREEN_WIDTH } from '../../src/render/constants';
import { sceneryCommands, scrollShift } from '../../src/render/scenery';
import type { Scenery, SceneryLayer } from '../../src/render/scenery';
import { buildLibrary, defineSprite } from '../../src/render/sprite';

const block = (name: string, width: number) =>
  defineSprite({ name, origin: [0, 0], rows: ['l'.repeat(width), 'L'.repeat(width)] });
const lib = buildLibrary([block('sky', SCREEN_WIDTH), block('tree', 10), block('bush', 6)]);

const park: Scenery = {
  name: 'park',
  layers: [
    { depth: 'back', items: [{ id: 'sky', x: 0, y: 0 }] },
    { depth: 'back', items: [{ id: 'tree', x: 20, y: 40 }], pxPerFrame: 2, loopWidth: 200 },
    { depth: 'front', items: [{ id: 'bush', x: 150, y: 130 }], pxPerFrame: 4, loopWidth: 200 },
    { depth: 'front', items: [{ id: 'not.drawn.yet', x: 0, y: 0 }] },
  ],
};
const xs = (depth: 'back' | 'front', elapsed: number, name: string) =>
  sceneryCommands(park, depth, elapsed, lib)
    .filter((c) => c.sprite.name === name)
    .map((c) => c.x);

describe('scrolling scenery (7.1)', () => {
  it('moves one step per 500 ms frame, from elapsed time', () => {
    const layer = park.layers[1]!;
    expect(scrollShift(layer, 0)).toBe(0);
    expect(scrollShift(layer, FRAME_MS - 1)).toBe(0);
    expect(scrollShift(layer, FRAME_MS)).toBe(2);
    expect(scrollShift(layer, 10 * FRAME_MS + 1)).toBe(20);
    expect(scrollShift(layer, -5000)).toBe(0); // before the start (clock moved back)
    expect(xs('back', 0, 'tree')).toEqual([20]);
    expect(xs('back', 3 * FRAME_MS, 'tree')).toEqual([14]);
  });

  it('wraps around every loopWidth pixels, keeping only the copies on screen', () => {
    // After 15 frames the tree is at 20 − 30 = −10: just off the left edge, its next copy at 190.
    expect(xs('back', 15 * FRAME_MS, 'tree')).toEqual([]);
    expect(xs('back', 14 * FRAME_MS, 'tree')).toEqual([-8]);
    // The bush (4 px per frame) starts at 150 and comes back from the right after a full loop.
    expect(xs('front', 0, 'bush')).toEqual([150]);
    expect(xs('front', 38 * FRAME_MS, 'bush')).toEqual([-2]);
    expect(xs('front', 50 * FRAME_MS, 'bush')).toEqual([150]);
  });

  it('lands on the right place after a large time jump', () => {
    // A day later: 172 800 frames × 2 px = 345 600 px, which is 0 mod 200.
    expect(xs('back', 86_400_000, 'tree')).toEqual([20]);
    expect(xs('back', 86_400_000 + 3 * FRAME_MS, 'tree')).toEqual([14]);
  });

  it('a short loop repeats an item several times across the screen', () => {
    const fence: Scenery = {
      name: 'fence',
      layers: [{ depth: 'back', items: [{ id: 'bush', x: 0, y: 0 }], pxPerFrame: 1, loopWidth: 40 }],
    };
    const at = sceneryCommands(fence, 'back', FRAME_MS, lib).map((c) => c.x);
    expect(at).toEqual([-1, 39, 79, 119, 159]);
  });

  it('splits back and front, keeps still layers still, skips missing sprites, never recolors', () => {
    const back = sceneryCommands(park, 'back', 123_456, lib);
    expect(back.map((c) => c.sprite.name)).toEqual(['sky', 'tree']);
    expect(back[0]).toMatchObject({ x: 0, y: 0 });
    const front = sceneryCommands(park, 'front', 0, lib);
    expect(front.map((c) => c.sprite.name)).toEqual(['bush']);
    for (const c of [...back, ...front]) expect(c.recolor).toBeNull();
  });

  it('a scrolling layer needs a loop width', () => {
    const broken: SceneryLayer = { depth: 'back', items: [], pxPerFrame: 1 };
    expect(() => scrollShift(broken, 1000)).toThrow(/loopWidth/);
  });
});
