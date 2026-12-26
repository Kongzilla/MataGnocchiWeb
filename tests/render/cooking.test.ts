import { describe, expect, it } from 'vitest';
import { ANIMATIONS, LIBRARY } from '../../src/render/sprites';
import { KITCHEN_SIZES } from '../../src/ui/constants';

// The kitchen's sprites (milestone 12): their sizes, which the layout relies on, and the pet's poses.

const size = (id: string) => {
  const s = LIBRARY.get(`cooking.${id}`);
  if (!s) throw new Error(`no cooking.${id}`);
  return [s.width, s.height];
};

describe('the sprites of the kitchen', () => {
  it('have the sizes the layout is made for', () => {
    const ids: [keyof typeof KITCHEN_SIZES, string[]][] = [
      ['hob', ['hob.off', 'hob.on']],
      ['knob', ['knob']],
      ['pot', ['pot.empty', 'pot.water', 'pot.pasta', 'pot.foam']],
      ['pan', ['pan.empty', 'pan.sauce']],
      ['spoon', ['spoon']],
      ['jug', ['jug']],
      ['pasta', ['pasta']],
      ['can', ['can']],
      ['grater', ['grater']],
      ['parmesan', ['parmesan']],
      ['basil', ['basil']],
      ['leaf', ['leaf']],
      ['plate', ['plate.empty', 'plate.pasta', 'plate.sauce']],
      ['bar', ['bar']],
      ['clock', ['clock']],
      ['eat', ['eat.1', 'eat.2', 'eat.3']],
    ];
    for (const [key, sprites] of ids) for (const id of sprites) expect(size(id), id).toEqual([...KITCHEN_SIZES[key]]);
  });

  it('every command word fits beside the Back button, 17 px tall', () => {
    for (const word of ['pour', 'heat', 'add', 'stir', 'grate', 'serve', 'catch', 'open', 'save']) {
      const [width, height] = size(`word.${word}`);
      expect(height, word).toBe(17);
      expect(width, word).toBeLessThanOrEqual(74);
    }
  });
});

describe('the pet in the kitchen', () => {
  it('wears the hat in every pose, with no béret, headband or cane', () => {
    for (const name of ['watch', 'happy', 'surprised', 'bite']) {
      const frames = ANIMATIONS.get(`pose.cooking.${name}`)!.frames;
      expect(frames.length).toBeGreaterThan(1);
      for (const f of frames) {
        expect(f.hides).toEqual(expect.arrayContaining(['beret', 'headband', 'cane']));
        expect(f.props).toContainEqual({ layer: 'front', id: 'prop.cooking.hat', anchor: 'headTop' });
      }
    }
  });
});
