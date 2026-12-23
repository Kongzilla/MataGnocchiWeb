import type { Animation, PoseFrame, PropPart } from '../animation';
import { defineSprite } from '../sprite';
import type { Point, Sprite } from '../sprite';
import { IDLE } from './gnocchi';

// Board games (milestone 11): the stage the minigames are played on, full screen. The cards of rock
// paper scissors, the pips of the six rounds, the words, the Back button, a cosy game-night room (a light
// wallpaper, a wooden floor, a lamp, a shelf and a rug) and the pet's two reactions after a round. The pet's game faces are not
// sprites: `gameFaceAppearance` (appearance.ts) shows one of its statuses.
//
// The cards are white, share one size and keep `k` for their outline only, so a blink can recolor it gold
// (`{ k: 't' }`); their pictures are outlined with `x`. Nothing here uses the gnocchi body colors.
//
// Keys: k outline, x picture outline, e beige, g/G grey, w white, c/u blue, p pink, r/R red,
// t gold, m/v/q violets, l/L green, y/o yellow and orange, n/N brown, J/I/E the light wall.

// ---------- cards (about 30×40) ----------

/** Rock: a grey stone with flat faces, a crack and a few specks. */
export const CARD_ROCK = defineSprite({
  name: 'boardGames.card.rock',
  origin: [0, 0],
  rows: [
    '..kkkkkkkkkkkkkkkkkkkkkkkkkk..', // 0
    '.kwwwwwwwwwwwwwwwwwwwwwwwwwwk.',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwk', // 5
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwk', // 10
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwxxxxxxxxwwwwwwwwwwwwk',
    'kwwwwwwwxgwwwwwwGxwwwwwwwwwwwk',
    'kwwwwwwxgwggggggGGxxwwwwwwwwwk',
    'kwwwwwxgwggwwwggGGGGxwwwwwwwwk', // 15
    'kwwwwxgwggggggggGGGGGxxwwwwwwk',
    'kwwwwxGGGGGGGGGGGGGGGGGxwwwwwk',
    'kwwwxgggggggggggGGGGGGGGxwwwwk',
    'kwwwxggggggggggggGGGgGGGxwwwwk',
    'kwwwxgggggggggggggGGGGGgxwwwwk', // 20
    'kwwwxgggggggggggggGGGGGGGxwwwk',
    'kwwwxggggggGgggggggGGGgGGxwwwk',
    'kwwwwxggGgggGgggggGgGGGGGxwwwk',
    'kwwwwxggggggGgggggggGgGGxwwwwk',
    'kwwwwxgggggggGgggggggGGxwwwwwk', // 25
    'kwwwwwxgggggggggggggggxwwwwwwk',
    'kwwwwwwxxxxxxxxxxxxxxxwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwk', // 30
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwk', // 35
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    '.kwwwwwwwwwwwwwwwwwwwwwwwwwwk.',
    '..kkkkkkkkkkkkkkkkkkkkkkkkkk..',
  ],
});

/** Paper: a lined sheet with a red margin and a folded corner. */
export const CARD_PAPER = defineSprite({
  name: 'boardGames.card.paper',
  origin: [0, 0],
  rows: [
    '..kkkkkkkkkkkkkkkkkkkkkkkkkk..', // 0
    '.kwwwwwwwwwwwwwwwwwwwwwwwwwwk.',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwk', // 5
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwxxxxxxxxxxxxxwwwwwwwwwwk',
    'kwwwwwxwwpwwwwwwwwxxwwwwwwwwwk', // 10
    'kwwwwwxwwpwwwwwwwwxgxwwwwwwwwk',
    'kwwwwwxwwpwwwwwwwwxggxwwwwwwwk',
    'kwwwwwxccpccccccccxgggxwwwwwwk',
    'kwwwwwxwwpwwwwwwwwxxxxxxwwwwwk',
    'kwwwwwxwwpwwwwwwwwwwwwwxwwwwwk', // 15
    'kwwwwwxccpcccccccccccccxwwwwwk',
    'kwwwwwxwwpwwwwwwwwwwwwwxwwwwwk',
    'kwwwwwxwwpwwwwwwwwwwwwwxwwwwwk',
    'kwwwwwxccpcccccccccccccxwwwwwk',
    'kwwwwwxwwpwwwwwwwwwwwwwxwwwwwk', // 20
    'kwwwwwxwwpwwwwwwwwwwwwwxwwwwwk',
    'kwwwwwxccpcccccccccccccxwwwwwk',
    'kwwwwwxwwpwwwwwwwwwwwwwxwwwwwk',
    'kwwwwwxwwpwwwwwwwwwwwwwxwwwwwk',
    'kwwwwwxccpcccccccccccccxwwwwwk', // 25
    'kwwwwwxwwpwwwwwwwwwwwwwxwwwwwk',
    'kwwwwwxwwpwwwwwwwwwwwwwxwwwwwk',
    'kwwwwwxccpcccccccccccccxwwwwwk',
    'kwwwwwxwwpwwwwwwwwwwwwwxwwwwwk',
    'kwwwwwxxxxxxxxxxxxxxxxxxwwwwwk', // 30
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwk', // 35
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    '.kwwwwwwwwwwwwwwwwwwwwwwwwwwk.',
    '..kkkkkkkkkkkkkkkkkkkkkkkkkk..',
  ],
});

