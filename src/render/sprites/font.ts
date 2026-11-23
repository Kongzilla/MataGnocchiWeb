import { defineSprite } from '../sprite';
import type { Sprite } from '../sprite';

// A tiny pixel font for the game screen (9.4: the minutes left beside the busy clock). Glyphs
// are 5 px high, black, origin at the top left; digits are 3 px wide. Never palette-swapped.

function glyph(char: string, rows: readonly string[]): Sprite {
  return defineSprite({ name: `font.${char}`, rows, origin: [0, 0] });
}

const DIGITS: Record<string, readonly string[]> = {
  '0': [
    'kkk',
    'k.k',
    'k.k',
    'k.k',
    'kkk',
  ],
  '1': [
    '.k.',
    'kk.',
    '.k.',
    '.k.',
    'kkk',
  ],
  '2': [
    'kkk',
    '..k',
    'kkk',
    'k..',
    'kkk',
  ],
  '3': [
    'kkk',
    '..k',
    '.kk',
    '..k',
    'kkk',
  ],
  '4': [
    'k.k',
    'k.k',
    'kkk',
    '..k',
    '..k',
  ],
  '5': [
    'kkk',
    'k..',
    'kkk',
    '..k',
    'kkk',
  ],
  '6': [
    'kkk',
    'k..',
    'kkk',
    'k.k',
    'kkk',
  ],
  '7': [
    'kkk',
    '..k',
    '..k',
    '.k.',
    '.k.',
  ],
  '8': [
    'kkk',
    'k.k',
    'kkk',
    'k.k',
    'kkk',
  ],
  '9': [
    'kkk',
    'k.k',
    'kkk',
    '..k',
    'kkk',
  ],
};

/** "m" for minutes: a lower-case m on the 3 lower rows, 5 px wide so its two arches read. */
const MINUTES = glyph('m', [
  '.....',
  '.....',
  'kkkk.',
  'k.k.k',
  'k.k.k',
]);

export const FONT_SPRITES: readonly Sprite[] = [
  ...Object.entries(DIGITS).map(([char, rows]) => glyph(char, rows)),
  MINUTES,
];
