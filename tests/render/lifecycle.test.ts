import { describe, expect, it } from 'vitest';
import { sceneryOf } from '../../src/render/animation';
import type { PoseFrame } from '../../src/render/animation';
import { FRAME_MS, PET_SCREEN_ORIGIN, SCREEN_HEIGHT, SCREEN_WIDTH } from '../../src/render/constants';
import { sceneryCommands } from '../../src/render/scenery';
import type { Scenery, SceneryLayer } from '../../src/render/scenery';
import type { Sprite } from '../../src/render/sprite';
import { LIBRARY } from '../../src/render/sprites';
import { FAREWELL_POSE, STREET, SUPERMARKET } from '../../src/render/sprites/farewell';
import { EGG_POSE, GHOST_OFFSET, GHOST_POSE, HATCH_JUMP, HATCH_POSE } from '../../src/render/sprites/lifecycle';

// 5g: the egg, the hatching, the grave and ghost (8.1, 8.3) and the farewell (8.2). The screens
// themselves are checked in tests/ui/scene.test.ts, the ids in completeness.test.ts.

const sprite = (id: string) => LIBRARY.get(id)!;
/** The lowest row with a drawn pixel. */
const bottomRow = (s: Sprite) => Math.max(...s.rows.flatMap((r, y) => (/[^.]/.test(r) ? [y] : [])));
const ids = (f: PoseFrame) => (f.props ?? []).map((p) => p.id);

describe('the egg and hatching (8.1)', () => {
  it('wobble E: the bag squashes and stretches in place, standing on the pet origin like the feet', () => {
    expect(EGG_POSE.frames.map(ids)).toEqual([['egg'], ['egg.squash'], ['egg'], ['egg.stretch']]);
    for (const f of EGG_POSE.frames) {
      expect(f.body).toEqual([]);
      expect(f.offset).toBeUndefined();
      expect(f.props![0]!.anchor).toBe('origin');
    }
    for (const id of ['egg', 'egg.squash', 'egg.stretch'])
      expect(bottomRow(sprite(id)), id).toBe(sprite(id).origin[1] - 1);
  });

  it('hatching: the stretched bag 2 px up, then the pop, one frame each', () => {
    expect(HATCH_POSE.frames.map(ids)).toEqual([['egg.stretch'], ['fx.pop']]);
    expect(HATCH_JUMP).toEqual([0, -2]);
    expect(HATCH_POSE.frames.map((f) => f.offset)).toEqual([HATCH_JUMP, undefined]);
  });
});

describe('the grave and ghost (8.3)', () => {
  it('the ghost bobs 1 px over the grave, which stays on the ground', () => {
    expect(GHOST_POSE.frames.map((f) => f.offset)).toEqual([
      [0, 0],
      [0, -1],
    ]);
    for (const f of GHOST_POSE.frames) {
      expect(f.props).toEqual([
        { layer: 'propBack', id: 'grave', anchor: 'ground' },
        { layer: 'propFront', id: 'ghost', anchor: 'origin', offset: GHOST_OFFSET },
      ]);
    }
  });

  it('the ghost hovers above the headstone, centered on it', () => {
    const grave = sprite('grave');
    const ghost = sprite('ghost');
    const graveTop = PET_SCREEN_ORIGIN[1] - grave.origin[1];
    const ghostBottom = PET_SCREEN_ORIGIN[1] + GHOST_OFFSET[1] + bottomRow(ghost);
    expect(ghostBottom).toBeLessThan(graveTop);
    const ghostMiddle = PET_SCREEN_ORIGIN[0] + GHOST_OFFSET[0] + (ghost.width - 1) / 2;
    expect(Math.abs(ghostMiddle - PET_SCREEN_ORIGIN[0])).toBeLessThanOrEqual(1);
  });
});

