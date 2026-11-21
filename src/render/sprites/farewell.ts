import type { Animation, PoseFrame } from '../animation';
import { PET_SCREEN_ORIGIN } from '../constants';
import type { Scenery, SceneryItem } from '../scenery';
import { defineSprite } from '../sprite';
import type { Point, Sprite } from '../sprite';
import { EGG } from './lifecycle';
import { SIDE_ARMS_WALK_2, SIDE_LEGS, SIDE_LEGS_WALK_1, SIDE_LEGS_WALK_2, SIDE_LEGS_WALK_3, SIDE_LEGS_WALK_4, SIDE_TRUNK } from './side';
import { PARK_LAMP, PARK_TREE, walkStep } from './walk';
import { SPARKLE } from './work';

// The farewell (spec 8.2, agreed with the user for 5g): the old pet walks down a street, buys a
// bag of gnocchi at the supermarket, comes home, puts the bag down where the egg will be, and
// walks off to the right behind it. Three shots, each frame naming its scenery: the street
// (scrolling past, as the park does), the supermarket (still), home (the empty screen). The pet
// shows no status (appearance.ts); its traits, haircut, mustache and cane stay.
//
// Side view faces right only, so the pet can't come back out of the shop: the sliding doors close
// over it, a coin pops up (paid), and they open on it holding the bag.
//
// Keys: k outline, e paving and walls, w curb, dashes and clouds, g/G curb, road and door frames,
// c glass and walls, u windows, n/N wood, doors and paving joints, r/R/o/l/y/m sign, roofs, goods.

/** Side view, carrying the bag in front: the near arm runs down from the shoulder, under the face, to the hand at the bag's lower left. */
export const SIDE_ARMS_CARRY = defineSprite({
  name: 'gnocchi.side.arms.carry',
  origin: [16, 31],
  anchors: { handR: [26, 25], handL: [14, 21] },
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
    '...............k................',
    '................k...............',
    '.................k..............',
    '..................k.............', // 20
    '...................k............',
    '....................kk..........',
    '......................k.........',
    '.......................k..kk....',
    '.........................kwwk...', // 25
    '.........................kwwk...',
    '..........................kk....',
    '................................',
    '................................',
    '................................', // 30
    '................................',
  ],
});

/** The supermarket's sliding doors: two glass panels in a grey frame, a handle on the inner edge. Origin: the top-left corner. */
export const DOOR_L = defineSprite({
  name: 'prop.farewell.door.l',
  origin: [0, 0],
  rows: [
    'kkkkkkkkkkkkkkkkkkkkkkkk', // 0
    'kggggggggggggggggggggggk',
    'kgkkkkkkkkkkkkkkkkkkkkgk',
    'kgkcccccccccccccccccckgk',
    'kgkcccccccccccccccccckgk',
    'kgkcccccccccccccccccckgk', // 5
    'kgkcccccccccccccccccckgk',
    'kgkcccccccccccccccccckgk',
    'kgkcccccccccccccccccckgk',
    'kgkcccccccccccccccccckgk',
    'kgkcccccccccccccccccckgk', // 10
    'kgkccccccccccccccwccwkgk',
    'kgkcccccccccccccwccwckgk',
    'kgkccccccccccccwccwcckgk',
    'kgkcccccccccccwccwccckgk',
    'kgkccccccccccwccwcccckgk', // 15
    'kgkcccccccccwccwccccckgk',
    'kgkccccccccwccwcccccckgk',
    'kgkcccccccwccwccccccGGgk',
    'kgkccccccwccwcccccccGGgk',
    'kgkcccccwccwccccccccGGgk', // 20
    'kgkccccwccwcccccccccGGgk',
    'kgkcccwccwccccccccccGGgk',
    'kgkcccccccccccccccccGGgk',
    'kgkcccccccccccccccccGGgk',
    'kgkcccccccccccccccccGGgk', // 25
    'kgkcccccccccccccccccckgk',
    'kgkcccccccccccccccccckgk',
    'kgkcccccccccccccccccckgk',
    'kgkcccccccccccccccccckgk',
    'kgkcccccccccccccccccckgk', // 30
    'kgkcccccccccccccccccckgk',
    'kgkcccccccccccccccccckgk',
    'kgkcccccccccccccccccckgk',
    'kgkcccccccccccccccccckgk',
    'kgkcccccccccccccccccckgk', // 35
    'kgkcccccccccccccccccckgk',
    'kgkcccccccccccccccccckgk',
    'kgkcccccccccccccccccckgk',
    'kgkcccccccccccccccccckgk',
    'kgkcccccccccccccccccckgk', // 40
    'kgkcccccccccccccccccckgk',
    'kgkkkkkkkkkkkkkkkkkkkkgk',
    'kggggggggggggggggggggggk',
    'kkkkkkkkkkkkkkkkkkkkkkkk',
  ],
});

export const DOOR_R = defineSprite({
  name: 'prop.farewell.door.r',
  origin: [0, 0],
  rows: [
    'kkkkkkkkkkkkkkkkkkkkkkkk', // 0
    'kggggggggggggggggggggggk',
    'kgkkkkkkkkkkkkkkkkkkkkgk',
    'kgkcccccccccccccccccckgk',
    'kgkcccccccccccccccccckgk',
    'kgkcccccccccccccccccckgk', // 5
    'kgkcccccccccccccccccckgk',
    'kgkcccccccccccccccccckgk',
    'kgkcccccccccccccccccckgk',
    'kgkcccccccccccccccccckgk',
    'kgkcccccccccccccccccckgk', // 10
    'kgkccccccccccccccwccwkgk',
    'kgkcccccccccccccwccwckgk',
    'kgkccccccccccccwccwcckgk',
    'kgkcccccccccccwccwccckgk',
    'kgkccccccccccwccwcccckgk', // 15
    'kgkcccccccccwccwccccckgk',
    'kgkccccccccwccwcccccckgk',
    'kgGGccccccwccwccccccckgk',
    'kgGGcccccwccwcccccccckgk',
    'kgGGccccwccwccccccccckgk', // 20
    'kgGGcccwccwcccccccccckgk',
    'kgGGccwccwccccccccccckgk',
    'kgGGccccccccccccccccckgk',
    'kgGGccccccccccccccccckgk',
    'kgGGccccccccccccccccckgk', // 25
    'kgkcccccccccccccccccckgk',
    'kgkcccccccccccccccccckgk',
    'kgkcccccccccccccccccckgk',
    'kgkcccccccccccccccccckgk',
    'kgkcccccccccccccccccckgk', // 30
    'kgkcccccccccccccccccckgk',
    'kgkcccccccccccccccccckgk',
    'kgkcccccccccccccccccckgk',
    'kgkcccccccccccccccccckgk',
    'kgkcccccccccccccccccckgk', // 35
    'kgkcccccccccccccccccckgk',
    'kgkcccccccccccccccccckgk',
    'kgkcccccccccccccccccckgk',
    'kgkcccccccccccccccccckgk',
    'kgkcccccccccccccccccckgk', // 40
    'kgkcccccccccccccccccckgk',
    'kgkkkkkkkkkkkkkkkkkkkkgk',
    'kggggggggggggggggggggggk',
    'kkkkkkkkkkkkkkkkkkkkkkkk',
  ],
});

