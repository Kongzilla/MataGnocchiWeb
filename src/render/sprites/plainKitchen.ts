import { TRANSPARENT } from '../constants';
import type { PaletteKey } from '../palette';
import { defineSprite } from '../sprite';
import type { Point, Sprite } from '../sprite';

// The fried rice's kitchen and the recipe page in plain shapes (milestone 12, part 2): a black outline and flat colors, at
// their final sizes. The drawings that replace them keep their names.

/** An oval, `depth` tall below its top; or a box. */
type Shape =
  | readonly ['oval', x: number, y: number, width: number, height: number, depth: number, color: PaletteKey]
  | readonly ['box', x: number, y: number, width: number, height: number, color: PaletteKey]
  /** No outline. */
  | readonly ['flat', x: number, y: number, width: number, height: number, color: PaletteKey];

function covers(shape: Shape, px: number, py: number): boolean {
  const [kind, x, y, width, height] = shape;
  if (kind !== 'oval') return px >= x && py >= y && px < x + width && py < y + height;
  const depth = shape[5];
  if (px < x || px >= x + width) return false;
  const across = ((2 * (px - x) + 1) / width - 1) ** 2;
  const half = (height / 2) * Math.sqrt(Math.max(0, 1 - across));
  const middle = y + height / 2;
  return py + 0.5 >= middle - half && py + 0.5 <= middle + half + depth;
}

function plain(name: string, [width, height]: Point, ...shapes: Shape[]): Sprite {
  const topFirst = [...shapes].reverse();
  const rows = Array.from({ length: height }, (_, y) =>
    Array.from({ length: width }, (_, x) => {
      const shape = topFirst.find((s) => covers(s, x, y));
      if (!shape) return TRANSPARENT;
      const inside = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ].every(([dx, dy]) => covers(shape, x + dx!, y + dy!) && x + dx! >= 0 && y + dy! >= 0 && x + dx! < width && y + dy! < height);
      return inside || shape[0] === 'flat' ? shape.at(-1) : 'k';
    }).join(''),
  );
  return defineSprite({ name: `cooking.${name}`, rows, origin: [0, 0] });
}

// ---------- the fried rice ----------

const bottle = (name: string, color: PaletteKey) => [
  plain(name, [14, 38], ['box', 5, 0, 4, 9, 'w'], ['box', 0, 8, 14, 30, color]),
  plain(`${name}.pour`, [14, 38], ['box', 5, 29, 4, 9, 'w'], ['box', 0, 0, 14, 30, color]),
];

const COOKER: Shape = ['oval', 0, 8, 60, 22, 25, 'w'];
const inCooker = (color: PaletteKey): Shape => ['oval', 6, 11, 48, 15, 0, color];
const WOK: Shape = ['oval', 0, 0, 62, 24, 9, 'G'];
const inWok = (color: PaletteKey): Shape => ['oval', 5, 3, 52, 18, 0, color];
/** Bits of food spread over an oval: `n` of them, steps of the plastic ratio. */
const bits = (n: number, [cx, cy]: Point, [rx, ry]: Point, size: Point, from: number, color: PaletteKey): Shape[] =>
  Array.from({ length: n }, (_, i) => {
    const far = Math.sqrt((0.5 + (from + i) * 0.7549) % 1);
    const angle = 2 * Math.PI * (((from + i) * 0.5698) % 1);
    return [
      'flat',
      Math.round(cx + rx * far * Math.cos(angle)),
      Math.round(cy + ry * far * Math.sin(angle)),
      ...size,
      color,
    ];
  });
const wokBits = (n: number, from: number, color: PaletteKey) => bits(n, [30, 11], [21, 6], [3, 2], from, color);
const EGG_BITS = wokBits(10, 0, 'y');
const VEGETABLE_BITS = [...wokBits(8, 10, 'o'), ...wokBits(8, 18, 'l')];
const BOWL: Shape = ['oval', 0, 0, 74, 28, 27, 'u'];
const inBowl = (color: PaletteKey): Shape => ['oval', 4, 2, 66, 23, 0, color];
const bowlBits = (n: number, from: number, color: PaletteKey) => bits(n, [36, 12], [28, 9], [3, 2], from, color);
const SMALL_BOARD: Shape = ['box', 0, 0, 54, 28, 'e'];
const flames = (n: number): Shape[] =>
  [0, 1, 2, 3, 4].flatMap((i): Shape[] => {
    const height = 18 + ((i * 5 + n * 7) % 14);
    return [
      ['oval', i * 10, 34 - height, 11, height, 0, 'o'],
      ['flat', i * 10 + 3, 34 - Math.floor(height / 2), 5, Math.floor(height / 2) - 2, 'y'],
    ];
  });