/** Scissors: open, the cutting edges shining on the inside, a gold screw, red handles. */
export const CARD_SCISSORS = defineSprite({
  name: 'boardGames.card.scissors',
  origin: [0, 0],
  rows: [
    '..kkkkkkkkkkkkkkkkkkkkkkkkkk..', // 0
    '.kwwwwwwwwwwwwwwwwwwwwwwwwwwk.',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwk', // 5
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwxwwwwwwwwwwwwwxwwwwwwwk',
    'kwwwwwxGxwwwwwwwwwwwxgxwwwwwwk',
    'kwwwwwxGxwwwwwwwwwwwxgxwwwwwwk',
    'kwwwwwwxGxwwwwwwwwwxgxwwwwwwwk', // 10
    'kwwwwwwxGxwwwwwwwwwxgxwwwwwwwk',
    'kwwwwwwxGwxwwwwwwwxwgxwwwwwwwk',
    'kwwwwwwwxwwxwwwwwxwwxwwwwwwwwk',
    'kwwwwwwwxGwxwwwwwxwgxwwwwwwwwk',
    'kwwwwwwwxGGwxwwwxwggxwwwwwwwwk', // 15
    'kwwwwwwwwxGwxwwwxwgxwwwwwwwwwk',
    'kwwwwwwwwxGGwxwxwggxwwwwwwwwwk',
    'kwwwwwwwwxGGwwxwwggxwwwwwwwwwk',
    'kwwwwwwwwwxGGwxwggxwwwwwwwwwwk',
    'kwwwwwwwwwxGGxwgggxwwwwwwwwwwk', // 20
    'kwwwwwwwwwxGxgtgggxwwwwwwwwwwk',
    'kwwwwwwwwwwxgggxgxwwwwwwwwwwwk',
    'kwwwwwwwwwxrrxGxrrxwwwwwwwwwwk',
    'kwwwwwwwxxrrxwwwxrrxxwwwwwwwwk',
    'kwwwwwwxrrrrxwwwxrrrrxwwwwwwwk', // 25
    'kwwwwwxrrxxrrxwxrrxxrrxwwwwwwk',
    'kwwwwwxrxwwxrxwxrxwwxrxwwwwwwk',
    'kwwwwwxrxwwxrxwxrxwwxrxwwwwwwk',
    'kwwwwwxRrxxrRxwxRrxxrRxwwwwwwk',
    'kwwwwwwxRRRRxwwwxRRRRxwwwwwwwk', // 30
    'kwwwwwwwxxxxwwwwwxxxxwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwk', // 35
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    '.kwwwwwwwwwwwwwwwwwwwwwwwwwwk.',
    '..kkkkkkkkkkkkkkkkkkkkkkkkkk..',
  ],
});

