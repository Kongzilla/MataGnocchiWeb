import { describe, expect, it } from 'vitest';
import { kitchenRoom, vanishingPoint } from '../../src/render/kitchen';
import { hexToRgba } from '../../src/render/palette';
import { spriteColor, validateSprite } from '../../src/render/sprite';
import type { Sprite } from '../../src/render/sprite';
import { ANIMATIONS, LIBRARY } from '../../src/render/sprites';
import { RECIPES } from '../../src/sim';
import {
  DISH_SIZES,
  KITCHEN_LAYOUT,
  KITCHEN_SIZES,
  KNIFE,
  PAGE_SIZES,
  SERVE_SIZES,
  STAGE_SIZE,
} from '../../src/ui/constants';

// The kitchen's sprites (milestone 12): their sizes, which the layout relies on, and the pet's poses.

const sprite = (id: string): Sprite => {
  const s = LIBRARY.get(`cooking.${id}`);
  if (!s) throw new Error(`no cooking.${id}`);
  return s;
};
const size = (id: string) => [sprite(id).width, sprite(id).height];

const POT = ['water', 'rice', 'cloudy.1', 'cloudy.2', 'washed'].map((id) => `innerPot.${id}`);

describe('the sprites of the kitchen', () => {
  it('have the sizes the layout is made for', () => {
    const ids: [keyof typeof KITCHEN_SIZES, string[]][] = [
      ['hob', ['hob.upright', 'hob.sideways']],
      ['burner', ['burner.off', 'burner.on.1', 'burner.on.2']],
      ['knob', ['knob', 'knob.on']],
      ['pot', ['pot.empty', 'pot.water', 'pot.bundle', 'pot.pasta', 'pot.foam', 'pot.drained', 'pot.pour']],
      ['fryingPan', ['fryingPan']],
      ['pan', ['pan.empty', 'pan.sauce', 'pan.pour']],
      ['spoon', ['spoon', 'spoon.water']],
      ['salt', ['salt']],
      ['jug', ['jug']],
      ['pasta', ['pasta']],
      ['can', ['can']],
      ['grater', ['grater']],
      ['parmesan', ['parmesan']],
      ['basil', ['basil']],
      ['oil', ['oil']],
      ['steak', ['steak']],
      ['bun', ['bun']],
      ['ketchup', ['ketchup', 'ketchup.pour']],
      ['patty', ['patty', 'patty.raw', 'patty.side']],
      ['tomato', ['tomato', 'tomato.1', 'tomato.2']],
      ['cheese', ['cheese']],
      ['slices', ['slices']],
      ['lettuce', ['lettuce', 'lettuce.1', 'lettuce.2']],
      ['cut', ['cut']],
      ['mustard', ['mustard', 'mustard.pour']],
      ['topBun', ['topBun']],
      ['cooker', ['cooker.open', 'cooker.closed']],
      ['innerPot', [...POT, 'innerPot.held']],
      ['sink', ['sink']],
      ['button', ['button', 'button.on']],
      ['cup', ['cup']],
      [
        'wok',
        [
          'wok.empty',
          'wok.oil',
          'wok.eggs',
          'wok.omelette',
          'wok.rice',
          'wok.fried',
          'wok.vegetables',
          'wok.mixed',
          'wok.soy',
          'wok.golden',
        ],
      ],
      ['wok', ['wok.pour']],
      ['eggs', ['eggs']],
      ['rice', ['rice']],
      ['spatula', ['spatula']],
      ['lid', ['lid']],
      ['vegetables', ['vegetables']],
      ['scallions', ['scallions', 'scallions.1', 'scallions.2', 'scallions.cut']],
      ['riceOil', ['riceOil']],
      ['soy', ['soy']],
      ['smallKnife', ['smallKnife']],
      ['leaf', ['leaf.1', 'leaf.2', 'leaf.3']],
      ['bar', ['bar']],
      ['clock', ['clock']],
      ['eat', ['eat.1', 'eat.2', 'eat.3']],
    ];
    for (const [key, sprites] of ids) for (const id of sprites) expect(size(id), id).toEqual([...KITCHEN_SIZES[key]]);
    for (const id of ['plate.empty', 'plate.pasta', 'plate.sauce', 'shine', 'shine.top'])
      expect(size(id), id).toEqual([...DISH_SIZES.spaghetti]);
    // The open burger's leaves reach 8 px above its place.
    for (const id of ['burger.patty', 'burger.cheese', 'burger.tomato', 'burger.lettuce'])
      expect(size(id), id).toEqual([SERVE_SIZES.burger[0], SERVE_SIZES.burger[1] + 8]);
    for (const id of ['bowl.empty', 'bowl.1', 'bowl.2', 'bowl.3'])
      expect(size(id), id).toEqual([...DISH_SIZES.friedRice]);
    // The scallions reach 6 px above it.
    expect(size('bowl.scallions')).toEqual([DISH_SIZES.friedRice[0], DISH_SIZES.friedRice[1] + 6]);
    for (const row of ['back', 'front'] as const)
      for (const recipe of RECIPES)
        expect(size(`page.${row}.${recipe}`), `${row} ${recipe}`).toEqual([...PAGE_SIZES[row][recipe]]);
    for (const o of ['upright', 'sideways'] as const)
      expect(size(`board.${o}`), o).toEqual([...KITCHEN_LAYOUT[o].boardSize]);
  });

  it('the stove, the pot, the pan and the plate have a picture for each state', () => {
    for (const ids of [
      ['burner.off', 'burner.on.1', 'burner.on.2'],
      ['knob', 'knob.on'],
      ['pot.empty', 'pot.water', 'pot.bundle', 'pot.pasta', 'pot.foam', 'pot.drained', 'pot.pour'],
      ['stream.salt.1', 'stream.salt.2'],
      ['pan.empty', 'pan.sauce', 'pan.pour'],
      ['plate.empty', 'plate.pasta', 'plate.sauce'],
      ['boil.1', 'boil.2'],
      ['simmer.1', 'simmer.2'],
      ['sizzle.back.1', 'sizzle.back.2'],
      ['sizzle.front.1', 'sizzle.front.2'],
      ['tomato', 'tomato.1', 'tomato.2'],
      ['lettuce', 'lettuce.1', 'lettuce.2'],
      ['patty', 'patty.raw', 'patty.side'],
      ['cooker.open', 'cooker.closed'],
      [...POT, 'innerPot.held', 'innerPot.pour'],
      ['ripple.1', 'ripple.2'],
      ['button', 'button.on'],
      [
        'wok.empty',
        'wok.oil',
        'wok.eggs',
        'wok.omelette',
        'wok.rice',
        'wok.fried',
        'wok.vegetables',
        'wok.mixed',
        'wok.soy',
        'wok.golden',
      ],
      ['scallions', 'scallions.1', 'scallions.2', 'scallions.cut'],
      ['bowl.empty', 'bowl.1', 'bowl.2', 'bowl.3'],
      ['fire.1', 'fire.2'],
      ['flames.back.1', 'flames.back.2'],
      ['flames.front.1', 'flames.front.2'],
      ['steam.1', 'steam.2'],
      ['toss.rice.1', 'toss.rice.2', 'toss.golden.1', 'toss.golden.2'],
      ['burger.patty', 'burger.cheese', 'burger.tomato', 'burger.lettuce'],
      ['leaf.1', 'leaf.2', 'leaf.3'],
      ['star', 'star.empty'],
    ]) {
      const pictures = ids.map((id) => {
        const s = sprite(id);
        return s.rows.flatMap((row) => [...row].map((c) => (c === '.' ? '' : spriteColor(s, c, null)))).join();
      });
      expect(new Set(pictures).size, ids.join()).toBe(ids.length);
    }
  });

  it.each(['upright', 'sideways'] as const)('the steak lies inside the rim of the frying pan, %s', (o) => {
    const { pan, patty } = KITCHEN_LAYOUT[o].items;
    const under = sprite('fryingPan');
    const bright = (x: number, y: number) => {
      const c = under.rows[y]?.[x] ?? '.';
      return (
        c !== '.' &&
        hexToRgba(spriteColor(under, c, null))
          .slice(0, 3)
          .every((v) => v > 130)
      );
    };
    for (const id of ['patty', 'patty.raw'])
      sprite(id).rows.forEach((row, j) => {
        [...row].forEach((c, i) => {
          if (c === '.') return;
          const [x, y] = [patty[0] + i - pan[0], patty[1] + j - pan[1]];
          const rows = Array.from({ length: under.height }, (_, n) => n).filter((n) => bright(x, n));
          expect(rows.some((n) => n < y) && rows.some((n) => n > y), `${id} ${i},${j}`).toBe(true);
        });
      });
  });

  it('the food in the wok lies inside its rim', () => {
    const [empty, ...full] = [
      'empty',
      'oil',
      'eggs',
      'omelette',
      'rice',
      'fried',
      'vegetables',
      'mixed',
      'soy',
      'golden',
    ].map((id) => sprite(`wok.${id}`));
    const color = (s: Sprite, x: number, y: number) => {
      const c = s.rows[y]?.[x] ?? '.';
      return c === '.' ? null : spriteColor(s, c, null);
    };
    const light = (x: number, y: number) =>
      hexToRgba(color(empty!, x, y) ?? '#000000')
        .slice(0, 3)
        .every((v) => v > 110);
    for (const s of full) {
      let changed = 0;
      for (let y = 0; y < s.height; y++)
        for (let x = 0; x < s.width; x++) {
          if (color(s, x, y) === color(empty!, x, y)) continue;
          changed++;
          const rim = Array.from({ length: 28 }, (_, n) => n).filter((n) => light(x, n));
          expect(rim.some((n) => n < y) && rim.some((n) => n > y), `${s.name} ${x},${y}`).toBe(true);
        }
      expect(changed, s.name).toBeGreaterThan(200);
    }
  });

  it('the knife in the hand has the size it is held by', () => {
    for (const o of ['upright', 'sideways'] as const) expect(size(`knife.${o}.held`)).toEqual([...KNIFE.size[o]]);
    expect(size('smallKnife.held')).toEqual([...KNIFE.size.small]);
  });

  it.each(['upright', 'sideways'] as const)("the board's sides run to the same point as the planks, %s", (o) => {
    const [width, height] = STAGE_SIZE[o];
    const [toX, toY] = vanishingPoint({ width, height, top: KITCHEN_LAYOUT[o].top });
    const [x, y] = KITCHEN_LAYOUT[o].board;
    const { rows } = sprite(`board.${o}`);
    const sides = (row: number) => [
      rows[row]!.search(/[^.]/),
      rows[row]!.length - 1 - [...rows[row]!].reverse().findIndex((c) => c !== '.'),
    ];
    // Its near edge is thicker, and its corners are round.
    const near = rows.length - 8;
    for (const side of [0, 1]) {
      const from = x + sides(near)[side]!;
      for (let row = 4; row < near; row++) {
        const line = toX + ((from - toX) * (y + row - toY)) / (y + near - toY);
        expect(Math.abs(x + sides(row)[side]! - line), `row ${row}`).toBeLessThanOrEqual(1.5);
      }
    }
  });

  it.each(['upright', 'sideways'] as const)("the hob's sides run to the same point as the planks, %s", (o) => {
    const [width, height] = STAGE_SIZE[o];
    const [toX, toY] = vanishingPoint({ width, height, top: KITCHEN_LAYOUT[o].top });
    const [x, y] = KITCHEN_LAYOUT[o].hob;
    const { rows } = sprite(`hob.${o}`);
    const near = KITCHEN_LAYOUT[o].items.knob[1] + KITCHEN_SIZES.knob[1] - 1 - y;
    const sides = (row: number) => [
      rows[row]!.search(/[^.]/),
      rows[row]!.length - 1 - [...rows[row]!].reverse().findIndex((c) => c !== '.'),
    ];
    for (const side of [0, 1]) {
      const from = x + sides(near)[side]!;
      for (let row = 2; row < near; row++) {
        const line = toX + ((from - toX) * (y + row - toY)) / (y + near - toY);
        expect(Math.abs(x + sides(row)[side]! - line), `row ${row}`).toBeLessThanOrEqual(1.5);
      }
    }
  });

  it.each(['upright', 'sideways'] as const)(
    'the burner is about as wide as the pot, under it, and the knob lies on the hob, %s',
    (o) => {
      const place = KITCHEN_LAYOUT[o];
      const covers = (id: string, [x, y]: readonly [number, number]) =>
        sprite(id).rows.flatMap((row, j) => [...row].flatMap((c, i) => (c === '.' ? [] : [`${x + i},${y + j}`])));
      const hob = new Set(covers(`hob.${o}`, place.hob));
      expect(covers('burner.off', place.burner).filter((px) => !hob.has(px))).toEqual([]);
      expect(KITCHEN_SIZES.burner[0]).toBeLessThanOrEqual(KITCHEN_SIZES.pot[0]);
      expect(place.burner[0] + KITCHEN_SIZES.burner[0] / 2).toBe(place.items.pot[0] + KITCHEN_SIZES.pot[0] / 2);
      // Whole on its top, with its front edge (4 px and its outline) still clear.
      expect(covers('knob', place.items.knob).filter((px) => !hob.has(px))).toEqual([]);
      expect(place.items.knob[1] + KITCHEN_SIZES.knob[1]).toBeLessThanOrEqual(place.hob[1] + KITCHEN_SIZES.hob[1] - 4);
      expect(place.items.knob[1]).toBeGreaterThanOrEqual(place.burner[1] + KITCHEN_SIZES.burner[1]);
    },
  );

  it('every command word fits beside the Back button, 17 px tall', () => {
    for (const word of [
      'pour',
      'heat',
      'add',
      'stir',
      'grate',
      'serve',
      'catch',
      'open',
      'save',
      'chop',
      'flip',
      'toss',
      'wash',
      'drain',
    ]) {
      const [width, height] = size(`word.${word}`);
      expect(height, word).toBe(17);
      expect(width, word).toBeLessThanOrEqual(74);
    }
  });
});