const RICE: readonly Sprite[] = [
  plain('cooker.empty', [60, 56], COOKER, inCooker('g')),
  plain('cooker.water', [60, 56], COOKER, inCooker('c')),
  plain('cooker.rice', [60, 56], COOKER, inCooker('c'), ['oval', 12, 13, 36, 10, 0, 'w']),
  plain('cooker.closed', [60, 56], COOKER, ['oval', 2, 2, 56, 24, 2, 'w'], ['box', 25, 0, 10, 7, 'k']),
  plain('button', [14, 10], ['box', 0, 0, 14, 10, 'r']),
  plain('button.on', [14, 10], ['box', 0, 0, 14, 10, 'o'], ['flat', 5, 3, 4, 4, 'y']),
  ...[1, 2].map((n) =>
    plain(`steam.${n}`, [24, 14], ...[0, 9, 18].map((x): Shape => ['flat', x + n, ((x + n * 5) % 7) + 1, 3, 6, 'w'])),
  ),
  plain('cup', [24, 28], ['oval', 0, 0, 24, 9, 18, 'c'], ['oval', 3, 2, 18, 6, 0, 'w']),
  plain('wok.empty', [62, 34], WOK, inWok('k')),
  plain('wok.oil', [62, 34], WOK, inWok('k'), ['oval', 14, 7, 34, 11, 0, 'y']),
  plain('wok.eggs', [62, 34], WOK, inWok('k'), ['oval', 10, 5, 42, 14, 0, 'w'], ['oval', 25, 8, 12, 7, 0, 'y']),
  plain('wok.omelette', [62, 34], WOK, inWok('k'), ['oval', 10, 5, 42, 14, 0, 'y']),
  plain('wok.rice', [62, 34], WOK, inWok('y'), ['oval', 12, 4, 38, 13, 0, 'w']),
  plain('wok.fried', [62, 34], WOK, inWok('w'), ...EGG_BITS),
  plain('wok.vegetables', [62, 34], WOK, inWok('w'), ...EGG_BITS, ['oval', 14, 6, 17, 10, 0, 'o'], ['oval', 31, 6, 17, 10, 0, 'l']),
  plain('wok.mixed', [62, 34], WOK, inWok('w'), ...EGG_BITS, ...VEGETABLE_BITS),
  plain('wok.pour', [62, 34], ['oval', 0, 6, 62, 24, 3, 'G']),
  ...[1, 2].flatMap((n) => {
    const flies = (count: number, from: number, color: PaletteKey) => bits(count, [21, 6], [19, 5], [3, 2], n * from, color);
    const rice = [...flies(16, 9, 'w'), ...flies(6, 7, 'y')];
    return [
      plain(`toss.rice.${n}`, [46, 14], ...rice),
      plain(`toss.mixed.${n}`, [46, 14], ...rice, ...flies(5, 5, 'o'), ...flies(5, 11, 'l')),
    ];
  }),
  ...[1, 2].map((n) => plain(`fire.${n}`, [51, 34], ...flames(n))),
  plain('spatula', [8, 34], ['box', 2, 0, 4, 24, 'n'], ['box', 0, 22, 8, 12, 'g']),
  plain('eggs', [30, 22], ['oval', 0, 4, 18, 18, 0, 'e'], ['oval', 12, 0, 18, 18, 0, 'e']),
  plain('rice', [36, 26], ['oval', 0, 8, 36, 12, 5, 'c'], ['oval', 4, 0, 28, 17, 0, 'w']),
  plain('lid', [62, 24], ['oval', 0, 5, 62, 17, 1, 'g'], ['box', 27, 0, 8, 8, 'k']),
  plain('vegetables', [36, 26], ['oval', 0, 8, 36, 12, 5, 'c'], ['oval', 3, 5, 16, 12, 0, 'o'], ['oval', 17, 5, 16, 12, 0, 'l']),
  plain('scallions', [54, 28], SMALL_BOARD, ['box', 8, 9, 38, 4, 'l'], ['box', 8, 14, 38, 4, 'l']),
  plain('scallions.1', [54, 28], SMALL_BOARD, ['box', 8, 9, 26, 4, 'l'], ['box', 8, 14, 26, 4, 'l'], ...bits(6, [40, 12], [4, 5], [3, 2], 0, 'l')),
  plain('scallions.2', [54, 28], SMALL_BOARD, ['box', 8, 9, 13, 4, 'l'], ['box', 8, 14, 13, 4, 'l'], ...bits(12, [33, 12], [10, 6], [3, 2], 0, 'l')),
  plain('scallions.cut', [54, 28], SMALL_BOARD, ...bits(20, [26, 12], [15, 7], [3, 2], 0, 'l')),
  plain('smallKnife', [12, 40], ['box', 1, 0, 9, 27, 'g'], ['box', 3, 26, 6, 14, 'k']),
  plain('smallKnife.held', [8, 40], ['box', 2, 0, 4, 27, 'g'], ['box', 1, 26, 6, 14, 'k']),
  plain('bowl.empty', [74, 56], BOWL, inBowl('g')),
  plain('bowl.1', [74, 56], BOWL, inBowl('w')),
  plain('bowl.2', [74, 56], BOWL, inBowl('w'), ...bowlBits(16, 0, 'y')),
  plain('bowl.3', [74, 56], BOWL, inBowl('w'), ...bowlBits(16, 0, 'y'), ...bowlBits(14, 16, 'o'), ...bowlBits(14, 30, 'l')),
  plain('bowl.golden', [74, 56], BOWL, inBowl('o'), ['oval', 5, 3, 64, 21, 0, 'y'], ...bowlBits(16, 0, 'w'), ...bowlBits(14, 16, 'o'), ...bowlBits(14, 30, 'l')),
  ...bottle('riceOil', 'y'),
  ...bottle('soy', 'n'),
  plain('stream.riceOil', [4, 20], ['flat', 0, 0, 4, 20, 'y']),
  plain('stream.soy', [4, 20], ['flat', 0, 0, 4, 20, 'n']),
  plain('bowl.scallions', [74, 56], ...bits(12, [36, 9], [13, 5], [3, 2], 0, 'L')),
];