/** Paid: a big gold coin over the closed doors. Origin: the top-left corner. */
export const COIN = defineSprite({
  name: 'prop.farewell.coin',
  origin: [0, 0],
  rows: [
    '...kkk...',
    '..kyyyk..',
    '.kywyyyk.',
    'kywyoyoyk',
    'kyyyoyoyk',
    'kyyyoyoyk',
    '.kyyyoyk.',
    '..kooyk..',
    '...kkk...',
  ],
});

/** The street: a beige sidewalk (the pet walks on it), the curb, the grey road. */
export const STREET_GROUND = defineSprite({
  name: 'scenery.street.ground',
  origin: [0, 0],
  rows: [
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk', // 0
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee', // 5
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee', // 10
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee', // 15
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee', // 20
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'gggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggg',
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk', // 25
    'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG',
    'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG',
    'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG',
    'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG',
    'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG', // 30
    'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG',
    'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG',
    'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG',
    'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG',
    'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG', // 35
    'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG',
    'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG',
    'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG',
    'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG',
  ],
});

/** A paving joint, slanting a little (the sidewalk seen from slightly above). */
export const STREET_JOINT = defineSprite({
  name: 'scenery.street.joint',
  origin: [0, 0],
  rows: [
    '....N', // 0
    '....N',
    '....N',
    '...N.',
    '...N.',
    '...N.', // 5
    '...N.',
    '...N.',
    '..N..',
    '..N..',
    '..N..', // 10
    '..N..',
    '..N..',
    '..N..',
    '.N...',
    '.N...', // 15
    '.N...',
    '.N...',
    '.N...',
    'N....',
    'N....', // 20
    'N....',
  ],
});

/** A white lane dash on the road. */
export const STREET_DASH = defineSprite({
  name: 'scenery.street.dash',
  origin: [0, 0],
  rows: [
    'wwwwwwwwwwwwww',
    'wwwwwwwwwwwwww',
  ],
});

/** A white cloud. */
export const STREET_CLOUD = defineSprite({
  name: 'scenery.street.cloud',
  origin: [0, 0],
  rows: [
    '..............k.........', // 0
    '..........kkkkwkkkk.....',
    '....kkkkkkwwwwwwwwwk....',
    '..kkwwwwwwwwwwwwwwwwk...',
    '.kwwwwwwwwwwwwwwwwwwwk..',
    '.kwwwwwwwwwwwwwwwwwwwwk.', // 5
    '.kwwwwwwwwwwwwwwwwwwwwwk',
    '.kwwwwwwwwwwwwwwwwwwwwwk',
    '..kkwwwwwwwkkkwkkwwwwwk.',
    '....kkkkkkk...k..kkkkk..',
  ],
});

/** Houses: walls, a roof (gabled or flat), two windows per floor, a door. Light blue, red gable. */
export const HOUSE_1 = defineSprite({
  name: 'scenery.street.house.1',
  origin: [0, 0],
  rows: [
    '..................kkkk..................', // 0
    '................kkRRRRkk................',
    '..............kkRRRRRRRRkk..............',
    '............kkRRRRRRRRRRRRkk............',
    '..........kkRRRRRRRRRRRRRRRRkk..........',
    '.........kRRRRRRRRRRRRRRRRRRRRk.........', // 5
    '.......kkRRRRRRRRRRRRRRRRRRRRRRkk.......',
    '.....kkRRRRRRRRRRRRRRRRRRRRRRRRRRkk.....',
    '...kkRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRkk...',
    '.kkRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRkk.',
    'kRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRk', // 10
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
    'kccccccccccccccccccccccccccccccccccccuuk',
    'kccccccccccccccccccccccccccccccccccccuuk',
    'kccckkkkkkkkkcccccccccccccckkkkkkkkkcuuk',
    'kccckccckccckcccccccccccccckccckccckcuuk', // 15
    'kccckcuukuuukcccccccccccccckcuukuuukcuuk',
    'kccckuuukuuukcccccccccccccckuuukuuukcuuk',
    'kccckuuukuuukcccccccccccccckuuukuuukcuuk',
    'kccckuuukuuukcccccccccccccckuuukuuukcuuk',
    'kccckuuukuuukcccccccccccccckuuukuuukcuuk', // 20
    'kccckuuukuuukcccccccccccccckuuukuuukcuuk',
    'kccckuuukuuukcccccccccccccckuuukuuukcuuk',
    'kccckkkkkkkkkcccccccccccccckkkkkkkkkcuuk',
    'kcckkkkkkkkkkkcccccccccccckkkkkkkkkkkuuk',
    'kccccccccccccccccccccccccccccccccccccuuk', // 25
    'kccccccccccccccccccccccccccccccccccccuuk',
    'kccccccccccccccccccccccccccccccccccccuuk',
    'kccccccccccccccccccccccccccccccccccccuuk',
    'kccckkkkkkkkkcccccccccccccckkkkkkkkkcuuk',
    'kccckccckccckcccccccccccccckccckccckcuuk', // 30
    'kccckcuukuuukcccccccccccccckcuukuuukcuuk',
    'kccckuuukuuukcccccccccccccckuuukuuukcuuk',
    'kccckuuukuuukcccccccccccccckuuukuuukcuuk',
    'kccckuuukuuukcccccccccccccckuuukuuukcuuk',
    'kccckuuukuuukcccccccccccccckuuukuuukcuuk', // 35
    'kccckuuukuuukcccccccccccccckuuukuuukcuuk',
    'kccckuuukuuukcccccccccccccckuuukuuukcuuk',
    'kccckkkkkkkkkcccccccccccccckkkkkkkkkcuuk',
    'kcckkkkkkkkkkkcccccccccccckkkkkkkkkkkuuk',
    'kccccccccccccccccccccccccccccccccccccuuk', // 40
    'kccccccccccccccccccccccccccccccccccccuuk',
    'kccccccccccccccccccccccccccccccccccccuuk',
    'kccccccccccccckkkkkkkkkkkkcccccccccccuuk',
    'kcccccccccccccckNNNNNNNNkccccccccccccuuk',
    'kccccccccccccccknnnnnnnnkccccccccccccuuk', // 45
    'kccccccccccccccknnnnnnnnkccccccccccccuuk',
    'kccccccccccccccknnnnnnnnkccccccccccccuuk',
    'kccccccccccccccknnnnnnnnkccccccccccccuuk',
    'kccccccccccccccknnnnnnnnkccccccccccccuuk',
    'kccccccccccccccknnnnnnnnkccccccccccccuuk', // 50
    'kccccccccccccccknnnnnnynkccccccccccccuuk',
    'kccccccccccccccknnnnnnnnkccccccccccccuuk',
    'kccccccccccccccknnnnnnnnkccccccccccccuuk',
    'kccccccccccccccknnnnnnnnkccccccccccccuuk',
    'kccccccccccccccknnnnnnnnkccccccccccccuuk', // 55
    'kccccccccccccccknnnnnnnnkccccccccccccuuk',
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
  ],
});

