import type { Animation, PoseFrame } from '../animation';
import { defineSprite } from '../sprite';
import type { Point } from '../sprite';
import { ARMS, LEGS, TRUNK } from './gnocchi';

// Bathing (spec 5.5, agreed with the user for 5d).
// - Bath: a grey pasta pot with big loop handles on short legs over a fire. The pet sits in it up
//   to the chest, eyes closed, hands resting on the rim, a small towel folded on top of its head
//   (worn on the front layer: over the hair, under the sulk lines; the béret is put aside). A plain
//   4 s loop for the whole bath: the fire flickers, bubbles pop, steam rises at both ends.
// - Washing hands: a low washbasin in front of the pet, a gooseneck tap coming from the right. The
//   hands rub under the water, soap bubbles appear, a rinse, then the hands shake the water off.
// The pot, the fire and the sink stand on the ground (they don't move in the head shake). The
// cane is put aside. Props are never palette-swapped and never use the body keys.
//
// Keys: k outline, w white, g/G metal (grey, dark grey), c water, r/o/y fire.

/** The back of the pot: its far rim and the water, behind the pet. Origin: the middle of the top row. */
export const POT_BACK = defineSprite({
  name: 'prop.bath.potBack',
  origin: [22, 0],
  rows: [
    '...kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk...',
    '..kGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGk..',
    '.kGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGk.',
    'kcccccccccccccccccccccccccccccccccccccccccck',
    'kcccccccccccccccccccccccccccccccccccccccccck',
    'kcccccccccccccccccccccccccccccccccccccccccck',
    'kcccccccccccccccccccccccccccccccccccccccccck',
  ],
});

/** The front of the pot: rim, wall, loop handles, legs. Origin: the ground point (the bottom row is the ground). */
export const POT = defineSprite({
  name: 'prop.bath.pot',
  origin: [27, 21],
  rows: [
    '.....kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk.....', // 0
    '....kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk....',
    '....kggggggggggggggggggggggggggggggggggggggggggggk....',
    '.....kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk.....',
    '......kggggggggggggggggggggggggggggggggggggGGGGk......',
    '.kkkkkkggwgggggggggggggggggggggggggggggggggGGGGkkkkkk.', // 5
    'kgggggkggwgggggggggggggggggggggggggggggggggGGGGkgggggk',
    'kgkkkkkggwgggggggggggggggggggggggggggggggggGGGGkkkkkgk',
    'kgk...kggwgggggggggggggggggggggggggggggggggGGGGk...kgk',
    'kgkkkkkggwgggggggggggggggggggggggggggggggggGGGGkkkkkgk',
    'kgggggkggwgggggggggggggggggggggggggggggggggGGGGkgggggk', // 10
    '.kkkkkkggwgggggggggggggggggggggggggggggggggGGGGkkkkkk.',
    '......kggggggggggggggggggggggggggggggggggggGGGGk......',
    '.......kggggggggggggggggggggggggggggggggggGGGGk.......',
    '........kggggggggggggggggggggggggggggggggGGGGk........',
    '.........kggggggggggggggggggggggggggggggGGGGk.........', // 15
    '..........kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk..........',
    '.............k..........................k.............',
    '.............k..........................k.............',
    '.............k..........................k.............',
    '.............k..........................k.............', // 20
    '......................................................',
  ],
});

/** The fire under the pot, flickering between two frames. */
export const FIRE_1 = defineSprite({
  name: 'prop.bath.fire.1',
  origin: [6, 2],
  rows: [
    '..r....r..r..',
    '.ryr..roy.ryr',
    'royyrrooyrryo',
  ],
});

export const FIRE_2 = defineSprite({
  name: 'prop.bath.fire.2',
  origin: [6, 2],
  rows: [
    '...r..r....r.',
    '..ror.ryr.ror',
    'royyroyyrroyo',
  ],
});

/** Bubbles on the water, on both sides of the pet. */
export const BUBBLES_1 = defineSprite({
  name: 'prop.bath.bubbles.1',
  origin: [18, 1],
  rows: [
    '.w................................',
    'wcw.....w......................w.w',
  ],
});

export const BUBBLES_2 = defineSprite({
  name: 'prop.bath.bubbles.2',
  origin: [15, 1],
  rows: [
    '.w..............................w',
    'wcw...w.....................w.wcw',
  ],
});

/** Steam rising at both ends of the pot. */
export const BATH_STEAM_1 = defineSprite({
  name: 'prop.bath.steam.1',
  origin: [22, 2],
  rows: [
    '.c.......................................c',
    'c.......................................c.',
    '.c.......................................c',
  ],
});

export const BATH_STEAM_2 = defineSprite({
  name: 'prop.bath.steam.2',
  origin: [22, 2],
  rows: [
    'c.......................................c..',
    '.c.......................................c.',
    '..c.......................................c',
  ],
});

