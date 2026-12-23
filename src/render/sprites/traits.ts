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
// The haircuts (age trait) are drawn under the type traits, so the béret and the headband sit on the hair.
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
 * the air and some run into the head), blue fading to light blue (columns 5-11, rows 4-10). The
 * lines stay left of the béret. They float over the pet and everything on it (the last of the
 * statuses), a prop in front covers them, and they stay upright when the pet lies down. Padded on the right so the origin is the head top.
 */
export const STATUS_SULK_LINES = defineSprite({
  name: 'status.sulk.lines',
  origin: [11, 4],
  rows: [
    '....u.......', // 4
    '..u.u.......',
    '..u.u.u.....',
    'u.u.u.u.....',
    'u.c.u.u.....', // 8: head top
    'c...c.u.....',
    '......c.....', // 10
  ],
});

/**
 * The head shake (5.2): a red cross floating at the upper right of the head, opposite the sulk
 * lines and clear of every haircut and type trait, front or side (columns 26-34, rows 1-9). Two
 * crossing bars 2 px wide, the '/' bar on top, lit from above: each bar's upper edge pink, its
 * lower edge dark red, all outlined in black. Like the sulk lines: one sprite for every view, the
 * last of the statuses, upright when the pet lies down, covered by a prop in front. Padded on the
 * left so the origin is the head top.
 */
export const STATUS_SHAKE_CROSS = defineSprite({
  name: 'status.shake.cross',
  origin: [0, 7],
  rows: [
    '...........kk...kk.', // 1
    '..........krpk.kprk',
    '..........kRrpkprRk',
    '...........kRrprRk.',
    '............kprRk..', // 5
    '...........kprRrpk.',
    '..........kprRkRrpk',
    '..........krRk.kRrk', // 8: head top
    '...........kk...kk.',
  ],
});

/**
 * Ill (7.2): a small skull in the head shake's cross's place (columns 26-34, rows 1-9), drawn like it:
 * one sprite for every view, upright when the pet lies down, padded on the left so the origin is the head top.
 */
export const STATUS_ILLNESS_SKULL = defineSprite({
  name: 'status.illness.skull',
  origin: [0, 7],
  rows: [
    '............kkkkk..', // 1
    '...........kwwwwwk.',
    '..........kwwwwwwwk',
    '..........kwkkwkkwk',
    '..........kwkkwkkwk', // 5
    '..........kwwwkwwwk',
    '...........kwwwwwk.',
    '............kwkwk..', // 8: head top
    '............kkkkk..',
  ],
});

/**
 * Depressed: small sad eyebrows tilted down on the outside, inner ends up (columns 11-20, rows
 * 12-13). On the skin, with the other statuses: a prop in front (the pull-up bar) covers them.
 */