/** Beige, three floors, flat brown roof. */
export const HOUSE_2 = defineSprite({
  name: 'scenery.street.house.2',
  origin: [0, 0],
  rows: [
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk', // 0
    'NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN',
    'NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN',
    'NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN',
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
    'keeeeeeeeeeeeeeeeeeeeeeeeeeeeeennk', // 5
    'keeeeeeeeeeeeeeeeeeeeeeeeeeeeeennk',
    'keeeeeeeeeeeeeeeeeeeeeeeeeeeeeennk',
    'keeekkkkkkkkkeeeeeeeekkkkkkkkkennk',
    'keeekccckccckeeeeeeeekccckccckennk',
    'keeekcuukuuukeeeeeeeekcuukuuukennk', // 10
    'keeekuuukuuukeeeeeeeekuuukuuukennk',
    'keeekuuukuuukeeeeeeeekuuukuuukennk',
    'keeekuuukuuukeeeeeeeekuuukuuukennk',
    'keeekuuukuuukeeeeeeeekuuukuuukennk',
    'keeekuuukuuukeeeeeeeekuuukuuukennk', // 15
    'keeekuuukuuukeeeeeeeekuuukuuukennk',
    'keeekkkkkkkkkeeeeeeeekkkkkkkkkennk',
    'keekkkkkkkkkkkeeeeeekkkkkkkkkkknnk',
    'keeeeeeeeeeeeeeeeeeeeeeeeeeeeeennk',
    'keeeeeeeeeeeeeeeeeeeeeeeeeeeeeennk', // 20
    'keeeeeeeeeeeeeeeeeeeeeeeeeeeeeennk',
    'keeekkkkkkkkkeeeeeeeekkkkkkkkkennk',
    'keeekccckccckeeeeeeeekccckccckennk',
    'keeekcuukuuukeeeeeeeekcuukuuukennk',
    'keeekuuukuuukeeeeeeeekuuukuuukennk', // 25
    'keeekuuukuuukeeeeeeeekuuukuuukennk',
    'keeekuuukuuukeeeeeeeekuuukuuukennk',
    'keeekuuukuuukeeeeeeeekuuukuuukennk',
    'keeekuuukuuukeeeeeeeekuuukuuukennk',
    'keeekuuukuuukeeeeeeeekuuukuuukennk', // 30
    'keeekkkkkkkkkeeeeeeeekkkkkkkkkennk',
    'keekkkkkkkkkkkeeeeeekkkkkkkkkkknnk',
    'keeeeeeeeeeeeeeeeeeeeeeeeeeeeeennk',
    'keeeeeeeeeeeeeeeeeeeeeeeeeeeeeennk',
    'keeeeeeeeeeeeeeeeeeeeeeeeeeeeeennk', // 35
    'keeekkkkkkkkkeeeeeeeekkkkkkkkkennk',
    'keeekccckccckeeeeeeeekccckccckennk',
    'keeekcuukuuukeeeeeeeekcuukuuukennk',
    'keeekuuukuuukeeeeeeeekuuukuuukennk',
    'keeekuuukuuukeeeeeeeekuuukuuukennk', // 40
    'keeekuuukuuukeeeeeeeekuuukuuukennk',
    'keeekuuukuuukeeeeeeeekuuukuuukennk',
    'keeekuuukuuukeeeeeeeekuuukuuukennk',
    'keeekuuukuuukeeeeeeeekuuukuuukennk',
    'keeekkkkkkkkkeeeeeeeekkkkkkkkkennk', // 45
    'keekkkkkkkkkkkeeeeeekkkkkkkkkkknnk',
    'keeeeeeeeeeeeeeeeeeeeeeeeeeeeeennk',
    'keeeeeeeeeeeeeeeeeeeeeeeeeeeeeennk',
    'keeeeeeeeeekkkkkkkkkkkkeeeeeeeennk',
    'keeeeeeeeeeekNNNNNNNNkeeeeeeeeennk', // 50
    'keeeeeeeeeeeknnnnnnnnkeeeeeeeeennk',
    'keeeeeeeeeeeknnnnnnnnkeeeeeeeeennk',
    'keeeeeeeeeeeknnnnnnnnkeeeeeeeeennk',
    'keeeeeeeeeeeknnnnnnnnkeeeeeeeeennk',
    'keeeeeeeeeeeknnnnnnnnkeeeeeeeeennk', // 55
    'keeeeeeeeeeeknnnnnnnnkeeeeeeeeennk',
    'keeeeeeeeeeeknnnnnnynkeeeeeeeeennk',
    'keeeeeeeeeeeknnnnnnnnkeeeeeeeeennk',
    'keeeeeeeeeeeknnnnnnnnkeeeeeeeeennk',
    'keeeeeeeeeeeknnnnnnnnkeeeeeeeeennk', // 60
    'keeeeeeeeeeeknnnnnnnnkeeeeeeeeennk',
    'keeeeeeeeeeeknnnnnnnnkeeeeeeeeennk',
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
  ],
});