/** The pet's card, face down: a violet lattice. */
export const CARD_BACK = defineSprite({
  name: 'boardGames.card.back',
  origin: [0, 0],
  rows: [
    '..kkkkkkkkkkkkkkkkkkkkkkkkkk..', // 0
    '.kwwwwwwwwwwwwwwwwwwwwwwwwwwk.',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwmmmmmmmmmmmmmmmmmmmmmmmmwwk',
    'kwwmvqqqvqvqqqvqvqqqvqvqqqmwwk',
    'kwwmqvqvqqqvqvqqqvqvqqqvqvmwwk', // 5
    'kwwmqqvqqqqqvqqqqqvqqqqqvqmwwk',
    'kwwmqvqvqqqvqvqqqvqvqqqvqvmwwk',
    'kwwmvqqqvqvqqqvqvqqqvqvqqqmwwk',
    'kwwmqqqqqvqqqqqvqqqqqvqqqqmwwk',
    'kwwmvqqqvqvqqqvqvqqqvqvqqqmwwk', // 10
    'kwwmqvqvqqqvqvqqqvqvqqqvqvmwwk',
    'kwwmqqvqqqqqvqqqqqvqqqqqvqmwwk',
    'kwwmqvqvqqqvqvqqqvqvqqqvqvmwwk',
    'kwwmvqqqvqvqqqvqvqqqvqvqqqmwwk',
    'kwwmqqqqqvqqqqqvqqqqqvqqqqmwwk', // 15
    'kwwmvqqqvqvqqqvqvqqqvqvqqqmwwk',
    'kwwmqvqvqqqvqvqqqvqvqqqvqvmwwk',
    'kwwmqqvqqqqqvqqqqqvqqqqqvqmwwk',
    'kwwmqvqvqqqvqvqqqvqvqqqvqvmwwk',
    'kwwmvqqqvqvqqqvqvqqqvqvqqqmwwk', // 20
    'kwwmqqqqqvqqqqqvqqqqqvqqqqmwwk',
    'kwwmvqqqvqvqqqvqvqqqvqvqqqmwwk',
    'kwwmqvqvqqqvqvqqqvqvqqqvqvmwwk',
    'kwwmqqvqqqqqvqqqqqvqqqqqvqmwwk',
    'kwwmqvqvqqqvqvqqqvqvqqqvqvmwwk', // 25
    'kwwmvqqqvqvqqqvqvqqqvqvqqqmwwk',
    'kwwmqqqqqvqqqqqvqqqqqvqqqqmwwk',
    'kwwmvqqqvqvqqqvqvqqqvqvqqqmwwk',
    'kwwmqvqvqqqvqvqqqvqvqqqvqvmwwk',
    'kwwmqqvqqqqqvqqqqqvqqqqqvqmwwk', // 30
    'kwwmqvqvqqqvqvqqqvqvqqqvqvmwwk',
    'kwwmvqqqvqvqqqvqvqqqvqvqqqmwwk',
    'kwwmqqqqqvqqqqqvqqqqqvqqqqmwwk',
    'kwwmvqqqvqvqqqvqvqqqvqvqqqmwwk',
    'kwwmqvqvqqqvqvqqqvqvqqqvqvmwwk', // 35
    'kwwmmmmmmmmmmmmmmmmmmmmmmmmwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    '.kwwwwwwwwwwwwwwwwwwwwwwwwwwk.',
    '..kkkkkkkkkkkkkkkkkkkkkkkkkk..',
  ],
});

/** A card edge-on, half way through its flip: a thin white sliver in its outline, with no color from the back. */
export const CARD_FLIP = defineSprite({
  name: 'boardGames.card.flip',
  origin: [0, 0],
  rows: [
    '..............k...............', // 0
    '.............kwk..............',
    '.............kwk..............',
    '.............kwk..............',
    '.............kwk..............',
    '.............kwk..............', // 5
    '.............kwk..............',
    '.............kwk..............',
    '.............kwk..............',
    '.............kwk..............',
    '.............kwk..............', // 10
    '.............kwk..............',
    '.............kwk..............',
    '.............kwk..............',
    '.............kwk..............',
    '.............kwk..............', // 15
    '.............kwk..............',
    '.............kwk..............',
    '.............kwk..............',
    '.............kwk..............',
    '.............kwk..............', // 20
    '.............kwk..............',
    '.............kwk..............',
    '.............kwk..............',
    '.............kwk..............',
    '.............kwk..............', // 25
    '.............kwk..............',
    '.............kwk..............',
    '.............kwk..............',
    '.............kwk..............',
    '.............kwk..............', // 30
    '.............kwk..............',
    '.............kwk..............',
    '.............kwk..............',
    '.............kwk..............',
    '.............kwk..............', // 35
    '.............kwk..............',
    '.............kwk..............',
    '.............kwk..............',
    '..............k...............',
  ],
});

/** A round not played yet. */
export const PIP_PENDING = defineSprite({
  name: 'boardGames.pip.pending',
  origin: [0, 0],
  rows: [
    '..GGG..', // 0
    '.GgggG.',
    'GgggggG',
    'GgggggG',
    'GgggggG',
    '.GgggG.', // 5
    '..GGG..',
  ],
});

/** A round the player succeeded in: a green tick. */
export const PIP_GOOD = defineSprite({
  name: 'boardGames.pip.good',
  origin: [0, 0],
  rows: [
    '..LLL..', // 0
    '.LlllL.',
    'LllllwL',
    'LlwlwlL',
    'LllwllL',
    '.LlllL.', // 5
    '..LLL..',
  ],
});

