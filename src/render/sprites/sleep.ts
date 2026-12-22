import type { Animation, PoseFrame, PropPart } from '../animation';
import { SKULL_ON_THE_LEFT } from '../constants';
import { defineSprite } from '../sprite';
import { ARMS, LEGS, TRUNK } from './gnocchi';

// Sleeping (spec 5.4, agreed with the user for 5c).
// - In bed: the pet lies on its side, head on the pillow (right), turned a quarter clockwise (7.1),
//   under a blue blanket up to the cheeks. The arms and legs are under the blanket, so only the
//   trunk is drawn. It breathes (the blanket rises) every 2 s, and three z's appear one by one.
// - Power nap: seated in a red armchair, front view, hands on the armrests, feet dangling. The head
//   nods (sinks 1 px, then 2 px, then snaps back), with two small z's.
// The cane is put aside in both (7.3). Props are never palette-swapped and never use the body keys.
//
// Keys: k outline, w white, g grey, n/N/e wood (brown, dark brown, beige), u/c/m blanket (blue,
// light blue, purple shade), r/R/o armchair (red, dark red, orange highlight).

/**
 * The bed, side view: wooden footboard and headboard, mattress, side rail, and a plump white
 * pillow under the head (rows 12-21, rounded on top, grey shading along the bottom, sunk 1 px
 * into the mattress). It stands behind the pet: only its end by the headboard and its bottom
 * edge show. Origin: the ground point under the standing pet (the bottom row is the ground).
 */
export const BED = defineSprite({
  name: 'prop.sleep.bed',
  origin: [30, 36],
  rows: [
    '......................................................kkkkk.', // 0
    '.....................................................kknnnkk',
    '.....................................................kennnNk',
    '.....................................................kennnNk',
    '.....................................................kennnNk',
    '.....................................................kennnNk', // 5
    '.....................................................kennnNk',
    '.....................................................kennnNk',
    '.....................................................kennnNk',
    '.....................................................kennnNk',
    '.....................................................kennnNk', // 10
    '.....................................................kennnNk',
    '...................................kkkkkkkkkkkkkkk...kennnNk',
    '.kkkkk...........................kkwwwwwwwwwwwwwwwkk.kennnNk',
    'kknnnkk.........................kwwwwwwwwwwwwwwwwwwwkkennnNk',
    'kennnNk.........................kwwwwwwwwwwwwwwwwwwwkkennnNk', // 15
    'kennnNk.........................kwwwwwwwwwwwwwwwwwwwkkennnNk',
    'kennnNk.........................kwwwwwwwwwwwwwwwwwwgkkennnNk',
    'kennnNk.........................kgwwwwwwwwwwwwwwwwwgkkennnNk',
    'kennnNk.........................kggwwwwwwwwwwwwwwwggkkennnNk',
    'kennnNkkkkkkkkkkkkkkkkkkkkkkkkkkkkgggggggggggggggggkkkennnNk', // 20
    'kennnNkwwwwwwwwwwwwwwwwwwwwwwwwwwwkkkkkkkkkkkkkkkkkwwkennnNk',
    'kennnNkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkennnNk',
    'kennnNkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkennnNk',
    'kennnNkggggggggggggggggggggggggggggggggggggggggggggggkennnNk',
    'kenkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkknNk', // 25
    'kenkeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeknNk',
    'kenknnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnknNk',
    'kenknnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnknNk',
    'kenkNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNknNk',
    'kenkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkknNk', // 30
    'kennnNk..............................................kennnNk',
    'kennnNk..............................................kennnNk',
    'kennnNk..............................................kennnNk',
    'kennnNk..............................................kennnNk',
    'kkkkkkk..............................................kkkkkkk', // 35
    '............................................................',
  ],
});

/**
 * The blanket over the lying pet: low at the foot of the bed, rounding up over the body to a
 * folded white sheet under the cheeks. Origin: its bottom row, above the ground point.
 */
export const BLANKET = defineSprite({
  name: 'prop.sleep.blanket',
  origin: [23, 26],
  rows: [
    '.......................k.', // 0
    '......................kkk',
    '.....................kkwk',
    '.....................kkwk',
    '................kkkkkukwk',
    '.............kkkcccccukwk', // 5
    '...........kkcccuuuuuukwk',
    '.........kkccuuuuuuuuukwk',
    '........kccuuuuuuuuuuukwk',
    '.......kcuuuuuuuuuuuuukwk',
    '......kcuuuuuuuuuuuuuukwk', // 10
    '.....kcuuuuuuuuuuuuuuukwk',
    '.....kuuuuuuuuuuuuuuuukwk',
    '....kuuuuuuuuuuuuuuuuukwk',
    '....kuuuuuuuuuuuuuuuuukwk',
    '...kuuuuuuuuuuuuuuuuuukwk', // 15
    '...kuuuuuuuuuuuuuuuuuukwk',
    '...kuuuuuuuuuuuuuuuuuukwk',
    '...kuuuuuuuuuuuuuuuuuukwk',
    '...kuuuuuuuuuuuuuuuuuukwk',
    'kkkuuuuuuuuuuuuuuuuuuukwk', // 20
    'kccuuuuuuuuuuuuuuuuuuukwk',
    'kuuuuuuuuuuuuuuuuuuuuukwk',
    'kuuuuuuuuuuuuuuuuuuuuukwk',
    'kuuuuuuuuuuuuuuuuuuuuukwk',
    'kmmmmmmmmmmmmmmmmmmmmmkwk', // 25
    'kkkkkkkkkkkkkkkkkkkkkkkkk',
  ],
});