/** A small towel folded on top of the head, centered: worn on the front layer, over the hair. */
export const TOWEL = defineSprite({
  name: 'prop.bath.towel',
  origin: [6, 4],
  rows: [
    '.kkkkkkkkkk.',
    'kwwcwwwwcwwk',
    'kwwcwwwwcwwk',
    'kggggggggggk',
    '.kkkkkkkkkk.',
  ],
});

/** Both hands together in front, under the tap. */
export const ARMS_WASH_1 = defineSprite({
  name: 'gnocchi.arms.wash.1',
  origin: [16, 31],
  anchors: { handL: [13, 24], handR: [18, 24] },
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
    '......k..................k......', // 20
    '.......k................k.......',
    '........kkk..........kkk........',
    '...........k.kk..kk.k...........',
    '............kwwkkwwk............',
    '............kwwkkwwk............', // 25
    '.............kk..kk.............',
    '................................',
    '................................',
    '................................',
    '................................', // 30
    '................................',
  ],
});

/** Both hands together in front, under the tap. Fit. */
export const ARMS_WASH_1_FIT = defineSprite({
  name: 'gnocchi.arms.wash.1.fit',
  origin: [16, 31],
  anchors: { handL: [13, 24], handR: [18, 24] },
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
    '......k..................k......',
    '......kk................kk......', // 20
    '.......kkkk..........kkkk.......',
    '........kkkk........kkkk........',
    '...........k.kk..kk.k...........',
    '............kwwkkwwk............',
    '............kwwkkwwk............', // 25
    '.............kk..kk.............',
    '................................',
    '................................',
    '................................',
    '................................', // 30
    '................................',
  ],
});

/** Rubbing: the left hand 1 px up, the right one 1 px down. */
export const ARMS_WASH_2 = defineSprite({
  name: 'gnocchi.arms.wash.2',
  origin: [16, 31],
  anchors: { handL: [13, 23], handR: [18, 25] },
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
    '......k..................k......', // 20
    '.......kk...............k.......',
    '.........kkk.kk........k........',
    '............kwwk.....kk.........',
    '............kwwk.kk.k...........',
    '.............kk.kwwk............', // 25
    '................kwwk............',
    '.................kk.............',
    '................................',
    '................................',
    '................................', // 30
    '................................',
  ],
});

/** Rubbing: the left hand 1 px up, the right one 1 px down. Fit. */
export const ARMS_WASH_2_FIT = defineSprite({
  name: 'gnocchi.arms.wash.2.fit',
  origin: [16, 31],
  anchors: { handL: [13, 23], handR: [18, 25] },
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
    '......k..................k......',
    '......kkk...............kk......', // 20
    '.......kkkkk...........kk.......',
    '.........kkk.kk......kkk........',
    '............kwwk....kkk.........',
    '............kwwk.kk.k...........',
    '.............kk.kwwk............', // 25
    '................kwwk............',
    '.................kk.............',
    '................................',
    '................................',
    '................................', // 30
    '................................',
  ],
});

/** A low washbasin on a short stand, in front of the pet. Origin: the ground point. */
export const SINK = defineSprite({
  name: 'prop.washHands.sink',
  origin: [13, 4],
  rows: [
    '.kkkkkkkkkkkkkkkkkkkkkkkk.',
    'kwwccccccccccccccccccccwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwwgk',
    '.kkkkkkkkkwwwwgkkkkkkkkkk.',
    '........kkkkkkkkk.........',
  ],
});

/** A gooseneck tap coming from the right, its spout over the hands. */
export const TAP = defineSprite({
  name: 'prop.washHands.tap',
  origin: [0, 0],
  rows: [
    '..GGGGG...',
    '.GgggggG..',
    'GgG...GgG.',
    'GG....GgG.',
    '......GgG.',
    '......GgG.',
    '.....GGgGG',
  ],
});

/** Water falling from the tap, two frames. */
export const TAP_WATER_1 = defineSprite({
  name: 'prop.washHands.water.1',
  origin: [0, 0],
  rows: [
    'c',
    '.',
    'c',
  ],
});

export const TAP_WATER_2 = defineSprite({
  name: 'prop.washHands.water.2',
  origin: [0, 0],
  rows: [
    '.',
    'c',
    'c',
  ],
});

/** Soap bubbles around the hands. */
export const SOAP_1 = defineSprite({
  name: 'prop.washHands.soap.1',
  origin: [0, 0],
  rows: [
    '.w.......',
    'wcw....w.',
    '.w.....wc',
  ],
});

export const SOAP_2 = defineSprite({
  name: 'prop.washHands.soap.2',
  origin: [0, 0],
  rows: [
    '..w...w..',
    '.wcw.wcw.',
    'w.w...w.w',
    '.wcw....c',
  ],
});