/** A round they didn't: a red cross. */
export const PIP_BAD = defineSprite({
  name: 'boardGames.pip.bad',
  origin: [0, 0],
  rows: [
    '..RRR..', // 0
    '.RrrrR.',
    'RrwrwrR',
    'RrrwrrR',
    'RrwrwrR',
    '.RrrrR.', // 5
    '..RRR..',
  ],
});

/** "LOSE!", at the start of a game. */
export const WORD_LOSE = defineSprite({
  name: 'boardGames.word.lose',
  origin: [0, 0],
  rows: [
    'kkkk...........kkkkkkkk.....kkkkkkkkkk.kkkkkkkkkkkk.kkkk', // 0
    'kwwk...........kwwwwwwk.....kwwwwwwwwk.kwwwwwwwwwwk.kwwk',
    'kwwk.........kkkwwwwwwkkk.kkkwwwwwwwwk.kwwwwwwwwwwk.kwwk',
    'kwwk.........kwwkkkkkkwwk.kwwkkkkkkkkk.kwwkkkkkkkkk.kwwk',
    'kwwk.........kwwkkkkkkwwk.kwwkkkkkkkkk.kwwkkkkkkkkk.kwwk',
    'kwwk.........kwwk....kwwk.kwwk.........kwwk.........kwwk', // 5
    'kwwk.........kwwk....kwwk.kwwkkkkkkk...kwwkkkkkkk...kwwk',
    'kwwk.........kwwk....kwwk.kkkwwwwwwk...kwwwwwwwwk...kwwk',
    'kwwk.........kwwk....kwwk.kkkwwwwwwkkk.kwwwwwwwwk...kwwk',
    'kwwk.........kwwk....kwwk...kkkkkkkwwk.kwwkkkkkkk...kwwk',
    'kwwk.........kwwk....kwwk...kkkkkkkwwk.kwwkkkkkkk...kwwk', // 10
    'kggk.........kggk....kggk.........kggk.kggk.........kkkk',
    'kggkkkkkkkkk.kggkkkkkkggk.kkkkkkkkkggk.kggkkkkkkkkk.kkkk',
    'kggggggggggk.kkkggggggkkk.kggggggggkkk.kggggggggggk.kggk',
    'kggggggggggk.kkkggggggkkk.kggggggggkkk.kggggggggggk.kggk',
    'kkkkkkkkkkkk...kkkkkkkk...kkkkkkkkkk...kkkkkkkkkkkk.kkkk', // 15
    'kkkkkkkkkkkk...kkkkkkkk...kkkkkkkkkk...kkkkkkkkkkkk.kkkk',
  ],
});

/** "GUESS!", at the start of number guessing. */
export const WORD_GUESS = defineSprite({
  name: 'boardGames.word.guess',
  origin: [0, 0],
  rows: [
    '..kkkkkkkkkk.kkkk....kkkk.kkkkkkkkkkkk...kkkkkkkkkk...kkkkkkkkkk.kkkk', // 0
    '..kwwwwwwwwk.kwwk....kwwk.kwwwwwwwwwwk...kwwwwwwwwk...kwwwwwwwwk.kwwk',
    'kkkwwwwwwwwk.kwwk....kwwk.kwwwwwwwwwwk.kkkwwwwwwwwk.kkkwwwwwwwwk.kwwk',
    'kwwkkkkkkkkk.kwwk....kwwk.kwwkkkkkkkkk.kwwkkkkkkkkk.kwwkkkkkkkkk.kwwk',
    'kwwkkkkkkkkk.kwwk....kwwk.kwwkkkkkkkkk.kwwkkkkkkkkk.kwwkkkkkkkkk.kwwk',
    'kwwk.........kwwk....kwwk.kwwk.........kwwk.........kwwk.........kwwk', // 5
    'kwwkkkkkkkkk.kwwk....kwwk.kwwkkkkkkk...kwwkkkkkkk...kwwkkkkkkk...kwwk',
    'kwwkkwwwwwwk.kwwk....kwwk.kwwwwwwwwk...kkkwwwwwwk...kkkwwwwwwk...kwwk',
    'kwwkkwwwwwwk.kwwk....kwwk.kwwwwwwwwk...kkkwwwwwwkkk.kkkwwwwwwkkk.kwwk',
    'kwwkkkkkkwwk.kwwk....kwwk.kwwkkkkkkk.....kkkkkkkwwk...kkkkkkkwwk.kwwk',
    'kwwkkkkkkwwk.kwwk....kwwk.kwwkkkkkkk.....kkkkkkkwwk...kkkkkkkwwk.kwwk', // 10
    'kggk....kggk.kggk....kggk.kggk.................kggk.........kggk.kkkk',
    'kggkkkkkkggk.kggkkkkkkggk.kggkkkkkkkkk.kkkkkkkkkggk.kkkkkkkkkggk.kkkk',
    'kkkggggggggk.kkkggggggkkk.kggggggggggk.kggggggggkkk.kggggggggkkk.kggk',
    'kkkggggggggk.kkkggggggkkk.kggggggggggk.kggggggggkkk.kggggggggkkk.kggk',
    '..kkkkkkkkkk...kkkkkkkk...kkkkkkkkkkkk.kkkkkkkkkk...kkkkkkkkkk...kkkk', // 15
    '..kkkkkkkkkk...kkkkkkkk...kkkkkkkkkkkk.kkkkkkkkkk...kkkkkkkkkk...kkkk',
  ],
});

