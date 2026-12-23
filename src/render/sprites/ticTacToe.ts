import { defineSprite } from '../sprite';
import type { Sprite } from '../sprite';

// Tic tac toe (milestone 11, part 2): the board, the marks, the free squares' blink and the winning lines,
// drawn on the board games' stage (boardGames.ts). A square is 24×24, 26 apart; the board hangs 4 px out of
// its first square. Nothing here uses the gnocchi body colors.
//
// Keys: k outline, w white, g grey, r red, u blue, t gold, J the lit squares.

/** The board: a white card, like those of rock paper scissors, with two grey lines each way. */
export const TTT_BOARD = defineSprite({
  name: 'ticTacToe.board',
  origin: [0, 0],
  rows: [
    '.kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk.', // 0
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk', // 5
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk', // 10
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk', // 15
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk', // 20
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk', // 25
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggwwwk',
    'kwwwggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk', // 30
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk', // 35
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk', // 40
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk', // 45
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk', // 50
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggwwwk',
    'kwwwggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggwwwk', // 55
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk', // 60
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk', // 65
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk', // 70
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk', // 75
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwggwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk', // 80
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    '.kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk.',
  ],
});

/** The pet's mark: a red X. */
export const TTT_X = defineSprite({
  name: 'ticTacToe.x',
  origin: [0, 0],
  rows: [
    '.rr..........rr.', // 0
    'rrrr........rrrr',
    'rrrrr......rrrrr',
    '.rrrrr....rrrrr.',
    '..rrrrr..rrrrr..',
    '...rrrrrrrrrr...', // 5
    '....rrrrrrrr....',
    '.....rrrrrr.....',
    '.....rrrrrr.....',
    '....rrrrrrrr....',
    '...rrrrrrrrrr...', // 10
    '..rrrrr..rrrrr..',
    '.rrrrr....rrrrr.',
    'rrrrr......rrrrr',
    'rrrr........rrrr',
    '.rr..........rr.', // 15
  ],
});

/** The player's mark: a blue O. The keyboard's is this one in light blue. */
export const TTT_O = defineSprite({
  name: 'ticTacToe.o',
  origin: [0, 0],
  rows: [
    '.....uuuuuu.....', // 0
    '...uuuuuuuuuu...',
    '..uuuuuuuuuuuu..',
    '.uuuuu....uuuuu.',
    '.uuu........uuu.',
    'uuuu........uuuu', // 5
    'uuu..........uuu',
    'uuu..........uuu',
    'uuu..........uuu',
    'uuu..........uuu',
    'uuuu........uuuu', // 10
    '.uuu........uuu.',
    '.uuuuu....uuuuu.',
    '..uuuuuuuuuuuu..',
    '...uuuuuuuuuu...',
    '.....uuuuuu.....', // 15
  ],
});

/** A free square, lit on every other frame of the player's turn. */
export const TTT_FREE = defineSprite({
  name: 'ticTacToe.free',
  origin: [0, 0],
  rows: [
    'JJJJJJJJJJJJJJJJJJJJJJJJ', // 0
    'JJJJJJJJJJJJJJJJJJJJJJJJ',
    'JJJJJJJJJJJJJJJJJJJJJJJJ',
    'JJJJJJJJJJJJJJJJJJJJJJJJ',
    'JJJJJJJJJJJJJJJJJJJJJJJJ',
    'JJJJJJJJJJJJJJJJJJJJJJJJ', // 5
    'JJJJJJJJJJJJJJJJJJJJJJJJ',
    'JJJJJJJJJJJJJJJJJJJJJJJJ',
    'JJJJJJJJJJJJJJJJJJJJJJJJ',
    'JJJJJJJJJJJJJJJJJJJJJJJJ',
    'JJJJJJJJJJJJJJJJJJJJJJJJ', // 10
    'JJJJJJJJJJJJJJJJJJJJJJJJ',
    'JJJJJJJJJJJJJJJJJJJJJJJJ',
    'JJJJJJJJJJJJJJJJJJJJJJJJ',
    'JJJJJJJJJJJJJJJJJJJJJJJJ',
    'JJJJJJJJJJJJJJJJJJJJJJJJ', // 15
    'JJJJJJJJJJJJJJJJJJJJJJJJ',
    'JJJJJJJJJJJJJJJJJJJJJJJJ',
    'JJJJJJJJJJJJJJJJJJJJJJJJ',
    'JJJJJJJJJJJJJJJJJJJJJJJJ',
    'JJJJJJJJJJJJJJJJJJJJJJJJ', // 20
    'JJJJJJJJJJJJJJJJJJJJJJJJ',
    'JJJJJJJJJJJJJJJJJJJJJJJJ',
    'JJJJJJJJJJJJJJJJJJJJJJJJ',
  ],
});

