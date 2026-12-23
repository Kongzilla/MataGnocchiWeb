import { defineSprite } from '../sprite';
import type { Sprite } from '../sprite';

// Mental math (milestone 11, part 2): the blackboard with the sum and the answer cards, drawn on the board
// games' stage (boardGames.ts) with the numbers of digits.ts. Nothing here uses the gnocchi body colors.
//
// Keys: k outline, w white, n brown frame, x slate. The cards keep `k` for their outline only, recolored gold
// while they wait, green or red once answered.

/** The blackboard on the wall: a brown frame around dark slate. */
export const MATH_BOARD = defineSprite({
  name: 'mentalMath.board',
  origin: [0, 0],
  rows: [
    '.kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk.', // 0
    'knnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnk',
    'knnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnk',
    'knnxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxnnk',
    'knnxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxnnk',
    'knnxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxnnk', // 5
    'knnxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxnnk',
    'knnxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxnnk',
    'knnxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxnnk',
    'knnxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxnnk',
    'knnxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxnnk', // 10
    'knnxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxnnk',
    'knnxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxnnk',
    'knnxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxnnk',
    'knnxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxnnk',
    'knnxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxnnk', // 15
    'knnxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxnnk',
    'knnxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxnnk',
    'knnxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxnnk',
    'knnxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxnnk',
    'knnxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxnnk', // 20
    'knnxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxnnk',
    'knnxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxnnk',
    'knnxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxnnk',
    'knnxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxnnk',
    'knnxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxnnk', // 25
    'knnxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxnnk',
    'knnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnk',
    'knnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnk',
    '.kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk.',
  ],
});

/** An answer card, white like the others. */
export const MATH_CARD = defineSprite({
  name: 'mentalMath.card',
  origin: [0, 0],
  rows: [
    '.kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk.', // 0
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk', // 5
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk', // 10
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk', // 15
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk', // 20
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk', // 25
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk', // 30
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    '.kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk.',
  ],
});

/** An answered card: the same with a 2-px outline, to be recolored green or red. */
export const MATH_CARD_MARKED = defineSprite({
  name: 'mentalMath.card.marked',
  origin: [0, 0],
  rows: [
    '.kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk.', // 0
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
    'kkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkk',
    'kkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkk',
    'kkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkk',
    'kkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkk', // 5
    'kkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkk',
    'kkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkk',
    'kkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkk',
    'kkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkk',
    'kkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkk', // 10
    'kkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkk',
    'kkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkk',
    'kkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkk',
    'kkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkk',
    'kkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkk', // 15
    'kkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkk',
    'kkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkk',
    'kkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkk',
    'kkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkk',
    'kkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkk', // 20
    'kkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkk',
    'kkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkk',
    'kkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkk',
    'kkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkk',
    'kkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkk', // 25
    'kkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkk',
    'kkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkk',
    'kkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkk',
    'kkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkk',
    'kkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkk', // 30
    'kkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkk',
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
    '.kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk.',
  ],
});

export const MENTAL_MATH_SPRITES: readonly Sprite[] = [MATH_BOARD, MATH_CARD, MATH_CARD_MARKED];