/** "SOLVE!", at the start of mental math. */
export const WORD_SOLVE = defineSprite({
  name: 'boardGames.word.solve',
  origin: [0, 0],
  rows: [
    '..kkkkkkkkkk...kkkkkkkk...kkkk.........kkkk....kkkk.kkkkkkkkkkkk.kkkk', // 0
    '..kwwwwwwwwk...kwwwwwwk...kwwk.........kwwk....kwwk.kwwwwwwwwwwk.kwwk',
    'kkkwwwwwwwwk.kkkwwwwwwkkk.kwwk.........kwwk....kwwk.kwwwwwwwwwwk.kwwk',
    'kwwkkkkkkkkk.kwwkkkkkkwwk.kwwk.........kwwk....kwwk.kwwkkkkkkkkk.kwwk',
    'kwwkkkkkkkkk.kwwkkkkkkwwk.kwwk.........kwwk....kwwk.kwwkkkkkkkkk.kwwk',
    'kwwk.........kwwk....kwwk.kwwk.........kwwk....kwwk.kwwk.........kwwk', // 5
    'kwwkkkkkkk...kwwk....kwwk.kwwk.........kwwk....kwwk.kwwkkkkkkk...kwwk',
    'kkkwwwwwwk...kwwk....kwwk.kwwk.........kwwk....kwwk.kwwwwwwwwk...kwwk',
    'kkkwwwwwwkkk.kwwk....kwwk.kwwk.........kwwk....kwwk.kwwwwwwwwk...kwwk',
    '..kkkkkkkwwk.kwwk....kwwk.kwwk.........kwwk....kwwk.kwwkkkkkkk...kwwk',
    '..kkkkkkkwwk.kwwk....kwwk.kwwk.........kwwkkkkkkwwk.kwwkkkkkkk...kwwk', // 10
    '........kggk.kggk....kggk.kggk.........kkkggkkggkkk.kggk.........kkkk',
    'kkkkkkkkkggk.kggkkkkkkggk.kggkkkkkkkkk.kkkggkkggkkk.kggkkkkkkkkk.kkkk',
    'kggggggggkkk.kkkggggggkkk.kggggggggggk...kkkggkkk...kggggggggggk.kggk',
    'kggggggggkkk.kkkggggggkkk.kggggggggggk...kkkggkkk...kggggggggggk.kggk',
    'kkkkkkkkkk.....kkkkkkkk...kkkkkkkkkkkk.....kkkk.....kkkkkkkkkkkk.kkkk', // 15
    'kkkkkkkkkk.....kkkkkkkk...kkkkkkkkkkkk.....kkkk.....kkkkkkkkkkkk.kkkk',
  ],
});