/** White, blue gable. */
export const HOUSE_3 = defineSprite({
  name: 'scenery.street.house.3',
  origin: [0, 0],
  rows: [
    '....................kkkk....................', // 0
    '..................kkuuuukk..................',
    '................kkuuuuuuuukk................',
    '..............kkuuuuuuuuuuuukk..............',
    '............kkuuuuuuuuuuuuuuuukk............',
    '..........kkuuuuuuuuuuuuuuuuuuuukk..........', // 5
    '.........kuuuuuuuuuuuuuuuuuuuuuuuuk.........',
    '.......kkuuuuuuuuuuuuuuuuuuuuuuuuuukk.......',
    '.....kkuuuuuuuuuuuuuuuuuuuuuuuuuuuuuukk.....',
    '...kkuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuukk...',
    '.kkuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuukk.', // 10
    'kuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuk',
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggk',
    'kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggk',
    'kwwwkkkkkkkkkwwwwwwwwwwwwwwwwwwkkkkkkkkkwggk', // 15
    'kwwwkccckccckwwwwwwwwwwwwwwwwwwkccckccckwggk',
    'kwwwkcuukuuukwwwwwwwwwwwwwwwwwwkcuukuuukwggk',
    'kwwwkuuukuuukwwwwwwwwwwwwwwwwwwkuuukuuukwggk',
    'kwwwkuuukuuukwwwwwwwwwwwwwwwwwwkuuukuuukwggk',
    'kwwwkuuukuuukwwwwwwwwwwwwwwwwwwkuuukuuukwggk', // 20
    'kwwwkuuukuuukwwwwwwwwwwwwwwwwwwkuuukuuukwggk',
    'kwwwkuuukuuukwwwwwwwwwwwwwwwwwwkuuukuuukwggk',
    'kwwwkuuukuuukwwwwwwwwwwwwwwwwwwkuuukuuukwggk',
    'kwwwkkkkkkkkkwwwwwwwwwwwwwwwwwwkkkkkkkkkwggk',
    'kwwkkkkkkkkkkkwwwwwwwwwwwwwwwwkkkkkkkkkkkggk', // 25
    'kwwwkkkkkkkkkwwwwwwwwwwwwwwwwwwkkkkkkkkkwggk',
    'kwwwkccckccckwwwwwwwwwwwwwwwwwwkccckccckwggk',
    'kwwwkcuukuuukwwwwwwwwwwwwwwwwwwkcuukuuukwggk',
    'kwwwkuuukuuukwwwwwwwwwwwwwwwwwwkuuukuuukwggk',
    'kwwwkuuukuuukwwwwwwwwwwwwwwwwwwkuuukuuukwggk', // 30
    'kwwwkuuukuuukwwwwwwwwwwwwwwwwwwkuuukuuukwggk',
    'kwwwkuuukuuukwwwwwwwwwwwwwwwwwwkuuukuuukwggk',
    'kwwwkuuukuuukwwwwwwwwwwwwwwwwwwkuuukuuukwggk',
    'kwwwkuuukuuukwwwwwwwwwwwwwwwwwwkuuukuuukwggk',
    'kwwwkkkkkkkkkwwwwwwwwwwwwwwwwwwkkkkkkkkkwggk', // 35
    'kwwkkkkkkkkkkkwwwwwwwwwwwwwwwwkkkkkkkkkkkggk',
    'kwwwwwwwwwwwwwwwkkkkkkkkkkkkwwwwwwwwwwwwwggk',
    'kwwwwwwwwwwwwwwwwkNNNNNNNNkwwwwwwwwwwwwwwggk',
    'kwwwwwwwwwwwwwwwwknnnnnnnnkwwwwwwwwwwwwwwggk',
    'kwwwwwwwwwwwwwwwwknnnnnnnnkwwwwwwwwwwwwwwggk', // 40
    'kwwwwwwwwwwwwwwwwknnnnnnnnkwwwwwwwwwwwwwwggk',
    'kwwwwwwwwwwwwwwwwknnnnnnnnkwwwwwwwwwwwwwwggk',
    'kwwwwwwwwwwwwwwwwknnnnnnnnkwwwwwwwwwwwwwwggk',
    'kwwwwwwwwwwwwwwwwknnnnnnnnkwwwwwwwwwwwwwwggk',
    'kwwwwwwwwwwwwwwwwknnnnnnynkwwwwwwwwwwwwwwggk', // 45
    'kwwwwwwwwwwwwwwwwknnnnnnnnkwwwwwwwwwwwwwwggk',
    'kwwwwwwwwwwwwwwwwknnnnnnnnkwwwwwwwwwwwwwwggk',
    'kwwwwwwwwwwwwwwwwknnnnnnnnkwwwwwwwwwwwwwwggk',
    'kwwwwwwwwwwwwwwwwknnnnnnnnkwwwwwwwwwwwwwwggk',
    'kwwwwwwwwwwwwwwwwknnnnnnnnkwwwwwwwwwwwwwwggk', // 50
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
  ],
});

/** Orange, flat brown roof. */
export const HOUSE_4 = defineSprite({
  name: 'scenery.street.house.4',
  origin: [0, 0],
  rows: [
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk', // 0
    'NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN',
    'NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN',
    'NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN',
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
    'kooooooooooooooooooooooooooooooooRRk', // 5
    'kooooooooooooooooooooooooooooooooRRk',
    'kooooooooooooooooooooooooooooooooRRk',
    'koookkkkkkkkkooooooooookkkkkkkkkoRRk',
    'koookccckccckooooooooookccckccckoRRk',
    'koookcuukuuukooooooooookcuukuuukoRRk', // 10
    'koookuuukuuukooooooooookuuukuuukoRRk',
    'koookuuukuuukooooooooookuuukuuukoRRk',
    'koookuuukuuukooooooooookuuukuuukoRRk',
    'koookuuukuuukooooooooookuuukuuukoRRk',
    'koookuuukuuukooooooooookuuukuuukoRRk', // 15
    'koookuuukuuukooooooooookuuukuuukoRRk',
    'koookkkkkkkkkooooooooookkkkkkkkkoRRk',
    'kookkkkkkkkkkkooooooookkkkkkkkkkkRRk',
    'kooooooooooooooooooooooooooooooooRRk',
    'kooooooooooooooooooooooooooooooooRRk', // 20
    'kooooooooooooooooooooooooooooooooRRk',
    'kooooooooooooooooooooooooooooooooRRk',
    'kooooooooooooooooooooooooooooooooRRk',
    'kooooooooooooooooooooooooooooooooRRk',
    'kooooooooooooooooooooooooooooooooRRk', // 25
    'kooooooooooooooooooooooooooooooooRRk',
    'koookkkkkkkkkooooooooookkkkkkkkkoRRk',
    'koookccckccckooooooooookccckccckoRRk',
    'koookcuukuuukooooooooookcuukuuukoRRk',
    'koookuuukuuukooooooooookuuukuuukoRRk', // 30
    'koookuuukuuukooooooooookuuukuuukoRRk',
    'koookuuukuuukooooooooookuuukuuukoRRk',
    'koookuuukuuukooooooooookuuukuuukoRRk',
    'koookuuukuuukooooooooookuuukuuukoRRk',
    'koookuuukuuukooooooooookuuukuuukoRRk', // 35
    'koookkkkkkkkkooooooooookkkkkkkkkoRRk',
    'kookkkkkkkkkkkooooooookkkkkkkkkkkRRk',
    'kooooooooooooooooooooooooooooooooRRk',
    'kooooooooooooooooooooooooooooooooRRk',
    'kooooooooooooooooooooooooooooooooRRk', // 40
    'kooooooooooooooooooooooooooooooooRRk',
    'kooooooooooooooooooooooooooooooooRRk',
    'kooooooooooooooooooooooooooooooooRRk',
    'kooooooooooooooooooooooooooooooooRRk',
    'koooooooooookkkkkkkkkkkkoooooooooRRk', // 45
    'kooooooooooookNNNNNNNNkooooooooooRRk',
    'kooooooooooooknnnnnnnnkooooooooooRRk',
    'kooooooooooooknnnnnnnnkooooooooooRRk',
    'kooooooooooooknnnnnnnnkooooooooooRRk',
    'kooooooooooooknnnnnnnnkooooooooooRRk', // 50
    'kooooooooooooknnnnnnnnkooooooooooRRk',
    'kooooooooooooknnnnnnnnkooooooooooRRk',
    'kooooooooooooknnnnnnynkooooooooooRRk',
    'kooooooooooooknnnnnnnnkooooooooooRRk',
    'kooooooooooooknnnnnnnnkooooooooooRRk', // 55
    'kooooooooooooknnnnnnnnkooooooooooRRk',
    'kooooooooooooknnnnnnnnkooooooooooRRk',
    'kooooooooooooknnnnnnnnkooooooooooRRk',
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
  ],
});

