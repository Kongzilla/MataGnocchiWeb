import type { PaletteKey } from '../palette';
import { defineSprite } from '../sprite';
import type { Sprite } from '../sprite';

// Visual statuses (7.2), type traits (6) and age traits (7.3), front view. Each sprite attaches
// its origin to a trunk anchor: headTop [16, 8], eyes [16, 15], mouth [16, 18], cheeks [16, 18],
// or handR [30, 21] on the arms. In the trunk's cell the eyes are columns 11 and 20 (rows 15-16),
// the mouth columns 15-16 (row 18) and the blush columns 9-10 and 21-22 (row 18).
//
// They are planned to combine: the glasses' lenses are tall enough to hold the dark circles
// (row 17), the sulk lines float on the left while the béret leans right, the status overlays
// are drawn over every accessory, and nothing covers the eyes (only the mustache covers the mouth).
// Pet layers: the pale swap applies, so shade pixels ('s') turn pale on a depressive pet.

// ---------- visual statuses (7.2) ----------

/** Happy: a U-shaped smile (columns 14-17, rows 18-19). */
export const MOUTH_SMILE = defineSprite({
  name: 'mouth.smile',
  origin: [2, 0],
  rows: [
    'k..k',
    '.kk.',
  ],
});

/**
 * Depressed: Japanese-style sulking lines floating at the upper left of the head (they start in
 * the air and some run into the head), blue fading to light blue, and small sad eyebrows tilted
 * down on the outside (columns 5-21, rows 4-13). The lines stay left of the béret.
 */
export const STATUS_SULK = defineSprite({
  name: 'status.sulk',
  origin: [11, 4],
  rows: [
    '....u............', // 4
    '..u.u............',
    '..u.u.u..........',
    'u.u.u.u..........',
    'u.c.u.u..........', // 8: head top
    'c...c.u..........',
    '......c..........', // 10
    '.................',
    '.......k......k..', // 12: eyebrows, inner ends up
    '......k........k.',
  ],
});

/** Dirty: a few discreet grey dust spots on the face (columns 12-22, rows 13-22). */
export const STATUS_DUST = defineSprite({
  name: 'status.dust',
  origin: [4, 5],
  rows: [
    '..g.......g', // 13
    '...........',
    '...........', // 15
    '...........',
    '...........',
    '...........', // 18: cheeks
    '...........',
    '...........', // 20
    'g..........',
    '....gg...g.',
  ],
});

/** Tired: discreet dark circles right under the eyes, open or closed (row 17). */
export const STATUS_DARK_CIRCLES = defineSprite({
  name: 'status.darkCircles',
  origin: [6, 0],
  rows: [
    '............', // 15: eyes
    '............',
    'sss......sss',
  ],
});

// ---------- type traits (6) ----------

/**
 * Hyperphagic: the pet's left cheek is puffed, as if the mouth were full. The mouth line runs one
 * pixel longer, into a slight black arc, the edge of the cheek bulging over it (columns 17-19,
 * rows 17-20, clear of the closed eyes on row 16). Plus the usual blush.
 */
export const CHEEKS_ROUND = defineSprite({
  name: 'cheeks.round',
  origin: [7, 1],
  rows: [
    '.........k....', // 17
    'pp......kk..pp', // 18: mouth, blush
    '.........k....',
    '..........k...', // 20
  ],
});

/** Anorexic: no blush, a shaded hollow under each cheekbone (rows 18-20). */
export const CHEEKS_HOLLOW = defineSprite({
  name: 'cheeks.hollow',
  origin: [6, 0],
  rows: [
    's..........s',
    's..........s',
    '.s........s.',
  ],
});

/**
 * Nerd: round glasses. Each lens is 5×5 around an eye (columns 9-13 and 18-22, rows 14-18), so
 * the dark circles fit inside; bridge and temples on row 15.
 */
export const TRAIT_GLASSES = defineSprite({
  name: 'trait.glasses',
  origin: [8, 1],
  rows: [
    '..kkk......kkk..', // 14
    'kk...kkkkkk...kk', // 15: eyes
    '.k...k....k...k.',
    '.k...k....k...k.',
    '..kkk......kkk..', // 18
  ],
});

/**
 * A striped sweatband across the forehead (rows 10-12, from outline to outline), low enough that
 * the top of the head shows above it. The eyebrows of the sulk status are drawn over it.
 */
export function headbandSprite(name: string, [a, b, c]: readonly [PaletteKey, PaletteKey, PaletteKey]): Sprite {
  return defineSprite({
    name,
    origin: [11, 0],
    rows: [
      '......................', // 8: head top
      '......................',
      `..k${a.repeat(16)}k..`, // 10
      `.k${b.repeat(18)}k.`,
      `k${c.repeat(20)}k`,
    ],
  });
}

/** Active: a white sweatband with a blue stripe. */
export const TRAIT_HEADBAND = headbandSprite('trait.headband', ['w', 'u', 'w']);

/**
 * Artistic: a mini French artist's béret, a flat pancake with a little stem in the middle,
 * tilted down to the right and slightly to the front (its front edge dips onto the forehead).
 * Black outline, dark grey fill and a light grey sheen, so the shape reads (columns 14-24,
 * rows 4-10).
 */
export const TRAIT_BERET = defineSprite({
  name: 'trait.beret',
  origin: [2, 4],
  rows: [
    '....k......', // 4: stem
    '..kkkk.....',
    'kkGggGkk...',
    'kGGGGGGGkk.',
    '.kkGGGGGGGk', // 8: head top
    '...kkGGGGGk',
    '.....kkkkk.', // 10
  ],
});

// ---------- age traits (7.3) ----------

/**
 * 30 and over: a cartoon fake mustache with curled-up tips and two lobes, covering the mouth
 * (columns 11-20, rows 18-20).
 */
export const TRAIT_MUSTACHE = defineSprite({
  name: 'trait.mustache',
  origin: [5, 0],
  rows: [
    'N.NNNNNN.N', // 18: mouth
    'NNNNNNNNNN',
    '.NNN..NNN.', // 20
  ],
});

/**
 * Over 50 (unless fit): a wooden cane held in the right hand. The handle comes out from behind
 * the hand and hooks down; the shaft goes down to the feet (its tip touches the ground row of
 * the feet when the body sinks on the idle bob).
 */
export const TRAIT_CANE = defineSprite({
  name: 'trait.cane',
  origin: [0, 0],
  rows: [
    '..NN', // 21: hand
    '...N',
    '....',
    'N...',
    'N...', // 25
    'N...',
    'N...',
    'N...',
    'k...', // 29
  ],
});

export const TRAIT_SPRITES: readonly Sprite[] = [
  MOUTH_SMILE,
  STATUS_SULK,
  STATUS_DUST,
  STATUS_DARK_CIRCLES,
  CHEEKS_ROUND,
  CHEEKS_HOLLOW,
  TRAIT_GLASSES,
  TRAIT_HEADBAND,
  TRAIT_BERET,
  TRAIT_MUSTACHE,
  TRAIT_CANE,
];
