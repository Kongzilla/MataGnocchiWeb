import { TRANSPARENT } from '../constants';
import type { PaletteKey } from '../palette';
import { defineSprite } from '../sprite';
import type { Sprite } from '../sprite';

// The bold letters of the Back button (5×7, 2-px strokes), for the kitchen's command words and its buttons.

const LETTERS = {
  A: ['.####.', '##..##', '##..##', '######', '##..##', '##..##', '##..##'],
  C: ['.####', '##...', '##...', '##...', '##...', '##...', '.####'],
  D: ['####.', '##.##', '##.##', '##.##', '##.##', '##.##', '####.'],
  E: ['#####', '##...', '##...', '####.', '##...', '##...', '#####'],
  F: ['#####', '##...', '##...', '####.', '##...', '##...', '##...'],
  G: ['.#####', '##....', '##....', '##.###', '##..##', '##..##', '.#####'],
  H: ['##..##', '##..##', '##..##', '######', '##..##', '##..##', '##..##'],
  I: ['##', '##', '##', '##', '##', '##', '##'],
  L: ['##...', '##...', '##...', '##...', '##...', '##...', '#####'],
  N: ['##..##', '###.##', '###.##', '######', '##.###', '##.###', '##..##'],
  O: ['.####.', '##..##', '##..##', '##..##', '##..##', '##..##', '.####.'],
  P: ['#####.', '##..##', '##..##', '#####.', '##....', '##....', '##....'],
  R: ['#####.', '##..##', '##..##', '#####.', '##.##.', '##..##', '##..##'],
  S: ['.#####', '##....', '##....', '.####.', '....##', '....##', '#####.'],
  T: ['######', '..##..', '..##..', '..##..', '..##..', '..##..', '..##..'],
  U: ['##..##', '##..##', '##..##', '##..##', '##..##', '##..##', '.####.'],
  V: ['##..##', '##..##', '##..##', '##..##', '##..##', '.####.', '..##..'],
  W: ['##...##', '##...##', '##...##', '##.#.##', '#######', '###.###', '##...##'],
  '1': ['.##', '###', '.##', '.##', '.##', '.##', '.##'],
  '2': ['####.', '...##', '...##', '.###.', '##...', '##...', '#####'],
  '3': ['####.', '...##', '...##', '.###.', '...##', '...##', '####.'],
  '!': ['##', '##', '##', '##', '##', '..', '##'],
} as const;
type Letter = keyof typeof LETTERS;

/** The letters in a row, 1 px apart: `#` for ink. */
function boldRows(text: string): string[] {
  const letters = [...text].map((c) => {
    const rows = LETTERS[c as Letter];
    if (!rows) throw new Error(`No bold letter ${c}`);
    return rows;
  });
  return Array.from({ length: 7 }, (_, y) => letters.map((rows) => rows[y]).join('.'));
}

/** A command word: the letters doubled, white, with a black outline, thicker below. */
export function boldWord(name: string, text: string): Sprite {
  const small = boldRows(text);
  const ink = (x: number, y: number) => small[Math.floor(y / 2)]?.[Math.floor(x / 2)] === '#';
  const width = small[0]!.length * 2 + 2;
  const rows = Array.from({ length: 17 }, (_, row) =>
    Array.from({ length: width }, (_, column) => {
      const [x, y] = [column - 1, row - 1];
      if (ink(x, y)) return 'w';
      for (const dx of [-1, 0, 1]) for (const dy of [-2, -1, 0, 1]) if (ink(x + dx, y + dy)) return 'k';
      return TRANSPARENT;
    }).join(''),
  );
  return defineSprite({ name, rows, origin: [0, 0] });
}

const COIN = [
  '..kkkkk..',
  '.kyyyyyk.',
  'kywyoyyok',
  'kywyoyyok',
  'kyyyoyyok',
  'kyyyoyyok',
  'kyyyyyook',
  '.kyyyook.',
  '..kkkkk..',
];

/** A button like Back, 52×16: EAT, then its price and a coin. */
export function eatButton(name: string, price: string): Sprite {
  const [width, height] = [52, 16];
  const grid: string[][] = Array.from({ length: height }, (_, y) =>
    Array.from({ length: width }, (_, x) => {
      const [side, end] = [x === 0 || x === width - 1, y === 0 || y === height - 1];
      if (side && end) return TRANSPARENT;
      return side || end ? 'k' : y >= height - 3 ? 'g' : 'w';
    }),
  );
  const put = (rows: readonly string[], left: number, top: number, ink?: PaletteKey) => {
    rows.forEach((row, y) => {
      [...row].forEach((c, x) => {
        if (c !== TRANSPARENT) grid[top + y]![left + x] = ink ?? c;
      });
    });
  };
  put(boldRows('EAT'), 6, 3, 'k');
  put(boldRows(price), 36 - boldRows(price)[0]!.length, 3, 'k');
  put(COIN, 38, 2);
  return defineSprite({ name, rows: grid.map((row) => row.join('')), origin: [0, 0] });
}