describe('the farewell (8.2)', () => {
  const frames = FAREWELL_POSE.frames;
  const shot = (i: number) => sceneryOf(FAREWELL_POSE, frames[i]!) ?? 'home';
  const carrying = (f: PoseFrame) => f.body.some((b) => b.id === 'egg');

  it('lasts 35 frames (17.5 s): 3 s on the street, 4 s at the supermarket, 10.5 s at home', () => {
    expect(frames).toHaveLength(35);
    expect(FAREWELL_POSE.scenery).toBeUndefined();
    expect(frames.map((_, i) => shot(i))).toEqual([
      ...Array(6).fill('street'),
      ...Array(8).fill('supermarket'),
      ...Array(21).fill('home'),
    ]);
    for (const f of frames) expect(f.view).toBe('side');
  });

  it('carries the bag (the next egg) in front: between the trunk and the carrying arm, the cane put away', () => {
    const carried = frames.filter(carrying);
    expect(carried.length).toBe(12);
    for (const f of carried) {
      const order = f.body.map((b) => b.id);
      expect(order.slice(1)).toEqual(['gnocchi.side.trunk', 'egg', 'gnocchi.side.arms.carry']);
      expect(f.body.find((b) => b.id === 'egg')!.prop).toBe(true);
      expect(f.hides).toContain('cane');
    }
  });

  it('the doors close over the pet at the supermarket, a coin pops up, they open on the bag', () => {
    const shop = frames.slice(6, 14);
    for (const f of shop) {
      const doors = (f.props ?? []).filter((p) => p.id.startsWith('prop.farewell.door.'));
      expect(doors.map((d) => [d.layer, d.anchor])).toEqual([
        ['propFront', 'ground'],
        ['propFront', 'ground'],
      ]);
    }
    const gap = (f: PoseFrame) => {
      const [l, r] = f.props!.filter((p) => p.id.startsWith('prop.farewell.door.'));
      return r!.offset![0] - l!.offset![0] - sprite('prop.farewell.door.l').width;
    };
    expect(shop.map(gap)).toEqual([48, 24, 0, 0, 0, 24, 48, 48]);
    expect(shop.map((f) => ids(f).includes('prop.farewell.coin'))).toEqual([
      false,
      false,
      false,
      true,
      true,
      false,
      false,
      false,
    ]);
    expect(shop.map(carrying)).toEqual([false, false, false, false, false, true, true, true]);
  });

  it('at home, the bag goes down on the egg’s spot in front of the pet, which walks on to the right behind it', () => {
    const home = frames.slice(14);
    const down = home.findIndex((f) => ids(f).includes('egg'));
    expect(down).toBe(9);
    for (const f of home.slice(0, down)) expect(carrying(f)).toBe(true);
    for (const f of home.slice(down)) {
      expect(carrying(f)).toBe(false);
      expect(f.props).toEqual([{ layer: 'propFront', id: 'egg', anchor: 'ground' }]);
    }
    const xs = home.slice(down + 2).map((f) => f.offset![0]);
    for (let i = 1; i < xs.length; i++) expect(xs[i]).toBeGreaterThan(xs[i - 1]!);
  });

  /** One layer drawn on a blank screen, as a string per row. */
  const paint = (layer: SceneryLayer, elapsedMs: number) => {
    const scenery: Scenery = { name: 'one', layers: [layer] };
    const grid = Array.from({ length: SCREEN_HEIGHT }, () => new Array<string>(SCREEN_WIDTH).fill('.'));
    for (const c of sceneryCommands(scenery, layer.depth, elapsedMs, LIBRARY)) {
      c.sprite.rows.forEach((row, j) => {
        [...row].forEach((ch, i) => {
          const [x, y] = [c.x + i, c.y + j];
          if (ch !== '.' && x >= 0 && x < SCREEN_WIDTH && y >= 0 && y < SCREEN_HEIGHT) grid[y]![x] = ch;
        });
      });
    }
    return grid.map((r) => r.join(''));
  };

  it('the street scrolls seamlessly: each frame, every pixel moves left by its layer’s step, all around the loop', () => {
    expect(STREET.layers.map((l) => [l.depth, l.pxPerFrame ?? 0, l.loopWidth ?? 0])).toEqual([
      ['back', 0, 0],
      ['back', 2, 320],
      ['back', 4, 320],
      ['back', 8, 320],
      ['front', 8, 320],
    ]);
    for (const layer of STREET.layers.filter((l) => (l.pxPerFrame ?? 0) > 0)) {
      const step = layer.pxPerFrame!;
      const loopFrames = layer.loopWidth! / step;
      let before = paint(layer, 0);
      for (let k = 1; k <= loopFrames; k++) {
        const after = paint(layer, k * FRAME_MS);
        for (let y = 0; y < SCREEN_HEIGHT; y++)
          expect(after[y]!.slice(0, SCREEN_WIDTH - step)).toBe(before[y]!.slice(step));
        before = after;
      }
      expect(paint(layer, loopFrames * FRAME_MS)).toEqual(paint(layer, 0));
    }
  });

  it('the street’s front layer stays below the feet; both grounds fill the screen’s width', () => {
    for (const item of STREET.layers.filter((l) => l.depth === 'front').flatMap((l) => l.items))
      expect(item.y).toBeGreaterThan(PET_SCREEN_ORIGIN[1]);
    for (const scenery of [STREET, SUPERMARKET])
      for (const item of scenery.layers[0]!.items) expect(sprite(item.id).width).toBe(SCREEN_WIDTH);
    expect(SUPERMARKET.layers.every((l) => !l.pxPerFrame)).toBe(true);
  });
});