/** "YAY!", when the game is won (three rounds lost). */
export const WORD_YAY = defineSprite({
  name: 'boardGames.word.yay',
  origin: [0, 0],
  rows: [
    'kkkk....kkkk...kkkkkkkk...kkkk....kkkk.kkkk', // 0
    'kyyk....kyyk...kyyyyyyk...kyyk....kyyk.kyyk',
    'kyyk....kyyk.kkkyyyyyykkk.kyyk....kyyk.kyyk',
    'kyyk....kyyk.kyykkkkkkyyk.kyyk....kyyk.kyyk',
    'kyykkkkkkyyk.kyykkkkkkyyk.kyykkkkkkyyk.kyyk',
    'kkkyykkyykkk.kyyk....kyyk.kkkyykkyykkk.kyyk', // 5
    'kkkyykkyykkk.kyykkkkkkyyk.kkkyykkyykkk.kyyk',
    '..kkkyykkk...kyyyyyyyyyyk...kkkyykkk...kyyk',
    '..kkkyykkk...kyyyyyyyyyyk...kkkyykkk...kyyk',
    '....kyyk.....kyykkkkkkyyk.....kyyk.....kyyk',
    '....kyyk.....kyykkkkkkyyk.....kyyk.....kyyk', // 10
    '....kook.....kook....kook.....kook.....kkkk',
    '....kook.....kook....kook.....kook.....kkkk',
    '....kook.....kook....kook.....kook.....kook',
    '....kook.....kook....kook.....kook.....kook',
    '....kkkk.....kkkk....kkkk.....kkkk.....kkkk', // 15
    '....kkkk.....kkkk....kkkk.....kkkk.....kkkk',
  ],
});

/** "AWW", when it is lost. */
export const WORD_AWW = defineSprite({
  name: 'boardGames.word.aww',
  origin: [0, 0],
  rows: [
    '..kkkkkkkk...kkkk....kkkk.kkkk....kkkk', // 0
    '..kcccccck...kcck....kcck.kcck....kcck',
    'kkkcccccckkk.kcck....kcck.kcck....kcck',
    'kcckkkkkkcck.kcck....kcck.kcck....kcck',
    'kcckkkkkkcck.kcck....kcck.kcck....kcck',
    'kcck....kcck.kcck....kcck.kcck....kcck', // 5
    'kcckkkkkkcck.kcckkkkkkcck.kcckkkkkkcck',
    'kcccccccccck.kcckkcckkcck.kcckkcckkcck',
    'kcccccccccck.kcckkcckkcck.kcckkcckkcck',
    'kcckkkkkkcck.kcckkcckkcck.kcckkcckkcck',
    'kcckkkkkkcck.kcckkcckkcck.kcckkcckkcck', // 10
    'kuuk....kuuk.kuuuukkuuuuk.kuuuukkuuuuk',
    'kuuk....kuuk.kuuuukkuuuuk.kuuuukkuuuuk',
    'kuuk....kuuk.kuukkkkkkuuk.kuukkkkkkuuk',
    'kuuk....kuuk.kuukkkkkkuuk.kuukkkkkkuuk',
    'kkkk....kkkk.kkkk....kkkk.kkkk....kkkk', // 15
    'kkkk....kkkk.kkkk....kkkk.kkkk....kkkk',
  ],
});

/** The wall: a light wallpaper, the game screen's background color (`J`), with small olive diamonds. */
export const ROOM_TILE = defineSprite({
  name: 'boardGames.room.tile',
  origin: [0, 0],
  rows: [
    'JJJJJJJJJJJJJJJJ', // 0
    'JJJJIJJJJJJJJJJJ',
    'JJJIJIJJJJJJJJJJ',
    'JJIJJJIJJJJJJJJJ',
    'JIJJEJJIJJJJJJJJ',
    'JJIJJJIJJJJJJJJJ', // 5
    'JJJIJIJJJJJJJJJJ',
    'JJJJIJJJJJJJJJJJ',
    'JJJJJJJJJJJJJJJJ',
    'JJJJJJJJJJJJIJJJ',
    'JJJJJJJJJJJIJIJJ', // 10
    'JJJJJJJJJJIJJJIJ',
    'JJJJJJJJJIJJEJJI',
    'JJJJJJJJJJIJJJIJ',
    'JJJJJJJJJJJIJIJJ',
    'JJJJJJJJJJJJIJJJ', // 15
  ],
});

/** The floor: wooden planks, a seamless tile. */
export const ROOM_FLOOR = defineSprite({
  name: 'boardGames.room.floor',
  origin: [0, 0],
  rows: [
    'nnnnnnnnnnnnnnnn', // 0
    'nnnnnnnnnnnnnnnn',
    'nnnnnnnNnnnnnnnn',
    'nnnnnnnNnnnnnnnn',
    'NNNNNNNNNNNNNNNN',
    'nnnnnnnnnnnnnnnn', // 5
    'nnnnnnnnnnnnnnnn',
    'nnNnnnnnnnnnnnnn',
    'nnNnnnnnnnnnnnnn',
    'NNNNNNNNNNNNNNNN',
  ],
});
/** The floor's edge, along its top. */
export const ROOM_EDGE = defineSprite({
  name: 'boardGames.room.edge',
  origin: [0, 0],
  rows: [
    'kkkkkkkkkkkkkkkk',
    'NNNNNNNNNNNNNNNN',
  ],
});