/** The supermarket: a red sign with a cart and two gnocchi, striped green awnings, windows with shelves of goods, the doorway in the middle showing the shop inside. Its base row is the pet's ground line. */
export const SHOP_FRONT = defineSprite({
  name: 'scenery.supermarket.front',
  origin: [0, 0],
  rows: [
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk', // 0
    'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG',
    'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG',
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee', // 5
    'eeeeeekkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkeeeeee',
    'eeeeeekrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrkeeeeee',
    'eeeeeekrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrkeeeeee',
    'eeeeeekrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrkeeeeee',
    'eeeeeekrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrkwwwwwkkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrkeeeeee', // 10
    'eeeeeekrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrkwwwwwwkwwwwwwwwwwwwwwwwwwwkkkkkkkwwwwwkkkkkkkwwwwwwwwwkrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrkeeeeee',
    'eeeeeekrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrkwwwwwwkkkkkkkkkkkkkwwwwwwkyyyyyyykwwwkyyyyyyykwwwwwwwwkrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrkeeeeee',
    'eeeeeekrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrkwwwwwwwkwkwkwkwkwkwwwwwwwkyoyyoyykwwwkyoyyoyykwwwwwwwwkrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrkeeeeee',
    'eeeeeekrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrkwwwwwwwkkkkkkkkkkkwwwwwwwkyyyyyyykwwwkyyyyyyykwwwwwwwwkrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrkeeeeee',
    'eeeeeekrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrkwwwwwwwwkwkwkwkwkwwwwwwwwwkkkkkkkwwwwwkkkkkkkwwwwwwwwwkrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrkeeeeee', // 15
    'eeeeeekrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrkwwwwwwwwkkkkkkkkkkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrkeeeeee',
    'eeeeeekrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrkwwwwwwwwwkwwwwwkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrkeeeeee',
    'eeeeeekrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrkeeeeee',
    'eeeeeekrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrkeeeeee',
    'eeeeeekRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRkeeeeee', // 20
    'eeeeeekkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eekkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeekkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkee',
    'eeklllwwwwllllwwwwllllwwwwllllwwwwllllwwwwllllwwwwlkeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeklllwwwwllllwwwwllllwwwwllllwwwwllllwwwwllllwwwwlkee',
    'eeklllwwwwllllwwwwllllwwwwllllwwwwllllwwwwllllwwwwlkeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeklllwwwwllllwwwwllllwwwwllllwwwwllllwwwwllllwwwwlkee', // 25
    'eeklllwwwwllllwwwwllllwwwwllllwwwwllllwwwwllllwwwwlkeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeklllwwwwllllwwwwllllwwwwllllwwwwllllwwwwllllwwwwlkee',
    'eeklllwwwwllllwwwwllllwwwwllllwwwwllllwwwwllllwwwwlkeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeklllwwwwllllwwwwllllwwwwllllwwwwllllwwwwllllwwwwlkee',
    'eeklllwwwwllllwwwwllllwwwwllllwwwwllllwwwwllllwwwwlkeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeklllwwwwllllwwwwllllwwwwllllwwwwllllwwwwllllwwwwlkee',
    'eeklllwwwwllllwwwwllllwwwwllllwwwwllllwwwwllllwwwwlkeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeklllwwwwllllwwwwllllwwwwllllwwwwllllwwwwllllwwwwlkee',
    'eekeekkeekkeekkeekkeekkeekkeekkeekkeekkeekkeekkeekkeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeekeekkeekkeekkeekkeekkeekkeekkeekkeekkeekkeekkeekkeee', // 30
    'eeekkeekkeekkeekkeekkeekkeekkeekkeekkeekkeekkeekkeekeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeekkeekkeekkeekkeekkeekkeekkeekkeekkeekkeekkeekkeekee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeekkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeekkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkeeee',
    'eeeekcccccccccccccccccccccccccccccccccccccccccccccckeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeekcccccccccccccccccccccccccccccccccccccccccccccckeeee', // 35
    'eeeekcccccccccccccccccccccccccccccccccccccccccccccckeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeekcccccccccccccccccccccccccccccccccccccccccccccckeeee',
    'eeeekccccccccccccccccccccccccccccccccccccccwccwcccckeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeekccccccccccccccccccccccccccccccccccccccwccwcccckeeee',
    'eeeekcccccccccccccccccccccccccccccccccccccwccwccccckeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeekcccccccccccccccccccccccccccccccccccccwccwccccckeeee',
    'eeeekccccccccccccccccccccccccccccccccccccwccwcccccckeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeekccccccccccccccccccccccccccccccccccccwccwcccccckeeee',
    'eeeekcccccccccccccccccccccccccccccccccccwccwccccccckeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeekcccccccccccccccccccccccccccccccccccwccwccccccckeeee', // 40
    'eeeekccccccccccccccccccccccccccccccccccwccwcccccccckeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeekccccccccccccccccccccccccccccccccccwccwcccccccckeeee',
    'eeeekcccccccccccccccccccccccccccccccccwccwccccccccckeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeekcccccccccccccccccccccccccccccccccwccwccccccccckeeee',
    'eeeekccccccccccccccccccccccccccccccccwccwcccccccccckekkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkekccccccccccccccccccccccccccccccccwccwcccccccccckeeee',
    'eeeekcccccccccccccccccccccccccccccccwccwccccccccccckekGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGkekcccccccccccccccccccccccccccccccwccwccccccccccckeeee',
    'eeeekccccccccccccccccccccccccccccccwccwcccccccccccckekGkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkGkekccccccccccccccccccccccccccccccwccwcccccccccccckeeee', // 45
    'eeeekcccccccccccccccccccccccccccccwccwccccccccccccckekGkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkGkekcccccccccccccccccccccccccccccwccwccccccccccccckeeee',
    'eeeekcccccckkkcccccccccckkkccccccccccckkkcccccccccckekGkwwwwwwwwwwwwwwwwwwyyyyyyyyyyyywwwwwwwwwwwwwwwwwwkGkekcccccckkkcccccccccckkkccccccccccckkkcccccccccckeeee',
    'eeeekckkkccyyycccccckkkcooocccccckkkccyyycccccckkkckekGkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkGkekckkkccyyycccccckkkcooocccccckkkccyyycccccckkkckeeee',
    'eeeekcrrrccyyyckkkccuuucooocckkkcwwwccyyyckkkcclllckekGkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkGkekcrrrccyyyckkkccuuucooocckkkcwwwccyyyckkkcclllckeeee',
    'eeeekcrrrccyyyclllccuuucoooccmmmcwwwccyyycrrrcclllckekGkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkGkekcrrrccyyyclllccuuucoooccmmmcwwwccyyycrrrcclllckeeee', // 50
    'eeeekcrrrccyyyclllccuuucoooccmmmcwwwccyyycrrrcclllckekGkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkGkekcrrrccyyyclllccuuucoooccmmmcwwwccyyycrrrcclllckeeee',
    'eeeekNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNkekGkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkGkekNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNkeeee',
    'eeeekcccccccccccccccccccccccccccccccccccccccccccccckekGkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkGkekcccccccccccccccccccccccccccccccccccccccccccccckeeee',
    'eeeekcccccccccccccccccccccccccccccccccccccccccccccckekGkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkGkekcccccccccccccccccccccccccccccccccccccccccccccckeeee',
    'eeeekcccccccccccccccccccccccccccccccccccccccccccccckekGkwwwwwwkkkwwwwwwwwwwkkkwwwwwwwwwwwkkkwwwwwwwwwwwwkGkekcccccccccccccccccccccccccccccccccccccccccccccckeeee', // 55
    'eeeekcccccccccccccccccccccccccccccccccccccccccccccckekGkwkkkwwyyywwwwwwkkkwooowwwwwwkkkwwyyywwwwwwkkkwwwkGkekcccccccccccccccccccccccccccccccccccccccccccccckeeee',
    'eeeekcccccccccccccccccccccccccccccccccccccccccccccckekGkwrrrwwyyywkkkwwuuuwooowwkkkwwwwwwyyywkkkwwlllwwwkGkekcccccccccccccccccccccccccccccccccccccccccccccckeeee',
    'eeeekcccccccccccccccccccccccccccccccccccccccccccccckekGkwrrrwwyyywlllwwuuuwooowwmmmwwwwwwyyywrrrwwlllwwwkGkekcccccccccccccccccccccccccccccccccccccccccccccckeeee',
    'eeeekcccccccccccccccccccccccccccccccccccccccccccccckekGkwrrrwwyyywlllwwuuuwooowwmmmwwwwwwyyywrrrwwlllwwwkGkekcccccccccccccccccccccccccccccccccccccccccccccckeeee',
    'eeeekcccccccccccccccccccccccccccccccccccccccccccccckekGkNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNkGkekcccccccccccccccccccccccccccccccccccccccccccccckeeee', // 60
    'eeeekcccccckkkccccccccccckkkcccccccccckkkcccccccccckekGkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkGkekcccccckkkccccccccccckkkcccccccccckkkcccccccccckeeee',
    'eeeekcckkkcooocccccckkkccyyycccccckkkcooocccccckkkckekGkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkGkekcckkkcooocccccckkkccyyycccccckkkcooocccccckkkckeeee',
    'eeeekccuuucooocckkkcwwwccyyyckkkcclllcooocckkkcrrrckekGkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkGkekccuuucooocckkkcwwwccyyyckkkcclllcooocckkkcrrrckeeee',
    'eeeekccuuucoooccmmmcwwwccyyycrrrcclllcoooccuuucrrrckekGkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkGkekccuuucoooccmmmcwwwccyyycrrrcclllcoooccuuucrrrckeeee',
    'eeeekccuuucoooccmmmcwwwccyyycrrrcclllcoooccuuucrrrckekGkwwwwwwkkkwwwwwwwwwwwkkkwwwwwwwwwwkkkwwwwwwwwwwwwkGkekccuuucoooccmmmcwwwccyyycrrrcclllcoooccuuucrrrckeeee', // 65
    'eeeekNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNkekGkwwkkkwooowwwwwwkkkwwyyywwwwwwkkkwooowwwwwwkkkwwwkGkekNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNkeeee',
    'eeeekcccccccccccccccccccccccccccccccccccccccccccccckekGkwwuuuwooowwkkkwwwwwwyyywkkkwwlllwooowwkkkwrrrwwwkGkekcccccccccccccccccccccccccccccccccccccccccccccckeeee',
    'eeeekcccccccccccccccccccccccccccccccccccccccccccccckekGkwwuuuwooowwmmmwwwwwwyyywrrrwwlllwooowwuuuwrrrwwwkGkekcccccccccccccccccccccccccccccccccccccccccccccckeeee',
    'eeeekcccccccccccccccccccccccccccccccccccccccccccccckekGkwwuuuwooowwmmmwwwwwwyyywrrrwwlllwooowwuuuwrrrwwwkGkekcccccccccccccccccccccccccccccccccccccccccccccckeeee',
    'eeeekcccccccccccccccccccccccccccccccccccccccccccccckekGkNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNkGkekcccccccccccccccccccccccccccccccccccccccccccccckeeee', // 70
    'eeeekcccccccccccccccccccccccccccccccccccccccccccccckekGkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkGkekcccccccccccccccccccccccccccccccccccccccccccccckeeee',
    'eeeekcccccccccccccccccccccccccccccccccccccccccccccckekGkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkGkekcccccccccccccccccccccccccccccccccccccccccccccckeeee',
    'eeeekcccccccccccccccccccccccccccccccccccccccccccccckekGkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkGkekcccccccccccccccccccccccccccccccccccccccccccccckeeee',
    'eeeekcccccccccccccccccccccccccccccccccccccccccccccckekGkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkGkekcccccccccccccccccccccccccccccccccccccccccccccckeeee',
    'eeeekcccccckkkcccccccccckkkccccccccccckkkcccccccccckekGkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkGkekcccccckkkcccccccccckkkccccccccccckkkcccccccccckeeee', // 75
    'eeeekckkkccyyycccccckkkcooocccccckkkccyyycccccckkkckekGkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkGkekckkkccyyycccccckkkcooocccccckkkccyyycccccckkkckeeee',
    'eeeekcwwwccyyyckkkcclllcooocckkkcrrrccyyyckkkccuuuckekGkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkGkekcwwwccyyyckkkcclllcooocckkkcrrrccyyyckkkccuuuckeeee',
    'eeeekcwwwccyyycrrrcclllcoooccuuucrrrccyyyclllccuuuckekGkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkGkekcwwwccyyycrrrcclllcoooccuuucrrrccyyyclllccuuuckeeee',
    'eeeekcwwwccyyycrrrcclllcoooccuuucrrrccyyyclllccuuuckekGkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkGkekcwwwccyyycrrrcclllcoooccuuucrrrccyyyclllccuuuckeeee',
    'eeeekNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNkekGkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkGkekNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNkeeee', // 80
    'eeeekcccccccccccccccccccccccccccccccccccccccccccccckekGkggggggggggggggggggggggggggggggggggggggggggggggggkGkekcccccccccccccccccccccccccccccccccccccccccccccckeeee',
    'eeeekcccccccccccccccccccccccccccccccccccccccccccccckekGkggggwwwwggggwwwwggggwwwwggggwwwwggggwwwwggggwwwwkGkekcccccccccccccccccccccccccccccccccccccccccccccckeeee',
    'eeeekkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkekGkggggwwwwggggwwwwggggwwwwggggwwwwggggwwwwggggwwwwkGkekkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkeeee',
    'eeekggggggggggggggggggggggggggggggggggggggggggggggggkkGkwwwwggggwwwwggggwwwwggggwwwwggggwwwwggggwwwwggggkGkkggggggggggggggggggggggggggggggggggggggggggggggggkeee',
    'eeekkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkGkwwwwggggwwwwggggwwwwggggwwwwggggwwwwggggwwwwggggkGkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkeee', // 85
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeekGkwwwwggggwwwwggggwwwwggggwwwwggggwwwwggggwwwwggggkGkeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeekGkggggwwwwggggwwwwggggwwwwggggwwwwggggwwwwggggwwwwkGkeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeekGkggggwwwwggggwwwwggggwwwwggggwwwwggggwwwwggggwwwwkGkeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeekGkggggwwwwggggwwwwggggwwwwggggwwwwggggwwwwggggwwwwkGkeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeekGkwwwwggggwwwwggggwwwwggggwwwwggggwwwwggggwwwwggggkGkeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee', // 90
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
  ],
});