/** The winning line along a row. */
export const TTT_LINE_ROW = defineSprite({
  name: 'ticTacToe.line.row',
  origin: [0, 0],
  rows: [
    '.tttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttt.', // 0
    'tttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttt',
    'tttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttt',
    '.tttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttttt.',
  ],
});

/** The winning line down a column. */
export const TTT_LINE_COLUMN = defineSprite({
  name: 'ticTacToe.line.column',
  origin: [0, 0],
  rows: [
    '.tt.', // 0
    'tttt',
    'tttt',
    'tttt',
    'tttt',
    'tttt', // 5
    'tttt',
    'tttt',
    'tttt',
    'tttt',
    'tttt', // 10
    'tttt',
    'tttt',
    'tttt',
    'tttt',
    'tttt', // 15
    'tttt',
    'tttt',
    'tttt',
    'tttt',
    'tttt', // 20
    'tttt',
    'tttt',
    'tttt',
    'tttt',
    'tttt', // 25
    'tttt',
    'tttt',
    'tttt',
    'tttt',
    'tttt', // 30
    'tttt',
    'tttt',
    'tttt',
    'tttt',
    'tttt', // 35
    'tttt',
    'tttt',
    'tttt',
    'tttt',
    'tttt', // 40
    'tttt',
    'tttt',
    'tttt',
    'tttt',
    'tttt', // 45
    'tttt',
    'tttt',
    'tttt',
    'tttt',
    'tttt', // 50
    'tttt',
    'tttt',
    'tttt',
    'tttt',
    'tttt', // 55
    'tttt',
    'tttt',
    'tttt',
    'tttt',
    'tttt', // 60
    'tttt',
    'tttt',
    'tttt',
    'tttt',
    'tttt', // 65
    'tttt',
    'tttt',
    'tttt',
    'tttt',
    'tttt', // 70
    'tttt',
    'tttt',
    'tttt',
    'tttt',
    '.tt.', // 75
  ],
});

/** The winning line from the top left to the bottom right. */
export const TTT_LINE_DOWN = defineSprite({
  name: 'ticTacToe.line.down',
  origin: [0, 0],
  rows: [
    '............................................................................', // 0
    '............................................................................',
    '...tt.......................................................................',
    '..tttt......................................................................',
    '..ttttt.....................................................................',
    '...ttttt....................................................................', // 5
    '....ttttt...................................................................',
    '.....ttttt..................................................................',
    '......ttttt.................................................................',
    '.......ttttt................................................................',
    '........ttttt...............................................................', // 10
    '.........ttttt..............................................................',
    '..........ttttt.............................................................',
    '...........ttttt............................................................',
    '............ttttt...........................................................',
    '.............ttttt..........................................................', // 15
    '..............ttttt.........................................................',
    '...............ttttt........................................................',
    '................ttttt.......................................................',
    '.................ttttt......................................................',
    '..................ttttt.....................................................', // 20
    '...................ttttt....................................................',
    '....................ttttt...................................................',
    '.....................ttttt..................................................',
    '......................ttttt.................................................',
    '.......................ttttt................................................', // 25
    '........................ttttt...............................................',
    '.........................ttttt..............................................',
    '..........................ttttt.............................................',
    '...........................ttttt............................................',
    '............................ttttt...........................................', // 30
    '.............................ttttt..........................................',
    '..............................ttttt.........................................',
    '...............................ttttt........................................',
    '................................ttttt.......................................',
    '.................................ttttt......................................', // 35
    '..................................ttttt.....................................',
    '...................................ttttt....................................',
    '....................................ttttt...................................',
    '.....................................ttttt..................................',
    '......................................ttttt.................................', // 40
    '.......................................ttttt................................',
    '........................................ttttt...............................',
    '.........................................ttttt..............................',
    '..........................................ttttt.............................',
    '...........................................ttttt............................', // 45
    '............................................ttttt...........................',
    '.............................................ttttt..........................',
    '..............................................ttttt.........................',
    '...............................................ttttt........................',
    '................................................ttttt.......................', // 50
    '.................................................ttttt......................',
    '..................................................ttttt.....................',
    '...................................................ttttt....................',
    '....................................................ttttt...................',
    '.....................................................ttttt..................', // 55
    '......................................................ttttt.................',
    '.......................................................ttttt................',
    '........................................................ttttt...............',
    '.........................................................ttttt..............',
    '..........................................................ttttt.............', // 60
    '...........................................................ttttt............',
    '............................................................ttttt...........',
    '.............................................................ttttt..........',
    '..............................................................ttttt.........',
    '...............................................................ttttt........', // 65
    '................................................................ttttt.......',
    '.................................................................ttttt......',
    '..................................................................ttttt.....',
    '...................................................................ttttt....',
    '....................................................................ttttt...', // 70
    '.....................................................................ttttt..',
    '......................................................................tttt..',
    '.......................................................................tt...',
    '............................................................................',
    '............................................................................', // 75
  ],
});