/**
 * The blanket breathing in: 1 px higher over the body.
 */
export const BLANKET_UP = defineSprite({
  name: 'prop.sleep.blanket.up',
  origin: [23, 27],
  rows: [
    '.......................k.', // 0
    '......................kkk',
    '.....................kkwk',
    '.....................kkwk',
    '................kkkkkukwk',
    '.............kkkcccccukwk', // 5
    '...........kkcccuuuuuukwk',
    '..........kccuuuuuuuuukwk',
    '........kkcuuuuuuuuuuukwk',
    '.......kccuuuuuuuuuuuukwk',
    '......kcuuuuuuuuuuuuuukwk', // 10
    '......kuuuuuuuuuuuuuuukwk',
    '.....kuuuuuuuuuuuuuuuukwk',
    '....kcuuuuuuuuuuuuuuuukwk',
    '....kuuuuuuuuuuuuuuuuukwk',
    '...kuuuuuuuuuuuuuuuuuukwk', // 15
    '...kuuuuuuuuuuuuuuuuuukwk',
    '...kuuuuuuuuuuuuuuuuuukwk',
    '...kuuuuuuuuuuuuuuuuuukwk',
    '...kuuuuuuuuuuuuuuuuuukwk',
    '...kuuuuuuuuuuuuuuuuuukwk', // 20
    'kkkuuuuuuuuuuuuuuuuuuukwk',
    'kccuuuuuuuuuuuuuuuuuuukwk',
    'kuuuuuuuuuuuuuuuuuuuuukwk',
    'kuuuuuuuuuuuuuuuuuuuuukwk',
    'kuuuuuuuuuuuuuuuuuuuuukwk', // 25
    'kmmmmmmmmmmmmmmmmmmmmmkwk',
    'kkkkkkkkkkkkkkkkkkkkkkkkk',
  ],
});

/**
 * One small z. Origin: the bottom left of the small z (the same point in all three).
 */
export const ZZZ_1 = defineSprite({
  name: 'prop.zzz.1',
  origin: [0, 2],
  rows: [
    'kkk', // 0
    '.k.',
    'kkk',
  ],
});

/**
 * Then a bigger one, up and to the right.
 */
export const ZZZ_2 = defineSprite({
  name: 'prop.zzz.2',
  origin: [0, 7],
  rows: [
    '....kkkk', // 0
    '......k.',
    '.....k..',
    '....kkkk',
    '........',
    'kkk.....', // 5
    '.k......',
    'kkk.....',
  ],
});

/**
 * Then the biggest.
 */
export const ZZZ_3 = defineSprite({
  name: 'prop.zzz.3',
  origin: [0, 13],
  rows: [
    '.........kkkkk', // 0
    '............k.',
    '...........k..',
    '..........k...',
    '.........kkkkk',
    '..............', // 5
    '....kkkk......',
    '......k.......',
    '.....k........',
    '....kkkk......',
    '..............', // 10
    'kkk...........',
    '.k............',
    'kkk...........',
  ],
});

/**
 * The red armchair, front view: back, seat cushion, armrests and wooden feet. Origin: the
 * ground point under the pet (the bottom row is the ground).
 */
export const ARMCHAIR = defineSprite({
  name: 'prop.powerNap.armchair',
  origin: [23, 38],
  rows: [
    '.......kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk.......', // 0
    '......kooooooooooooooooooooooooooooooook......',
    '.....krrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrk.....',
    '.....krrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrk.....',
    '.....krrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrk.....',
    '.....krrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrk.....', // 5
    '.....krrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrk.....',
    '.....krrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrk.....',
    '.....krrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrk.....',
    '.....krrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrk.....',
    '.....krrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrk.....', // 10
    '.....krrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrk.....',
    '.....krrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrk.....',
    '.....krrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrk.....',
    '.....krrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrk.....',
    '.....krrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrk.....', // 15
    '..kkkkkrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrkkkkk..',
    '.koooook.rrrrrrrrrrrrrrrrrrrrrrrrrrrr.koooook.',
    'korrrrrrkrrrrrrrrrrrrrrrrrrrrrrrrrrrrkorrrrrrk',
    'krrrrrrrkrrrrrrrrrrrrrrrrrrrrrrrrrrrrkrrrrrrrk',
    'krrrrrrrkrrrrrrrrrrrrrrrrrrrrrrrrrrrrkrrrrrrrk', // 20
    'krrrrrrrkrrrrrrrrrrrrrrrrrrrrrrrrrrrrkrrrrrrrk',
    'krrrrrrrkrrrrrrrrrrrrrrrrrrrrrrrrrrrrkrrrrrrrk',
    'krrrrrrrkrrrrrrrrrrrrrrrrrrrrrrrrrrrrkrrrrrrrk',
    'krrrrrrrkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkrrrrrrrk',
    'krrrrrrrkooooooooooooooooooooooooooookrrrrrrrk', // 25
    'krrrrrrrkrrrrrrrrrrrrrrrrrrrrrrrrrrrrkrrrrrrrk',
    'krrrrrrrkrrrrrrrrrrrrrrrrrrrrrrrrrrrrkrrrrrrrk',
    'krrrrrrrkrrrrrrrrrrrrrrrrrrrrrrrrrrrrkrrrrrrrk',
    'krrrrrrrkrrrrrrrrrrrrrrrrrrrrrrrrrrrrkrrrrrrrk',
    'kRRRRRRRkRRRRRRRRRRRRRRRRRRRRRRRRRRRRkRRRRRRRk', // 30
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
    '...kkkk................................kkkk...',
    '...knnk................................knnk...',
    '...knnk................................knnk...',
    '...knnk................................knnk...', // 35
    '...knnk................................knnk...',
    '...kkkk................................kkkk...',
    '..............................................',
  ],
});