/** The pavement in front of the supermarket, the curb and the road. */
export const SHOP_GROUND = defineSprite({
  name: 'scenery.supermarket.ground',
  origin: [0, 0],
  rows: [
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee', // 0
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee', // 5
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'gggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggg',
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
    'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG', // 10
    'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG',
    'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG',
    'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG',
    'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG',
    'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG', // 15
    'GGGGGGwwwwwwwwwwwwwwGGGGGGGGGGGGGGGGGGGGGGGGGGwwwwwwwwwwwwwwGGGGGGGGGGGGGGGGGGGGGGGGGGwwwwwwwwwwwwwwGGGGGGGGGGGGGGGGGGGGGGGGGGwwwwwwwwwwwwwwGGGGGGGGGGGGGGGGGGGG',
    'GGGGGGwwwwwwwwwwwwwwGGGGGGGGGGGGGGGGGGGGGGGGGGwwwwwwwwwwwwwwGGGGGGGGGGGGGGGGGGGGGGGGGGwwwwwwwwwwwwwwGGGGGGGGGGGGGGGGGGGGGGGGGGwwwwwwwwwwwwwwGGGGGGGGGGGGGGGGGGGG',
    'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG',
    'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG',
    'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG', // 20
    'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG',
    'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG',
    'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG',
  ],
});