// ---------- the recipe page ----------

/** A dish of the page, at its size at the back and at the front. */
const pageDish = (recipe: string, back: Point, front: Point, shapes: (size: Point) => Shape[]): Sprite[] => [
  plain(`page.back.${recipe}`, back, ...shapes(back)),
  plain(`page.front.${recipe}`, front, ...shapes(front)),
];
/** An oval from parts (0 to 1) of the dish's size. */
const part = ([w, h]: Point, x: number, y: number, width: number, height: number, depth: number, color: PaletteKey): Shape => [
  'oval',
  Math.round(x * w),
  Math.round(y * h),
  Math.round(width * w),
  Math.round(height * h),
  Math.floor(depth * h),
  color,
];

const SMALL: readonly Sprite[] = [
  ...pageDish('spaghetti', [54, 28], [70, 37], (s) => [
    part(s, 0, 0.14, 1, 0.86, 0, 'w'),
    part(s, 0.17, 0, 0.66, 0.65, 0, 'y'),
    part(s, 0.3, 0.07, 0.4, 0.35, 0, 'r'),
  ]),
  ...pageDish('burger', [46, 34], [66, 49], (s) => [
    part(s, 0, 0.53, 1, 0.47, 0, 'w'),
    part(s, 0.2, 0.57, 0.6, 0.24, 0.1, 'o'),
    part(s, 0.18, 0.47, 0.64, 0.24, 0.08, 'n'),
    part(s, 0.18, 0.39, 0.64, 0.24, 0.06, 'l'),
    part(s, 0.2, 0, 0.6, 0.51, 0.04, 'o'),
  ]),
  ...pageDish('friedRice', [42, 32], [56, 43], (s) => [
    part(s, 0, 0, 1, 0.53, 0.44, 'u'),
    part(s, 0.07, 0.06, 0.86, 0.41, 0, 'w'),
    ...bits(12, [s[0] / 2 - 1, s[1] * 0.22], [s[0] / 3, s[1] / 8], [2, 2], 0, 'o'),
  ]),
  plain('craving.spaghetti', [22, 16], ['oval', 0, 4, 22, 12, 0, 'w'], ['oval', 3, 0, 16, 11, 0, 'y'], ['oval', 6, 1, 10, 6, 0, 'r']),
  plain('craving.burger', [18, 17], ['oval', 1, 9, 16, 5, 3, 'o'], ['oval', 0, 6, 18, 5, 2, 'n'], ['oval', 1, 0, 16, 9, 0, 'o']),
  plain('craving.friedRice', [18, 15], ['oval', 0, 0, 18, 8, 6, 'u'], ['oval', 2, 1, 14, 6, 0, 'w']),
];
const HEART = defineSprite({
  name: 'cooking.heart',
  origin: [0, 0],
  rows: ['.kk.kk.', 'krrkrrk', 'krrrrrk', 'krrrrrk', '.krrrk.', '..krk..', '...k...'],
});

export const PLAIN_KITCHEN: readonly Sprite[] = [...RICE, ...SMALL, HEART];
