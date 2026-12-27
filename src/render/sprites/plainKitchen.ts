import { TRANSPARENT } from '../constants';
import type { PaletteKey } from '../palette';
import { defineSprite } from '../sprite';
import type { Point, Sprite } from '../sprite';

// The burger's kitchen in plain shapes (milestone 12, part 2): a black outline and flat colors, at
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

// ---------- the burger ----------

const PLATE: Shape = ['oval', 0, 17, 90, 31, 0, 'w'];
const BUN: Shape = ['oval', 18, 24, 54, 14, 7, 'o'];
const LAYERS: readonly (readonly [string, Shape])[] = [
  ['patty', ['oval', 17, 19, 56, 14, 5, 'n']],
  ['cheese', ['oval', 17, 14, 56, 14, 4, 'y']],
  ['tomato', ['oval', 18, 9, 54, 14, 4, 'r']],
  ['lettuce', ['oval', 14, 2, 26, 16, 3, 'l']],
];
/** Three chopped leaves side by side. */
const LEAVES: readonly Shape[] = [
  ['oval', 50, 2, 26, 16, 3, 'l'],
  ['oval', 32, 1, 26, 18, 3, 'l'],
];
const knife = (o: string, height: number) =>
  plain(`knife.${o}`, [18, height], ['box', 2, 0, 14, height - 20, 'g'], ['box', 6, height - 21, 8, 21, 'k']);
const bottle = (name: string, color: PaletteKey) => [
  plain(name, [14, 38], ['box', 5, 0, 4, 9, 'w'], ['box', 0, 8, 14, 30, color]),
  plain(`${name}.pour`, [14, 38], ['box', 5, 29, 4, 9, 'w'], ['box', 0, 0, 14, 30, color]),
];
const TOMATO: Shape = ['oval', 0, 0, 40, 32, 0, 'r'];
const LETTUCE: Shape = ['oval', 0, 0, 40, 32, 0, 'l'];
const cutAt = (x: number): Shape => ['flat', x, 1, 2, 30, 'k'];

const BURGER: readonly Sprite[] = [
  plain('steak', [34, 18], ['oval', 0, 0, 34, 14, 4, 'p']),
  plain('patty.raw', [34, 18], ['oval', 0, 0, 34, 14, 4, 'p']),
  plain('patty', [34, 18], ['oval', 0, 0, 34, 14, 4, 'n']),
  plain('bun', [46, 22], ['oval', 0, 0, 46, 15, 7, 'o']),
  plain('patty.side', [34, 18], ['oval', 1, 5, 32, 6, 2, 'p']),
  ...bottle('ketchup', 'r'),
  ...bottle('mustard', 'y'),
  plain('ketchup.dot', [3, 3], ['flat', 0, 0, 3, 3, 'r']),
  plain('mustard.dot', [3, 3], ['flat', 0, 0, 3, 3, 'y']),
  plain('board.upright', [103, 74], ['box', 0, 0, 103, 74, 'e']),
  plain('board.sideways', [103, 62], ['box', 0, 0, 103, 62, 'e']),
  knife('upright', 62),
  knife('sideways', 54),
  plain('tomato', [40, 32], TOMATO, ['flat', 17, 3, 6, 4, 'L']),
  plain('tomato.1', [40, 32], TOMATO, ['flat', 17, 3, 6, 4, 'L'], cutAt(12)),
  plain('tomato.2', [40, 32], TOMATO, ['flat', 17, 3, 6, 4, 'L'], cutAt(12), cutAt(25)),
  plain('slices', [42, 22], ['oval', 0, 0, 22, 20, 2, 'r'], ['oval', 10, 0, 22, 20, 2, 'r'], ['oval', 20, 0, 22, 20, 2, 'r']),
  plain('cheese', [30, 20], ['box', 0, 0, 30, 20, 'y']),
  plain('lettuce', [40, 32], LETTUCE),
  plain('lettuce.1', [40, 32], LETTUCE, cutAt(12)),
  plain('lettuce.2', [40, 32], LETTUCE, cutAt(12), cutAt(25)),
  plain('cut', [44, 22], ['oval', 0, 2, 20, 18, 2, 'l'], ['oval', 12, 0, 20, 18, 2, 'l'], ['oval', 24, 2, 20, 18, 2, 'l']),
  plain('topBun', [52, 30], ['oval', 0, 0, 52, 28, 2, 'o']),
  ...LAYERS.map(([name], i) =>
    plain(`burger.${name}`, [90, 48], PLATE, BUN, ...LAYERS.slice(0, i + 1).map(([, shape]) => shape), ...(name === 'lettuce' ? LEAVES : [])),
  ),
  ...[1, 2].map((n) =>
    plain(`sizzle.${n}`, [38, 18], ...[0, 9, 18, 27, 34].map((x): Shape => ['flat', x, (x * 7 + n * 9) % 16, 2, 2, 'w'])),
  ),
];

export const PLAIN_KITCHEN: readonly Sprite[] = [...BURGER];