export const FAREWELL_SPRITES = [
  SIDE_ARMS_CARRY,
  DOOR_L,
  DOOR_R,
  COIN,
  STREET_GROUND,
  STREET_JOINT,
  STREET_DASH,
  STREET_CLOUD,
  HOUSE_1,
  HOUSE_2,
  HOUSE_3,
  HOUSE_4,
  SHOP_FRONT,
  SHOP_GROUND,
];

// ---------- the street ----------

/** The sidewalk's top row: the street's ground sprite starts here, the houses stand on it. */
const SIDEWALK_Y = 104;
/** The lane dashes' row, on the road below the feet. */
const DASH_Y = 135;
const STREET_LOOP = 320;
/** A sprite standing on the back of the sidewalk, at x in the loop. */
const onSidewalk = (sprite: Sprite, x: number): SceneryItem => ({ id: sprite.name, x, y: SIDEWALK_Y - sprite.height });

/**
 * The street (8.2): a still ground, clouds drifting (2 px per frame), houses, trees and a lamp
 * post going by behind the pet (4 px), the paving joints under its feet and the lane dashes below
 * them (8 px, as fast as the park's near lawn). Every layer loops every 320 px.
 */
export const STREET: Scenery = {
  name: 'street',
  layers: [
    { depth: 'back', items: [{ id: STREET_GROUND.name, x: 0, y: SIDEWALK_Y }] },
    {
      depth: 'back',
      pxPerFrame: 2,
      loopWidth: STREET_LOOP,
      items: [
        { id: STREET_CLOUD.name, x: 30, y: 12 },
        { id: STREET_CLOUD.name, x: 190, y: 22 },
      ],
    },
    {
      depth: 'back',
      pxPerFrame: 4,
      loopWidth: STREET_LOOP,
      items: [
        onSidewalk(HOUSE_1, 2),
        onSidewalk(HOUSE_2, 44),
        onSidewalk(PARK_TREE, 80),
        onSidewalk(HOUSE_3, 112),
        onSidewalk(PARK_LAMP, 160),
        onSidewalk(HOUSE_4, 172),
        onSidewalk(HOUSE_1, 210),
        onSidewalk(PARK_TREE, 252),
        onSidewalk(HOUSE_2, 284),
      ],
    },
    // The paving joints, every 32 px, under the pet: they move with its feet.
    {
      depth: 'back',
      pxPerFrame: 8,
      loopWidth: STREET_LOOP,
      items: Array.from({ length: 10 }, (_, i) => ({ id: STREET_JOINT.name, x: i * 32 + 6, y: SIDEWALK_Y + 1 })),
    },
    // The lane dashes, every 40 px, below the feet (never over the pet).
    {
      depth: 'front',
      pxPerFrame: 8,
      loopWidth: STREET_LOOP,
      items: Array.from({ length: 8 }, (_, i) => ({ id: STREET_DASH.name, x: i * 40 + 10, y: DASH_Y })),
    },
  ],
};

// ---------- the supermarket ----------

const SHOP_TOP = 28;
/** The doorway: its left edge, width and top, in screen pixels (the pet stands on its threshold). */
const DOOR_X = 56;
const DOOR_W = 48;
const DOOR_TOP = 74;
const PANEL_W = DOOR_W / 2;

/** The supermarket (8.2), still: the shop front, the pavement in front of it. */
export const SUPERMARKET: Scenery = {
  name: 'supermarket',
  layers: [
    { depth: 'back', items: [{ id: SHOP_FRONT.name, x: 0, y: SHOP_TOP }] },
    { depth: 'back', items: [{ id: SHOP_GROUND.name, x: 0, y: SHOP_TOP + SHOP_FRONT.height }] },
  ],
};

/** Where a screen point is from the pet's place on the ground (props on `ground`). */
const fromGround = (x: number, y: number): Point => [x - PET_SCREEN_ORIGIN[0], y - PET_SCREEN_ORIGIN[1]];

