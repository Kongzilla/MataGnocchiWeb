import type { Animation, PoseFrame } from '../animation';
import { defineSprite } from '../sprite';

// The base MataGnocchi (spec intro and 7.1). The body parts are 32×32 cells sharing the origin
// [16, 31], the ground point under the feet. Draw order inside the body layer: legs, trunk, arms
// (the top of the legs hides under the trunk's outline, so moving the trunk down shortens them).
//
// Keys: k outline, w white, b gnocchi, s shade, h highlight, p blush. '.' is transparent.

/**
 * The gnocchi itself: a pasta-yellow pillow. Three ridges on each side (a notch in the outline,
 * a 2-px groove and a 2-px highlight under it) hint at the ridges running across its back.
 * A highlight spot at the top left, a shade line at the bottom. No face, no limbs.
 */
export const TRUNK = defineSprite({
  name: 'gnocchi.trunk',
  origin: [16, 31],
  anchors: { headTop: [16, 8], eyes: [16, 15], mouth: [16, 18], cheeks: [16, 18] },
  rows: [
    '................................', // 0
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 5
    '................................',
    '................................',
    '..........kkkkkkkkkkkk..........', // 8
    '........kkbbbbbbbbbbbbkk........',
    '.......kbhbbbbbbbbbbbbbbk.......', // 10
    '......kbhbbbbbbbbbbbbbbbbk......',
    '.....kbbbbbbbbbbbbbbbbbbbbk.....',
    '......kssbbbbbbbbbbbbbbssk......', // ridge
    '.....khhbbbbbbbbbbbbbbbbhhk.....',
    '.....kbbbbbbbbbbbbbbbbbbbbk.....', // 15
    '.....kbbbbbbbbbbbbbbbbbbbbk.....',
    '......kssbbbbbbbbbbbbbbssk......', // ridge
    '.....khhbbbbbbbbbbbbbbbbhhk.....',
    '.....kbbbbbbbbbbbbbbbbbbbbk.....',
    '.....kbbbbbbbbbbbbbbbbbbbbk.....', // 20
    '......kssbbbbbbbbbbbbbbssk......', // ridge
    '.....khhbbbbbbbbbbbbbbbbhhk.....',
    '......kbbbbbbbbbbbbbbbbbbk......',
    '.......kksssssssssssssskk.......',
    '.........kkkkkkkkkkkkkk.........', // 25
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 30
    '................................',
  ],
});

/** Short single-line arms with round white hands. */
export const ARMS = defineSprite({
  name: 'gnocchi.arms',
  origin: [16, 31],
  anchors: { handL: [1, 21], handR: [30, 21] },
  rows: [
    '................................', // 0
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 5
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 10
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 15
    '................................',
    '................................',
    '....k......................k....', // 18
    '...k........................k...',
    '.kk..........................kk.', // 20
    'kwwk........................kwwk',
    'kwwk........................kwwk',
    '.kk..........................kk.',
    '................................',
    '................................', // 25
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 30
    '................................',
  ],
});

/** Single-line legs with white oval feet, toes pointing out. Row 25 hides under the trunk. */
export const LEGS = defineSprite({
  name: 'gnocchi.legs',
  origin: [16, 31],
  anchors: { footL: [10, 29], footR: [21, 29] },
  rows: [
    '................................', // 0
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 5
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 10
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 15
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 20
    '................................',
    '................................',
    '................................',
    '................................',
    '...........k........k...........', // 25
    '...........k........k...........',
    '...........k........k...........',
    '.........kkkk......kkkk.........',
    '........kwwwwk....kwwwwk........',
    '.........kkkk......kkkk.........', // 30
    '................................',
  ],
});

// Face layers: small sprites attached to the trunk's anchors.

export const EYES_OPEN = defineSprite({
  name: 'eyes.open',
  origin: [5, 0],
  rows: [
    'k........k',
    'k........k',
  ],
});