describe("the kitchen's room", () => {
  const all = (n: number) => ({ left: n, top: n, right: n, bottom: n });
  const roomOf = (o: 'upright' | 'sideways', around = all(0)) => {
    const [width, height] = STAGE_SIZE[o];
    return kitchenRoom({ width, height, top: KITCHEN_LAYOUT[o].top }, around);
  };

  it.each(['upright', 'sideways'] as const)('reaches every edge, whatever surrounds the stage, %s', (o) => {
    const [width, height] = STAGE_SIZE[o];
    const { top } = KITCHEN_LAYOUT[o];
    for (const around of [all(0), all(1), all(17), all(120), { left: 3, top: 0, right: 40, bottom: 9 }]) {
      const { wall, worktop } = roomOf(o, around);
      for (const s of [wall, worktop]) {
        expect(validateSprite(s)).toEqual([]);
        expect(s.width).toBe(around.left + width + around.right);
        expect(s.rows.join('')).not.toContain('.');
        expect(s.origin[0]).toBe(around.left);
      }
      expect([wall.height, wall.origin[1]]).toEqual([around.top + top, around.top]);
      expect([worktop.height, worktop.origin[1]]).toEqual([height - top + around.bottom, 0]);
    }
  });

  it('is drawn once for each size', () => {
    expect(roomOf('upright', all(5)).wall).toBe(roomOf('upright', all(5)).wall);
    expect(roomOf('upright', all(5)).worktop).toBe(roomOf('upright', all(5)).worktop);
    expect(roomOf('upright', all(6)).wall).not.toBe(roomOf('upright', all(5)).wall);
  });

  it('is lit from the upper left', () => {
    const light = (s: Sprite, x0: number, x1: number, y0: number, y1: number) => {
      let sum = 0;
      for (let y = y0; y < y1; y++)
        for (let x = x0; x < x1; x++) {
          const [r, g, b] = hexToRgba(spriteColor(s, s.rows[y]![x]!, null));
          sum += r + g + b;
        }
      return sum / ((x1 - x0) * (y1 - y0));
    };
    for (const o of ['upright', 'sideways'] as const) {
      const { wall, worktop } = roomOf(o);
      for (const { s, bottom } of [
        { s: wall, bottom: wall.height },
        { s: worktop, bottom: worktop.height - 6 },
      ]) {
        const [w, h] = [Math.floor(s.width / 3), Math.floor(bottom / 3)];
        expect(light(s, 0, w, 0, h), `${o} ${s.name}`).toBeGreaterThan(
          light(s, s.width - w, s.width, bottom - h, bottom),
        );
      }
    }
  });
});

describe('the pet in the kitchen', () => {
  it('wears the hat in every pose, with no béret, headband or cane', () => {
    for (const name of ['watch', 'happy', 'surprised', 'bite', 'munch']) {
      const frames = ANIMATIONS.get(`pose.cooking.${name}`)!.frames;
      expect(frames.length).toBeGreaterThan(1);
      for (const f of frames) {
        expect(f.hides).toEqual(expect.arrayContaining(['beret', 'headband', 'cane']));
        expect(f.props).toContainEqual({ layer: 'front', id: 'prop.cooking.hat', anchor: 'headTop' });
      }
    }
  });
});