/** The sliding doors, each panel `open` px away from the middle, over the pet. */
const doors = (open: number): PoseFrame['props'] => [
  { layer: 'propFront', id: DOOR_L.name, anchor: 'ground', offset: fromGround(DOOR_X - open, DOOR_TOP) },
  { layer: 'propFront', id: DOOR_R.name, anchor: 'ground', offset: fromGround(DOOR_X + PANEL_W + open, DOOR_TOP) },
];
const OPEN = PANEL_W;
const HALF_OPEN = PANEL_W / 2;
const CLOSED = 0;

/** The coin's top-left corner: centered over the doors, 13 px above them, then `rise` px higher. */
const coin = (rise: number): PoseFrame['props'] => [
  { layer: 'propFront', id: COIN.name, anchor: 'ground', offset: fromGround(76, DOOR_TOP - 13 - rise) },
];
/** The coin rising, with two sparkles beside it. */
const COIN_RISE = 3;
const coinRising = (): PoseFrame['props'] => [
  ...coin(COIN_RISE)!,
  { layer: 'propFront', id: SPARKLE.name, anchor: 'ground', offset: fromGround(86, DOOR_TOP - 20 - COIN_RISE) },
  { layer: 'propFront', id: SPARKLE.name, anchor: 'ground', offset: fromGround(68, DOOR_TOP - 14 - COIN_RISE) },
];

// ---------- the poses ----------

const LEGS_WALK = [SIDE_LEGS_WALK_1, SIDE_LEGS_WALK_2, SIDE_LEGS_WALK_3, SIDE_LEGS_WALK_4] as const;

/** Walking (the walk's own step, 4 steps), `x` px from the pet's place. */
const walking = (step: number, x: number, eyes: PoseFrame['eyes'] = 'open'): PoseFrame => ({
  ...walkStep(step, eyes),
  offset: [x, 0],
});

/** Standing still in side view, the near arm down (the cane shows). */
const standing = (x: number, eyes: PoseFrame['eyes'] = 'open', props: PoseFrame['props'] = []): PoseFrame => ({
  view: 'side',
  offset: [x, 0],
  eyes,
  props,
  body: [{ id: SIDE_LEGS.name }, { id: SIDE_TRUNK.name }, { id: SIDE_ARMS_WALK_2.name }],
});

/** The bag in front of the pet, from its origin: its left edge just off the trunk, 2 px off the ground. */
const BAG_HELD: Point = [20, -2];

/**
 * Carrying the bag in front: the bag is a body prop between the trunk and the carrying arm, so the
 * hand goes over it. Walking (`step`, with the walk's bob) or standing (`sink`: the body and the bag
 * going down to put it on the floor). The near hand is on the bag: no cane.
 */
const carrying = (
  step: number | null,
  x: number,
  eyes: PoseFrame['eyes'] = 'open',
  sink = 0,
  props: PoseFrame['props'] = [],
): PoseFrame => {
  const bob: Point = step === null ? [0, sink] : [0, step % 2 === 0 ? 1 : 0];
  return {
    view: 'side',
    offset: [x, 0],
    eyes,
    hides: ['cane'],
    props,
    body: [
      { id: step === null ? SIDE_LEGS.name : LEGS_WALK[step]!.name },
      { id: SIDE_TRUNK.name, offset: bob },
      { id: EGG.name, prop: true, offset: [BAG_HELD[0] + bob[0], BAG_HELD[1] + bob[1]] },
      { id: SIDE_ARMS_CARRY.name, offset: bob },
    ],
  };
};

/** In the shop doorway with the bag: left of the middle, so the bag fits in the doorway. */
const SHOP_WITH_BAG_X = -8;
/** At home the bag goes down on the egg's spot (the pet's place): the pet stands left of it. */
const DROP_X = -BAG_HELD[0];
/** How far the pet moves per frame at home. */
const WALK_PX = 12;
/** How far the body sinks to put the bag down. */
const SET_DOWN_SINK = 2;
/** Once down, the bag stands on the egg's spot in front of the pet, which walks on behind it. */
const BAG_ON_THE_FLOOR: PoseFrame['props'] = [{ layer: 'propFront', id: EGG.name, anchor: 'ground' }];

const street = (frame: PoseFrame): PoseFrame => ({ ...frame, scenery: STREET.name });
const shop = (frame: PoseFrame): PoseFrame => ({ ...frame, scenery: SUPERMARKET.name });

/** The street: 3 s of walking to the shop, the street scrolling past, a blink on the last frame. */
const STREET_SHOT = [0, 1, 2, 3, 0, 1].map((step, i) => street(walking(step, 0, i === 5 ? 'closed' : 'open')));

/** The supermarket: 4 s in the doorway. The doors close, a coin, they open on the pet with its bag. */
const SHOP_SHOT = [
  standing(0, 'open', doors(OPEN)),
  standing(0, 'open', doors(HALF_OPEN)),
  standing(0, 'open', doors(CLOSED)),
  standing(0, 'open', [...doors(CLOSED)!, ...coin(0)!]),
  standing(0, 'open', [...doors(CLOSED)!, ...coinRising()!]),
  carrying(null, SHOP_WITH_BAG_X, 'open', 0, doors(HALF_OPEN)),
  carrying(null, SHOP_WITH_BAG_X, 'open', 0, doors(OPEN)),
  carrying(null, SHOP_WITH_BAG_X, 'closed', 0, doors(OPEN)),
].map(shop);

/**
 * Home: 10.5 s on the empty screen. In from the left with the bag (7 steps, then standing), the bag
 * put down on the egg's spot, a blink, then on to the right behind the bag and off the screen.
 */
const HOME_SHOT = [
  ...[0, 1, 2, 3, 0, 1, 2].map((step, i) => carrying(step, DROP_X - (7 - i) * WALK_PX)),
  carrying(null, DROP_X),
  carrying(null, DROP_X, 'open', SET_DOWN_SINK),
  standing(DROP_X, 'open', BAG_ON_THE_FLOOR),
  standing(DROP_X, 'closed', BAG_ON_THE_FLOOR),
  ...[0, 1, 2, 3, 0, 1, 2, 3, 0, 1].map((step, i) => ({
    ...walking(step, DROP_X + (i + 1) * WALK_PX),
    props: BAG_ON_THE_FLOOR,
  })),
];

/**
 * The farewell (8.2): 35 frames (17.5 s), played once from the moment the pet leaves. The UI then
 * calls `finishDeparture`, and the egg phase starts with the bag on the same spot.
 */
export const FAREWELL_POSE: Animation = {
  name: 'pose.farewell',
  frames: [...STREET_SHOT, ...SHOP_SHOT, ...HOME_SHOT],
};

export const FAREWELL_ANIMATIONS: Animation[] = [FAREWELL_POSE];
export const FAREWELL_SCENERIES: Scenery[] = [STREET, SUPERMARKET];