/** A floor lamp. Origin: the middle of its foot. */
export const ROOM_LAMP = defineSprite({
  name: 'boardGames.room.lamp',
  origin: [7, 33],
  rows: [
    '...kkkkkkkk...', // 0
    '..kyyyyyyyyk..',
    '..kyyyyyyyok..',
    '.kyyyyyyyyook.',
    '.kyyyyyyyyook.',
    'kyyyyyyyyyyook', // 5
    'kkkkkkkkkkkkkk',
    '......kk......',
    '......Gk......',
    '......Gk......',
    '......Gk......', // 10
    '......Gk......',
    '......Gk......',
    '......Gk......',
    '......Gk......',
    '......Gk......', // 15
    '......Gk......',
    '......Gk......',
    '......Gk......',
    '......Gk......',
    '......Gk......', // 20
    '......Gk......',
    '......Gk......',
    '......Gk......',
    '......Gk......',
    '......Gk......', // 25
    '......Gk......',
    '......Gk......',
    '......Gk......',
    '......Gk......',
    '......Gk......', // 30
    '....kkkkkk....',
    '...kGGGGGGk...',
    '...kkkkkkkk...',
  ],
});

/** A wall shelf with two game boxes and a die. Origin: the middle of the board. */
export const ROOM_SHELF = defineSprite({
  name: 'boardGames.room.shelf',
  origin: [16, 8],
  rows: [
    '...kkkkkkkkkk...........kkkkkk..', // 0
    '...kuuuuuuuuk...........kwwwwk..',
    '...kucccccuuk..kkkkkkk..kwkwwk..',
    '...kuuuuuuuuk..klllllk..kwwwwk..',
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
    'kNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNk', // 5
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
    '..kNk......................kNk..',
    '..kk........................kk..',
  ],
});

/** A rug under the pet. Origin: its middle. */
export const ROOM_RUG = defineSprite({
  name: 'boardGames.room.rug',
  origin: [22, 3],
  rows: [
    '......qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq......', // 0
    '...qqqmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmqqq...',
    '.qqmmmvvmmmvvmmmvvmmmvvmmmvvmmmvvmmmvvmmmqq.',
    'qmmmmvvvvmvvvvmvvvvmvvvvmvvvvmvvvvmvvvvmmmmq',
    '.qqmmmvvmmmvvmmmvvmmmvvmmmvvmmmvvmmmvvmmmqq.',
    '...qqqmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmqqq...', // 5
    '......qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq......',
  ],
});

/** The Back button (decision 9, a button since the review of 2026-12-23): a white key with a left arrow and BACK in bold 5×7 letters, a grey bottom edge. */
export const BACK_BUTTON = defineSprite({
  name: 'boardGames.button.back',
  origin: [0, 0],
  rows: [
    '.kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk.', // 0
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwkkkkkwwwkkkkwwwkkkkkwkkwwkkwwwk',
    'kwwwwwkkwwwwwwkkwwkkwkkwwkkwkkwwwwwkkwkkwwwwk',
    'kwwwwkkkwwwwwwkkwwkkwkkwwkkwkkwwwwwkkkkwwwwwk',
    'kwwwkkkkkkkwwwkkkkkwwkkkkkkwkkwwwwwkkkwwwwwwk', // 5
    'kwwwwkkkwwwwwwkkwwkkwkkwwkkwkkwwwwwkkkkwwwwwk',
    'kwwwwwkkwwwwwwkkwwkkwkkwwkkwkkwwwwwkkwkkwwwwk',
    'kwwwwwwwwwwwwwkkkkkwwkkwwkkwwkkkkkwkkwwkkwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    'kgggggggggggggggggggggggggggggggggggggggggggk', // 10
    'kgggggggggggggggggggggggggggggggggggggggggggk',
    '.kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk.',
  ],
});

/** The keyboard cursor, pointing down at the focused card. */
export const CURSOR = defineSprite({
  name: 'boardGames.cursor',
  origin: [0, 0],
  rows: [
    'kkkkkkkkkk',
    'kyyyyyyyyk',
    '.kyyyyyyk.',
    '..kyyyyk..',
    '...kyyk...',
    '....kk....',
  ],
});

/** A sparkle of the happy reaction. Origin: its middle. */
export const SPARKLE = defineSprite({
  name: 'prop.boardGames.sparkle',
  origin: [2, 2],
  rows: [
    '..y..',
    '..y..',
    'yywyy',
    '..y..',
    '..y..',
  ],
});