/** Drops flying off both hands as they shake the water off. */
export const DROPS = defineSprite({
  name: 'prop.washHands.drops',
  origin: [17, 1],
  rows: [
    'c................................c',
    '.c..............................c.',
    'c................................c',
  ],
});

export const BATHING_SPRITES = [
  POT_BACK,
  POT,
  FIRE_1,
  FIRE_2,
  BUBBLES_1,
  BUBBLES_2,
  BATH_STEAM_1,
  BATH_STEAM_2,
  TOWEL,
  ARMS_WASH_1,
  ARMS_WASH_1_FIT,
  ARMS_WASH_2,
  ARMS_WASH_2_FIT,
  SINK,
  TAP,
  TAP_WATER_1,
  TAP_WATER_2,
  SOAP_1,
  SOAP_2,
  DROPS,
];

// ---------- Bath: sitting in the pot ----------

/** The pot's rim is 21 px above the ground: the pet sits 14 px up, its hands on the rim. */
const IN_POT_OFFSET: Point = [0, -14];
/** The far rim and the water: 26 px above the ground, 5 rows above the front rim. */
const POT_BACK_OFFSET: Point = [0, -26];
const FIRE_OFFSET: Point = [0, -1];
const BUBBLES_OFFSET: Point = [0, -22];
const BATH_STEAM_OFFSET: Point = [0, -27];

const bathing = (frame: number): PoseFrame => {
  const half = Math.floor(frame / 2) % 2;
  return {
    body: [{ id: TRUNK.name }, { id: ARMS.name }],
    eyes: 'closed',
    offset: IN_POT_OFFSET,
    hides: ['cane', 'beret'],
    props: [
      { layer: 'propBack', id: POT_BACK.name, anchor: 'ground', offset: POT_BACK_OFFSET },
      { layer: 'propBack', id: (frame % 2 ? FIRE_2 : FIRE_1).name, anchor: 'ground', offset: FIRE_OFFSET },
      { layer: 'front', id: TOWEL.name, anchor: 'headTop' },
      { layer: 'propFront', id: POT.name, anchor: 'ground' },
      { layer: 'propFront', id: (half ? BUBBLES_2 : BUBBLES_1).name, anchor: 'ground', offset: BUBBLES_OFFSET },
      { layer: 'propFront', id: (half ? BATH_STEAM_2 : BATH_STEAM_1).name, anchor: 'ground', offset: BATH_STEAM_OFFSET },
    ],
  };
};

/** 8 frames (4 s), looped for the whole bath: the fire flickers every frame, bubbles and steam every 1 s. */
export const BATH_POSE: Animation = {
  name: 'pose.bath',
  frames: [0, 1, 2, 3, 4, 5, 6, 7].map(bathing),
};

// ---------- Washing hands at the sink ----------

const TAP_OFFSET: Point = [2, -11];
const TAP_WATER_OFFSET: Point = [2, -7];
const SOAP_OFFSET: Point = [-5, -9];
const DROPS_OFFSET: Point = [0, 3];

/** The hands (rubbing, or `null` for shaking them off), the water frame (0: off), the soap frame (0: none). */
const washing = (hands: 1 | 2 | null, water: 0 | 1 | 2, soap: 0 | 1 | 2): PoseFrame => ({
  body: [{ id: LEGS.name }, { id: TRUNK.name }, { id: (hands === 1 ? ARMS_WASH_1 : hands === 2 ? ARMS_WASH_2 : ARMS).name }],
  eyes: 'open',
  hides: ['cane'],
  props: [
    ...(soap ? [{ layer: 'propFront' as const, id: (soap === 1 ? SOAP_1 : SOAP_2).name, anchor: 'ground' as const, offset: SOAP_OFFSET }] : []),
    { layer: 'propFront', id: TAP.name, anchor: 'ground', offset: TAP_OFFSET },
    ...(water ? [{ layer: 'propFront' as const, id: (water === 1 ? TAP_WATER_1 : TAP_WATER_2).name, anchor: 'ground' as const, offset: TAP_WATER_OFFSET }] : []),
    { layer: 'propFront', id: SINK.name, anchor: 'ground' },
    ...(hands === null ? [{ layer: 'propFront' as const, id: DROPS.name, anchor: 'mouth' as const, offset: DROPS_OFFSET }] : []),
  ],
});

/** 6 frames (3 s): rub, rub with soap, rinse, shake the water off. */
export const WASH_HANDS_POSE: Animation = {
  name: 'pose.washHands',
  timedToAction: true,
  frames: [washing(1, 1, 0), washing(2, 2, 1), washing(1, 1, 2), washing(2, 2, 2), washing(1, 1, 0), washing(null, 0, 0)],
};

export const BATHING_ANIMATIONS: Animation[] = [BATH_POSE, WASH_HANDS_POSE];