/** The winning line from the top right to the bottom left. */
export const TTT_LINE_UP = defineSprite({
  name: 'ticTacToe.line.up',
  origin: [0, 0],
  rows: [
    '............................................................................', // 0
    '............................................................................',
    '.......................................................................tt...',
    '......................................................................tttt..',
    '.....................................................................ttttt..',
    '....................................................................ttttt...', // 5
    '...................................................................ttttt....',
    '..................................................................ttttt.....',
    '.................................................................ttttt......',
    '................................................................ttttt.......',
    '...............................................................ttttt........', // 10
    '..............................................................ttttt.........',
    '.............................................................ttttt..........',
    '............................................................ttttt...........',
    '...........................................................ttttt............',
    '..........................................................ttttt.............', // 15
    '.........................................................ttttt..............',
    '........................................................ttttt...............',
    '.......................................................ttttt................',
    '......................................................ttttt.................',
    '.....................................................ttttt..................', // 20
    '....................................................ttttt...................',
    '...................................................ttttt....................',
    '..................................................ttttt.....................',
    '.................................................ttttt......................',
    '................................................ttttt.......................', // 25
    '...............................................ttttt........................',
    '..............................................ttttt.........................',
    '.............................................ttttt..........................',
    '............................................ttttt...........................',
    '...........................................ttttt............................', // 30
    '..........................................ttttt.............................',
    '.........................................ttttt..............................',
    '........................................ttttt...............................',
    '.......................................ttttt................................',
    '......................................ttttt.................................', // 35
    '.....................................ttttt..................................',
    '....................................ttttt...................................',
    '...................................ttttt....................................',
    '..................................ttttt.....................................',
    '.................................ttttt......................................', // 40
    '................................ttttt.......................................',
    '...............................ttttt........................................',
    '..............................ttttt.........................................',
    '.............................ttttt..........................................',
    '............................ttttt...........................................', // 45
    '...........................ttttt............................................',
    '..........................ttttt.............................................',
    '.........................ttttt..............................................',
    '........................ttttt...............................................',
    '.......................ttttt................................................', // 50
    '......................ttttt.................................................',
    '.....................ttttt..................................................',
    '....................ttttt...................................................',
    '...................ttttt....................................................',
    '..................ttttt.....................................................', // 55
    '.................ttttt......................................................',
    '................ttttt.......................................................',
    '...............ttttt........................................................',
    '..............ttttt.........................................................',
    '.............ttttt..........................................................', // 60
    '............ttttt...........................................................',
    '...........ttttt............................................................',
    '..........ttttt.............................................................',
    '.........ttttt..............................................................',
    '........ttttt...............................................................', // 65
    '.......ttttt................................................................',
    '......ttttt.................................................................',
    '.....ttttt..................................................................',
    '....ttttt...................................................................',
    '...ttttt....................................................................', // 70
    '..ttttt.....................................................................',
    '..tttt......................................................................',
    '...tt.......................................................................',
    '............................................................................',
    '............................................................................', // 75
  ],
});

export const TIC_TAC_TOE_SPRITES: readonly Sprite[] = [
  TTT_BOARD,
  TTT_X,
  TTT_O,
  TTT_FREE,
  TTT_LINE_ROW,
  TTT_LINE_COLUMN,
  TTT_LINE_DOWN,
  TTT_LINE_UP,
];