/**
 * Wired (7.2, the coffee rush of 5.3): the open eyes 1 px taller, the extra pixel above (rows
 * 14-16), so the dark circles stay right under them on row 17.
 */
export const EYES_OPEN_WIDE = defineSprite({
  name: 'eyes.open.wide',
  origin: [5, 1],
  rows: [
    'k........k',
    'k........k',
    'k........k',
  ],
});

export const EYES_CLOSED = defineSprite({
  name: 'eyes.closed',
  origin: [6, 0],
  rows: [
    '............',
    'kkk......kkk',
  ],
});

export const MOUTH_NEUTRAL = defineSprite({
  name: 'mouth.neutral',
  origin: [1, 0],
  rows: ['kk'],
});

export const CHEEKS_BLUSH = defineSprite({
  name: 'cheeks.blush',
  origin: [7, 0],
  rows: ['pp..........pp'],
});

/**
 * Ill with a fever (7.2): a flush from one cheek to the other, over the nose, with the slanted lines
 * of an anime blush on the cheeks (columns 8-23, rows 17-19). On the skin, under the eyes and the mouth.
 */
export const CHEEKS_FEVER = defineSprite({
  name: 'cheeks.fever',
  origin: [8, 1],
  rows: [
    'ffFffFffffffFffF', // 17
    'fFffFf.....FffFf',
    'FffFf.....FffFf.',
  ],
});

/**
 * Fit (7.2): slightly thicker arms with a tiny bulge. Drawn instead of the arms when
 * Fitness ≥ 4 (the trunk and the legs don't change). Same hands, same anchors.
 */
export const ARMS_FIT = defineSprite({
  name: 'gnocchi.arms.fit',
  origin: [16, 31],
  anchors: { handL: [1, 21], handR: [30, 21] },
  rows: [
    '................................', // 0
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 5
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 10
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 15
    '................................',
    '....k......................k....', // 17: the bulge
    '...kk......................kk...',
    '..kk........................kk..',
    '.kk..........................kk.', // 20
    'kwwk........................kwwk',
    'kwwk........................kwwk',
    '.kk..........................kk.',
    '................................',
    '................................', // 25
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 30
    '................................',
  ],
});

/** Open wide (biting, sipping, the ketchup squeeze): a chomp, flat on top. */
export const MOUTH_OPEN = defineSprite({
  name: 'mouth.open',
  origin: [2, 0],
  rows: [
    'kkkk',
    'kRRk',
    '.kk.',
  ],
});

/** Screwed shut, "> <" (the ketchup). Three rows: the frame hides the dark circles. */
export const EYES_SQUINT = defineSprite({
  name: 'eyes.squint',
  origin: [6, 0],
  rows: [
    'k..........k',
    '.k........k.',
    'k..........k',
  ],
});

export const GNOCCHI_SPRITES = [TRUNK, ARMS, ARMS_FIT, LEGS, EYES_OPEN, EYES_OPEN_WIDE, EYES_CLOSED, MOUTH_NEUTRAL, CHEEKS_BLUSH, CHEEKS_FEVER, MOUTH_OPEN, EYES_SQUINT];

// ---------- Idle animation: a slow bob (the body sinks 1 px, the feet stay) and a blink ----------

const UP: PoseFrame = {
  body: [{ id: LEGS.name }, { id: TRUNK.name }, { id: ARMS.name }],
  eyes: 'open',
};
const DOWN: PoseFrame = {
  body: [{ id: LEGS.name }, { id: TRUNK.name, offset: [0, 1] }, { id: ARMS.name, offset: [0, 1] }],
  eyes: 'open',
};
const UP_BLINK: PoseFrame = { ...UP, eyes: 'closed' };

export const IDLE: Animation = {
  name: 'pose.idle',
  frames: [UP, DOWN, UP, DOWN, UP, DOWN, UP_BLINK, DOWN],
};

export const GNOCCHI_ANIMATIONS: Animation[] = [IDLE];
