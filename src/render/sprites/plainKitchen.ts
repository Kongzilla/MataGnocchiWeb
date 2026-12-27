import { TRANSPARENT } from '../constants';
import type { PaletteKey } from '../palette';
import { defineSprite } from '../sprite';
import type { Point, Sprite } from '../sprite';

// The recipe page in plain shapes (milestone 12, part 2): a black outline and flat colors, at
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

export const PLAIN_KITCHEN: readonly Sprite[] = [...SMALL, HEART];