export const STATUS_SULK_BROWS = defineSprite({
  name: 'status.sulk.brows',
  origin: [5, 0],
  rows: [
    '..........', // 8: head top
    '..........',
    '..........', // 10
    '..........',
    '.k......k.', // 12
    'k........k',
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

/** Hyperphagic, not blushing (Happiness < 3): the same puffed cheek, without the pink. */
export const CHEEKS_ROUND_PLAIN = defineSprite({
  name: 'cheeks.round.plain',
  origin: [7, 1],
  rows: [
    '.........k....', // 17
    '........kk....', // 18: mouth
    '.........k....',
    '..........k...', // 20
  ],
});

/** Anorexic: a shaded hollow under each cheekbone (rows 18-20), without the blush. */
export const CHEEKS_HOLLOW = defineSprite({
  name: 'cheeks.hollow',
  origin: [6, 0],
  rows: [
    's..........s',
    's..........s',
    '.s........s.',
  ],
});

/** Anorexic, blushing (Happiness ≥ 3): the pink on rows 18-19, just outside each hollow, at the blush's outer columns. */
export const CHEEKS_HOLLOW_BLUSH = defineSprite({
  name: 'cheeks.hollow.blush',
  origin: [7, 0],
  rows: [
    'ps..........sp',
    'ps..........sp',
    '..s........s..',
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
 * Nerd, wired (the coffee rush): the lenses one row taller at the top (rows 13-18), so the taller
 * eyes (rows 14-16) and the dark circles (row 17) still fit inside; bridge and temples on row 15.
 */
export const TRAIT_GLASSES_WIDE = defineSprite({
  name: 'trait.glasses.wide',
  origin: [8, 2],
  rows: [
    '..kkk......kkk..', // 13
    '.k...k....k...k.',
    'kk...kkkkkk...kk', // 15: eyes
    '.k...k....k...k.',
    '.k...k....k...k.',
    '..kkk......kkk..', // 18
  ],
});

/**
 * A famous pet's sunglasses (fame 5, milestone 10; only at the restaurant and the drinks,
 * `FAME_LOOKS`): a flat black bar across the brow (row 14), dark night-blue lenses with a glint
 * over the eyes, closing on row 17 over the dark circles, which aren't drawn behind them. The one
 * thing allowed over the eyes. Temples on row 15, like the glasses.
 */
export const TRAIT_SUNGLASSES = defineSprite({
  name: 'trait.sunglasses',
  origin: [8, 1],
  rows: [
    '.kkkkkkkkkkkkkk.', // 14
    'kkCzzk....kCzzkk', // 15: eyes
    '.kzzzk....kzzzk.',
    '..kkk......kkk..', // 17
  ],
});

/** The nerd's sunglasses: its own round glasses with dark lenses, wired or not (rows 14-18). */
export const TRAIT_SUNGLASSES_NERD = defineSprite({
  name: 'trait.sunglasses.nerd',
  origin: [8, 1],
  rows: [
    '..kkk......kkk..', // 14
    'kkCzzkkkkkkCzzkk', // 15: eyes
    '.kzzzk....kzzzk.',
    '.kzzzk....kzzzk.',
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

/**
 * Artistic, with the béret: a small silver ring through the pet's left eyebrow (screen right),
 * above the eye (columns 20-22, rows 12-14). The sulk eyebrow runs through it.
 */
export const TRAIT_EYEBROW_RING = defineSprite({
  name: 'trait.eyebrowRing',
  origin: [0, 3],
  rows: [
    '.....g.', // 12
    '....g.g',
    '.....G.',
    '.......', // 15: eyes
  ],
});

// ---------- age traits (7.3) ----------

// Haircuts: from 20 on, each pet has one of these, rolled when its egg appears. Dark brown hair
// with a brown sheen (never palette-swapped colors, so the depressive pet keeps its hair color),
// a black outline where the hair stands out from the head. Clear of the eyes, mouth and blush.

/** Crew cut: very short, a dark cap that follows the head, a stippled edge for the fade. Columns 7-23, rows 8-11. */
export const HAIR_CREW = defineSprite({
  name: 'trait.hair.crew',
  origin: [9, 0],
  rows: [
    '.................', // 8: head top
    '...NNNNNNNNNNNN..',
    '.NNNnnNNNNNNNNNNN', // 10
    'N.N.N.N.N.N.N.N.N',
  ],
});

/** Side part: parted on the left, the fringe swept down to the right. Columns 5-26, rows 7-12. */
export const HAIR_SIDE_PART = defineSprite({
  name: 'trait.hair.sidePart',
  origin: [11, 1],
  rows: [
    '.....kkkk.kkkkkkkk....', // 7
    '....kNNNNkNNNnnNNNkk..', // 8: head top
    '...kNNNN.NNNNNNNNNNNk.',
    '..kNN....NNNNNNNNNNNk.', // 10
    '.kN..........NNNNNNNk.',
    'kN................NNNk',
  ],
});

/** Short spikes: gelled-up little spikes. Columns 7-24, rows 5-10. */
export const HAIR_SPIKES = defineSprite({
  name: 'trait.hair.spikes',
  origin: [9, 3],
  rows: [
    '....k..k..k..k....', // 5
    '...kNkkNkkNkkNk...',
    '..kNNNNNNNNNNNNk..',
    '..kNNNnnNNNNNNNNk.', // 8: head top
    '.kNNNNNNNNNNNNNNk.',
    'kN.N.N.N.N.N.N.N.k', // 10
  ],
});

/** Short curls: round bumps on top, brown with darker curl marks. Columns 7-24, rows 6-10. */
export const HAIR_CURLS = defineSprite({
  name: 'trait.hair.curls',
  origin: [9, 2],
  rows: [
    '....kkk.kkk.kkk...', // 6
    '...knnnknnnknnnk..',
    '..knNnnnNnnnNnnnk.', // 8: head top
    '.knnnNnnnNnnnNnnk.',
    'kNnnnnNnnnnNnnnnNk', // 10
  ],
});

/** Spring curl: one thin hair springing up from the top of the head and rolling into a spiral. Columns 14-18, rows 3-8. */
export const HAIR_SPRING_CURL = defineSprite({
  name: 'trait.hair.springCurl',
  origin: [2, 5],
  rows: [
    '.NNN.', // 3
    'N...N',
    'N.N.N', // 5
    '.NN.N',
    '...N.',
    '.....', // 8: head top
  ],
});

/** Kiss curl: one thin hair falling over the outline and curling on the forehead. Columns 14-17, rows 7-11. */
export const HAIR_KISS_CURL = defineSprite({
  name: 'trait.hair.kissCurl',
  origin: [2, 1],
  rows: [
    '..NN', // 7
    '.N..', // 8: head top
    'N.N.',
    'N..N', // 10
    '.NN.',
  ],
});

/** Flame tuft: a single thick lock standing up in the middle, leaning a little, outlined like the body. Columns 13-18, rows 3-8. */
export const HAIR_TUFT = defineSprite({
  name: 'trait.hair.tuft',
  origin: [3, 5],
  rows: [
    '....kk', // 3
    '...kNk',
    '..kNNk', // 5
    '.kNnk.',
    'kNNNNk',
    '.NNNN.', // 8: head top
  ],
});

/** Bob with bangs: straight bangs, the sides falling just past the head down to the first ridge. Columns 4-27, rows 6-15. */
export const HAIR_BOB = defineSprite({
  name: 'trait.hair.bob',
  origin: [12, 2],
  rows: [
    '.......kkkkkkkkkk.......', // 6
    '.....kkNNNNNNNNNNkk.....',
    '....kNNNnnNNNNNNNNNk....', // 8: head top
    '...kNNNNNNNNNNNNNNNNk...',
    '..kNNNNNNNNNNNNNNNNNNk..', // 10
    '.kNNNNNNNNNNNNNNNNNNNNk.',
    'kNNNN.N.N.N.N.N.N.N.NNNk',
    'kNNNk..............kNNNk',
    'kNNNk..............kNNNk',
    '.kkk................kkk.', // 15: eyes
  ],
});

/** Top bun: a middle part pulled up into one small bun, with a red tie. Columns 6-25, rows 3-11. */
export const HAIR_TOP_BUN = defineSprite({
  name: 'trait.hair.topBun',
  origin: [10, 5],
  rows: [
    '........kkkk........', // 3
    '.......kNNnNk.......',
    '.......kNNNNk.......', // 5
    '........krrk........',
    '.....kkkNNNNkkk.....',
    '...kkNNNNNNNNNNkk...', // 8: head top
    '..kNNNNNNNNNNNNNNk..',
    '.kNNNNN......NNNNNk.', // 10
    'kNN..............NNk',
  ],
});

/** Two buns: the same middle part, with two little buns on the sides of the top, tied in red. Columns 6-25, rows 4-11. */
export const HAIR_BUNS = defineSprite({
  name: 'trait.hair.buns',
  origin: [10, 4],
  rows: [
    '.kkk............kkk.', // 4
    'kNNNk..........kNNNk', // 5
    'kNnNk..........kNnNk',
    '.krrkkkkkkkkkkkkrrk.',
    '..kNNNNNNNNNNNNNNk..', // 8: head top
    '..kNNNNNNNNNNNNNNk..',
    '.kNNNNN......NNNNNk.', // 10
    'kNN..............NNk',
  ],
});

/** Side part and flower: the side part, with a small pink flower clipped on the left. Columns 5-26, rows 7-12. */
export const HAIR_SIDE_PART_FLOWER = defineSprite({
  name: 'trait.hair.sidePartFlower',
  origin: [11, 1],
  rows: [
    '.....kkkk.kkkkkkkk....', // 7
    '....kpNNNkNNNnnNNNkk..', // 8: head top
    '...pppNN.NNNNNNNNNNNk.',
    '..ppypp..NNNNNNNNNNNk.', // 10
    '.kNppp.......NNNNNNNk.',
    'kN..p.............NNNk',
  ],
});

/** Long side sweep: parted on the right, swept across the forehead and down the left side to the shoulder, flipping out at the end (clear of the eyes, the blush and the glasses). Columns 2-24, rows 6-20. */
export const HAIR_SIDE_SWEEP = defineSprite({
  name: 'trait.hair.sideSweep',
  origin: [14, 2],
  rows: [
    '........kkkkkkkkkk.k...', // 6
    '......kkNNNNNNnnNNkNk..',
    '.....kNNNNNNNNNNNNNkNk.', // 8: head top
    '....kNNNNNnnNNNNNNN..Nk',
    '...kNNNNNNNNNNNN.......', // 10
    '..kNNnnNNNNNN..........',
    '..kNNNNNNNN............',
    '.kNNNNNN...............',
    '.kNnNNN................',
    '.kNNNN.................', // 15: eyes
    '.kNNNN.................',
    '.kNnNN.................',
    '.kNNNN.................',
    'kNNNNk.................',
    '.kkkk..................', // 20
  ],
});

/** Side ponytail: a middle part, and a ponytail tied in red on the right that hangs beside the head, above the arm. Columns 6-29, rows 7-17. */
export const HAIR_SIDE_PONYTAIL = defineSprite({
  name: 'trait.hair.sidePonytail',
  origin: [10, 1],
  rows: [
    '.....kkkkkkkkkk.........', // 7
    '...kkNNNNNNNNNNkk.kk....', // 8: head top
    '..kNNNNNNNNNNNNNNkrrk...',
    '.kNNNNN......NNNNNkNNk..', // 10
    'kNN..............NNkNNk.',
    '....................kNNk',
    '....................kNnk',
    '....................kNNk',
    '....................kNNk', // 15: eyes
    '.....................kNk',
    '.....................kk.',
  ],
});

export const HAIR_SPRITES: readonly Sprite[] = [
  HAIR_CREW,
  HAIR_SIDE_PART,
  HAIR_SPIKES,
  HAIR_CURLS,
  HAIR_SPRING_CURL,
  HAIR_KISS_CURL,
  HAIR_TUFT,
  HAIR_BOB,
  HAIR_TOP_BUN,
  HAIR_BUNS,
  HAIR_SIDE_PART_FLOWER,
  HAIR_SIDE_SWEEP,
  HAIR_SIDE_PONYTAIL,
];


/**
 * From 30 on, for one pet in ten: a cartoon fake mustache with curled-up tips and two lobes,
 * covering the mouth (columns 11-20, rows 18-20). Worn with any haircut.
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
  STATUS_SULK_LINES,
  STATUS_SULK_BROWS,
  STATUS_SHAKE_CROSS,
  STATUS_ILLNESS_SKULL,
  STATUS_DUST,
  STATUS_DARK_CIRCLES,
  CHEEKS_ROUND,
  CHEEKS_ROUND_PLAIN,
  CHEEKS_HOLLOW,
  CHEEKS_HOLLOW_BLUSH,
  TRAIT_GLASSES,
  TRAIT_GLASSES_WIDE,
  TRAIT_SUNGLASSES,
  TRAIT_SUNGLASSES_NERD,
  TRAIT_HEADBAND,
  TRAIT_BERET,
  TRAIT_EYEBROW_RING,
  ...HAIR_SPRITES,
  TRAIT_MUSTACHE,
  TRAIT_CANE,
];