/** The same, small. */
export const SPARKLE_SMALL = defineSprite({
  name: 'prop.boardGames.sparkle.small',
  origin: [1, 1],
  rows: [
    '.y.',
    'ywy',
    '.y.',
  ],
});

/** The tear of the sad reaction, welling up under the eye... */
export const TEAR_1 = defineSprite({
  name: 'prop.boardGames.tear.1',
  origin: [1, 0],
  rows: [
    '.u.', // 0
    'ucu',
    '.u.',
    '...',
    '...',
    '...', // 5
    '...',
    '...',
    '...',
  ],
});

/** ...rolling down... */
export const TEAR_2 = defineSprite({
  name: 'prop.boardGames.tear.2',
  origin: [1, 0],
  rows: [
    '...', // 0
    '...',
    '.u.',
    'ucu',
    'ucu',
    '.u.', // 5
    '...',
    '...',
    '...',
  ],
});

/** ...and down the cheek. */
export const TEAR_3 = defineSprite({
  name: 'prop.boardGames.tear.3',
  origin: [1, 0],
  rows: [
    '...', // 0
    '...',
    '...',
    '...',
    '...',
    '.u.', // 5
    'ucu',
    'ucu',
    '.u.',
  ],
});
export const BOARD_GAMES_SPRITES: readonly Sprite[] = [
  CARD_ROCK,
  CARD_PAPER,
  CARD_SCISSORS,
  CARD_BACK,
  CARD_FLIP,
  PIP_PENDING,
  PIP_GOOD,
  PIP_BAD,
  WORD_LOSE,
  WORD_GUESS,
  WORD_SOLVE,
  WORD_YAY,
  WORD_AWW,
  ROOM_TILE,
  ROOM_FLOOR,
  ROOM_EDGE,
  ROOM_LAMP,
  ROOM_SHELF,
  ROOM_RUG,
  CURSOR,
  BACK_BUTTON,
  SPARKLE,
  SPARKLE_SMALL,
  TEAR_1,
  TEAR_2,
  TEAR_3,
];

// ---------- the poses ----------

/** Standing still, eyes open, no blink: the game faces are shown on it. */
const STAND: PoseFrame = IDLE.frames[0]!;

/** The two sparkles, one big and one small, at the upper left and the lower right: clear of the skull. */
const sparkles = (bigLeft: boolean): PropPart[] => {
  const at = (sprite: Sprite, offset: Point): PropPart => ({
    layer: 'propFront',
    id: sprite.name,
    anchor: 'headTop',
    offset,
  });
  return bigLeft
    ? [at(SPARKLE, [-15, -3]), at(SPARKLE_SMALL, [16, 7])]
    : [at(SPARKLE_SMALL, [-15, -3]), at(SPARKLE, [16, 7])];
};
const hop = (up: boolean): PoseFrame => ({
  ...STAND,
  eyes: 'squint',
  mouth: 'open',
  ...(up ? { offset: [0, -2] } : {}),
  props: sparkles(up),
});
const tear = (sprite: Sprite, sunk: boolean): PoseFrame => ({
  ...STAND,
  eyes: 'closed',
  brows: 'sad',
  ...(sunk ? { offset: [0, 1] } : {}),
  props: [{ layer: 'propFront', id: sprite.name, anchor: 'eyes', offset: [-5, 2] }],
});

/** The pet in a game, one frame: the faces are drawn on it (`gameFaceAppearance`). */
export const BOARD_GAMES_STAND: Animation = { name: 'pose.boardGames.stand', frames: [STAND] };

/** After a round it lost (a success) (decision 8): two 2-px hops, eyes screwed shut, mouth open, two sparkles. 2 s. */
export const BOARD_GAMES_HAPPY: Animation = {
  name: 'pose.boardGames.happy',
  frames: [hop(true), hop(false), hop(true), hop(false)],
};

/** After a round it won or tied: it sinks 1 px, eyes closed, sad eyebrows, and a tear rolls down. 2 s. */
export const BOARD_GAMES_SAD: Animation = {
  name: 'pose.boardGames.sad',
  frames: [tear(TEAR_1, false), tear(TEAR_2, true), tear(TEAR_3, true), tear(TEAR_3, true)],
};

export const BOARD_GAMES_ANIMATIONS: readonly Animation[] = [BOARD_GAMES_STAND, BOARD_GAMES_HAPPY, BOARD_GAMES_SAD];