export const SLEEP_SPRITES = [BED, BLANKET, BLANKET_UP, ZZZ_1, ZZZ_2, ZZZ_3, ARMCHAIR];

// ---------- In bed: lying, breathing, Zzz ----------

/** z's shown on each frame of a loop (0: none): one by one, then a short pause. */
const ZZZ = [ZZZ_1, ZZZ_2, ZZZ_3] as const;
const zzzProp = (count: number, offset: readonly [number, number]): PropPart[] =>
  count === 0 ? [] : [{ layer: 'propFront', id: ZZZ[count - 1]!.name, anchor: 'headTop', offset }];

/**
 * Turned clockwise, the pet lies along the bed: the frame offset puts its origin 9 px left of and
 * 27 px above the ground point, so the trunk rests on the pillow, left of the headboard.
 */
const LYING_OFFSET = [-9, -27] as const;
/** The Zzz starts just above the head and rises up and to the right, clear of the headboard. */
const BED_ZZZ_OFFSET = [-6, -16] as const;
/** The blanket's bottom row is the mattress's, 12 px above the ground. */
const BLANKET_OFFSET = [0, -12] as const;
/**
 * The sulk lines stand upright, centered over the top of the head (the hair end, on the right),
 * just touching it, under the Zzz. From the turned head top.
 */
const BED_SULK_LINES = [10, -11] as const;

const lying = (breathIn: boolean, zzz: number): PoseFrame => ({
  body: [{ id: TRUNK.name }],
  eyes: 'closed',
  turn: 'cw',
  offset: LYING_OFFSET,
  sulkLines: BED_SULK_LINES,
  hides: ['cane'],
  props: [
    { layer: 'propBack', id: BED.name, anchor: 'ground' },
    { layer: 'propFront', id: (breathIn ? BLANKET_UP : BLANKET).name, anchor: 'ground', offset: BLANKET_OFFSET },
    ...zzzProp(zzz, BED_ZZZ_OFFSET),
  ],
});

/** 8 frames (4 s): a breath every 2 s, the z's appearing one by one, then 1 s without. */
export const SLEEP: Animation = {
  name: 'pose.sleep',
  frames: [
    lying(false, 1),
    lying(false, 1),
    lying(true, 2),
    lying(true, 2),
    lying(false, 3),
    lying(false, 3),
    lying(true, 0),
    lying(true, 0),
  ],
};

// ---------- Power nap: nodding off in the armchair ----------

/** Seated: the pet sits 9 px above the ground, its feet dangling in front of the seat cushion. */
export const SEATED_OFFSET = [0, -9] as const;
/** The Zzz floats right of the armchair's back. */
const NAP_ZZZ_OFFSET = [18, -2] as const;

const napping = (nod: number, zzz: number): PoseFrame => ({
  body: [{ id: LEGS.name }, { id: TRUNK.name, offset: [0, nod] }, { id: ARMS.name, offset: [0, nod] }],
  eyes: 'closed',
  offset: SEATED_OFFSET,
  hides: ['cane'],
  skull: SKULL_ON_THE_LEFT, // the Zzz is on the right
  props: [{ layer: 'propBack', id: ARMCHAIR.name, anchor: 'ground' }, ...zzzProp(zzz, NAP_ZZZ_OFFSET)],
});

/** 8 frames (4 s): the head sinks 1 px, then 2 px, then snaps back up; two small z's. */
export const POWER_NAP: Animation = {
  name: 'pose.powerNap',
  frames: [
    napping(0, 1),
    napping(0, 1),
    napping(1, 2),
    napping(1, 2),
    napping(2, 2),
    napping(2, 2),
    napping(2, 0),
    napping(0, 0),
  ],
};

export const SLEEP_ANIMATIONS: Animation[] = [SLEEP, POWER_NAP];
