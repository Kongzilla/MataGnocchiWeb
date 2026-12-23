import { defineSprite } from '../sprite';
import type { Sprite } from '../sprite';

// Number guessing (milestone 11, part 2): the number tiles, the pet's thought with the answer in it, and the dots of
// the guesses left, drawn on the board games' stage (boardGames.ts) with the numbers of digits.ts. Nothing
// here uses the gnocchi body colors.
//
// Keys: k outline, w white, y yellow, r red, u blue. The tiles keep `k` for their outline only, so the blink
// recolors it gold, and `w` for their face, yellow under the keyboard or once guessed, green once found.

/** A number's tile, white like the cards. */
export const GUESS_TILE = defineSprite({
  name: 'numberGuessing.tile',
  origin: [0, 0],
  rows: [
    '.kkkkkkkkkkkkkkkkkk.', // 0
    'kwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwk', // 5
    'kwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwk', // 10
    'kwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwk', // 15
    'kwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwk', // 20
    'kwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwk', // 25
    'kwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwk',
    '.kkkkkkkkkkkkkkkkkk.',
  ],
});

/** The pet's thought: a white bubble of 28×24, and a small one toward its head. */
export const GUESS_THOUGHT = defineSprite({
  name: 'numberGuessing.thought',
  origin: [0, 0],
  rows: [
    '......kkkkkkkkkkkkkkkkkkkkkkkk..', // 0
    '.....kwwwwwwwwwwwwwwwwwwwwwwwwk.',
    '....kwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    '....kwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    '....kwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    '....kwwwwwwwwwwwwwwwwwwwwwwwwwwk', // 5
    '....kwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    '....kwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    '....kwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    '....kwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    '....kwwwwwwwwwwwwwwwwwwwwwwwwwwk', // 10
    '....kwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    '....kwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    '....kwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    '....kwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    '....kwwwwwwwwwwwwwwwwwwwwwwwwwwk', // 15
    '....kwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    '....kwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    '....kwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    '....kwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    '....kwwwwwwwwwwwwwwwwwwwwwwwwwwk', // 20
    '....kwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    '.kk..kwwwwwwwwwwwwwwwwwwwwwwwwk.',
    'kwwk..kkkkkkkkkkkkkkkkkkkkkkkk..',
    'kwwk............................',
    '.kk.............................', // 25
  ],
});

/** A guess left; grey once used, blinking red when the round took too many. */
export const GUESS_DOT = defineSprite({
  name: 'numberGuessing.dot',
  origin: [0, 0],
  rows: [
    '.kkkk.', // 0
    'kyyyyk',
    'kyyyyk',
    'kyyyyk',
    'kyyyyk',
    '.kkkk.', // 5
  ],
});

/** "...": the pet thinks a guess over. */
export const GUESS_THINKING = defineSprite({
  name: 'numberGuessing.thinking',
  origin: [0, 0],
  rows: [
    'kkkk...kkkk...kkkk', // 0
    'kkkk...kkkk...kkkk',
    'kkkk...kkkk...kkkk',
    'kkkk...kkkk...kkkk',
  ],
});

/** Higher: a red arrow up. */
export const GUESS_UP = defineSprite({
  name: 'numberGuessing.up',
  origin: [0, 0],
  rows: [
    '......rr......', // 0
    '.....rrrr.....',
    '....rrrrrr....',
    '...rrrrrrrr...',
    '..rrrrrrrrrr..',
    '.rrrrrrrrrrrr.', // 5
    'rrrrrrrrrrrrrr',
    '....rrrrrr....',
    '....rrrrrr....',
    '....rrrrrr....',
    '....rrrrrr....', // 10
    '....rrrrrr....',
    '....rrrrrr....',
    '....rrrrrr....',
    '....rrrrrr....',
    '....rrrrrr....', // 15
  ],
});

/** Lower: a blue arrow down. */
export const GUESS_DOWN = defineSprite({
  name: 'numberGuessing.down',
  origin: [0, 0],
  rows: [
    '....uuuuuu....', // 0
    '....uuuuuu....',
    '....uuuuuu....',
    '....uuuuuu....',
    '....uuuuuu....',
    '....uuuuuu....', // 5
    '....uuuuuu....',
    '....uuuuuu....',
    '....uuuuuu....',
    'uuuuuuuuuuuuuu',
    '.uuuuuuuuuuuu.', // 10
    '..uuuuuuuuuu..',
    '...uuuuuuuu...',
    '....uuuuuu....',
    '.....uuuu.....',
    '......uu......', // 15
  ],
});

export const NUMBER_GUESSING_SPRITES: readonly Sprite[] = [
  GUESS_TILE,
  GUESS_THOUGHT,
  GUESS_DOT,
  GUESS_THINKING,
  GUESS_UP,
  GUESS_DOWN,
];
