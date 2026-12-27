import { FOOD } from '../../sim/constants';
import type { Animation, BodyPart, PoseFrame, PropPart } from '../animation';
import { FRAME_MS } from '../constants';
import { defineSprite } from '../sprite';
import type { Point, Sprite } from '../sprite';
import { ARMS, LEGS, TRUNK } from './gnocchi';

// Eating and drinking (spec 5.3, agreed with the user for 5d). Front view, no table.
// - Meals (burger, cake, salad): the food held in both hands, raised to just under the mouth for
//   a bite with the mouth open, then lowered and chewed; it loses a stage at some bites, the last
//   bite ends the meal, then 2 s with free hands and crumbs falling. The salad is a bowl in the
//   left hand and a fork in the right, which carries a leaf up.
// - Drinks: the mug in the left hand at the side, steaming, raised for two sips (the right hand
//   keeps the cane); the glass in both hands, the water level dropping at each sip.
// - Ketchup: the bottle upside down over the head in both hands (the arms on the front layer, over
//   every head accessory), two squeezes into the open mouth with the eyes screwed shut, a shiver.
// Nothing covers the eyes or the mouth: the food stops just below the open mouth. The cane is put
// aside while the right hand is busy. Props are never palette-swapped and never use the body keys.
//
// Keys: k outline, w white, o bun, l/L lettuce, n patty and potato skin, N potato spots, r/R red (cherry, ketchup), p pink,
// e sponge, y potato inside, c light blue (water, bowl), G grey (fork), g steam.

/** Both hands in front, low: holding food or a glass between bites. */
export const ARMS_HOLD = defineSprite({
  name: 'gnocchi.arms.hold',
  origin: [16, 31],
  anchors: { handL: [9, 25], handR: [22, 25] },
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
    '.......k................k.......',
    '........k..............k........',
    '.........kk..........kk.........',
    '........kwwk........kwwk........', // 25
    '........kwwk........kwwk........',
    '.........kk..........kk.........',
    '................................',
    '................................',
    '................................', // 30
    '................................',
  ],
});

/** Both hands in front, low: holding food or a glass between bites. Fit. */
export const ARMS_HOLD_FIT = defineSprite({
  name: 'gnocchi.arms.hold.fit',
  origin: [16, 31],
  anchors: { handL: [9, 25], handR: [22, 25] },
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
    '.....kk..................kk.....', // 20
    '.....kkk................kkk.....',
    '......kk................kk......',
    '.......kk..............kk.......',
    '.........kk..........kk.........',
    '........kwwk........kwwk........', // 25
    '........kwwk........kwwk........',
    '.........kk..........kk.........',
    '................................',
    '................................',
    '................................', // 30
    '................................',
  ],
});

/** Both hands raised to just under the mouth: a bite, a sip. */
export const ARMS_RAISE = defineSprite({
  name: 'gnocchi.arms.raise',
  origin: [16, 31],
  anchors: { handL: [9, 23], handR: [22, 23] },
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
    '........kwwk........kwwk........',
    '........kwwk........kwwk........',
    '.........kk..........kk.........', // 25
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 30
    '................................',
  ],
});

/** Both hands raised to just under the mouth: a bite, a sip. Fit. */
export const ARMS_RAISE_FIT = defineSprite({
  name: 'gnocchi.arms.raise.fit',
  origin: [16, 31],
  anchors: { handL: [9, 23], handR: [22, 23] },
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
    '.....kk..................kk.....', // 20
    '.....kkk................kkk.....',
    '.......kkkk..........kkkk.......',
    '........kwwk........kwwk........',
    '........kwwk........kwwk........',
    '.........kk..........kk.........', // 25
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 30
    '................................',
  ],
});

/** The bowl low in the left hand, the fork raised in the right. */
export const ARMS_FORK = defineSprite({
  name: 'gnocchi.arms.fork',
  origin: [16, 31],
  anchors: { handL: [9, 25], handR: [22, 23] },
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
    '.......k.............kkk........',
    '........k...........kwwk........',
    '.........kk.........kwwk........',
    '........kwwk.........kk.........', // 25
    '........kwwk....................',
    '.........kk.....................',
    '................................',
    '................................',
    '................................', // 30
    '................................',
  ],
});

/** The bowl low in the left hand, the fork raised in the right. Fit. */
export const ARMS_FORK_FIT = defineSprite({
  name: 'gnocchi.arms.fork.fit',
  origin: [16, 31],
  anchors: { handL: [9, 25], handR: [22, 23] },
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
    '.....kk..................kk.....', // 20
    '.....kkk................kkk.....',
    '......kk.............kkkk.......',
    '.......kk...........kwwk........',
    '.........kk.........kwwk........',
    '........kwwk.........kk.........', // 25
    '........kwwk....................',
    '.........kk.....................',
    '................................',
    '................................',
    '................................', // 30
    '................................',
  ],
});

/** The left hand raised to just under the mouth (the mug), the right one down (the cane stays). */
export const ARMS_SIP = defineSprite({
  name: 'gnocchi.arms.sip',
  origin: [16, 31],
  anchors: { handL: [9, 23], handR: [30, 21] },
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
    '...........................k....',
    '............................k...',
    '......k......................kk.', // 20
    '.......k....................kwwk',
    '........kkk.................kwwk',
    '........kwwk.................kk.',
    '........kwwk....................',
    '.........kk.....................', // 25
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 30
    '................................',
  ],
});

/** The left hand raised to just under the mouth (the mug), the right one down (the cane stays). Fit. */
export const ARMS_SIP_FIT = defineSprite({
  name: 'gnocchi.arms.sip.fit',
  origin: [16, 31],
  anchors: { handL: [9, 23], handR: [30, 21] },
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
    '...........................k....',
    '...........................kk...',
    '............................kk..',
    '.....kk......................kk.', // 20
    '.....kkk....................kwwk',
    '.......kkkk.................kwwk',
    '........kwwk.................kk.',
    '........kwwk....................',
    '.........kk.....................', // 25
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 30
    '................................',
  ],
});

/** Both hands over the head, holding the ketchup bottle upside down above the mouth. Drawn on the front layer. */
export const ARMS_OVERHEAD = defineSprite({
  name: 'gnocchi.arms.overhead',
  origin: [16, 31],
  anchors: { handL: [10, 9], handR: [21, 9] },
  rows: [
    '................................', // 0
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 5
    '................................',
    '................................',
    '..........kk........kk..........',
    '.........kwwk......kwwk.........',
    '.........kwwk......kwwk.........', // 10
    '........k.kk........kk.k........',
    '.......k................k.......',
    '......k..................k......',
    '.....k....................k.....',
    '.....k....................k.....', // 15
    '....k......................k....',
    '....k......................k....',
    '................................',
    '................................',
    '................................', // 20
    '................................',
    '................................',
    '................................',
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

/** Both hands over the head, holding the ketchup bottle upside down above the mouth. Drawn on the front layer. Fit. */
export const ARMS_OVERHEAD_FIT = defineSprite({
  name: 'gnocchi.arms.overhead.fit',
  origin: [16, 31],
  anchors: { handL: [10, 9], handR: [21, 9] },
  rows: [
    '................................', // 0
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 5
    '................................',
    '................................',
    '..........kk........kk..........',
    '.........kwwk......kwwk.........',
    '.........kwwk......kwwk.........', // 10
    '.......kk.kk........kk.kk.......',
    '......kk................kk......',
    '.....kk..................kk.....',
    '....kk....................kk....',
    '...kkk....................kkk...', // 15
    '...kk......................kk...',
    '...kk......................kk...',
    '................................',
    '................................',
    '................................', // 20
    '................................',
    '................................',
    '................................',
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

/** The burger, whole. */
export const BURGER = defineSprite({
  name: 'prop.burger.full',
  origin: [0, 0],
  rows: [
    '.kkkkkk.',
    'kowoowok',
    'kooooook',
    'kllllllk',
    'knnnnnnk',
    'kooooook',
    '.kkkkkk.',
  ],
});

/** The burger after a first bite. */
export const BURGER_EATEN_1 = defineSprite({
  name: 'prop.burger.eaten.1',
  origin: [0, 0],
  rows: [
    '.kkkk...',
    'kowok...',
    'kooook..',
    'klllllkk',
    'knnnnnnk',
    'kooooook',
    '.kkkkkk.',
  ],
});

/** The burger after more bites. */
export const BURGER_EATEN_2 = defineSprite({
  name: 'prop.burger.eaten.2',
  origin: [0, 0],
  rows: [
    '........',
    'k.......',
    'kk......',
    'klkkkkkk',
    'knnnnnnk',
    'kooooook',
    '.kkkkkk.',
  ],
});

/** The burger after most of. */
export const BURGER_EATEN_3 = defineSprite({
  name: 'prop.burger.eaten.3',
  origin: [0, 0],
  rows: [
    '........',
    '........',
    '........',
    '...k....',
    'kkkk....',
    'koookk.k',
    '.kkkkkk.',
  ],
});

export const BURGER_CRUMBS_1 = defineSprite({
  name: 'prop.burger.crumbs.1',
  origin: [1, 0],
  rows: [
    'o..',
    '...',
    '..o',
  ],
});

export const BURGER_CRUMBS_2 = defineSprite({
  name: 'prop.burger.crumbs.2',
  origin: [1, 0],
  rows: [
    '....',
    '.o..',
    '....',
    'o..o',
  ],
});

/** The slice of cake, whole. */
export const CAKE = defineSprite({
  name: 'prop.cake.full',
  origin: [0, 0],
  rows: [
    '...kk...',
    '..krrk..',
    'kkkrrkkk',
    'kwpwwpwk',
    'keeeeeek',
    'kppppppk',
    'keeeeeek',
    'kkkkkkkk',
  ],
});

/** The slice of cake after a first bite. */
export const CAKE_EATEN_1 = defineSprite({
  name: 'prop.cake.eaten.1',
  origin: [0, 0],
  rows: [
    '...kk...',
    '..krk...',
    'kkkrrk..',
    'kwpwwpkk',
    'keeeeeek',
    'kppppppk',
    'keeeeeek',
    'kkkkkkkk',
  ],
});

/** The slice of cake after more bites. */
export const CAKE_EATEN_2 = defineSprite({
  name: 'prop.cake.eaten.2',
  origin: [0, 0],
  rows: [
    '........',
    '........',
    'kk......',
    'kwkkkkkk',
    'keeeeeek',
    'kppppppk',
    'keeeeeek',
    'kkkkkkkk',
  ],
});

/** The slice of cake after most of. */
export const CAKE_EATEN_3 = defineSprite({
  name: 'prop.cake.eaten.3',
  origin: [0, 0],
  rows: [
    '........',
    '........',
    '........',
    '...k....',
    'kkkk....',
    'kpppkk.k',
    'keeeeekk',
    'kkkkkkkk',
  ],
});

export const CAKE_CRUMBS_1 = defineSprite({
  name: 'prop.cake.crumbs.1',
  origin: [1, 0],
  rows: [
    'e..',
    '...',
    '..e',
  ],
});

export const CAKE_CRUMBS_2 = defineSprite({
  name: 'prop.cake.crumbs.2',
  origin: [1, 0],
  rows: [
    '....',
    '.e..',
    '....',
    'e..e',
  ],
});

/** The boiled potato, whole: small and round, light brown with a few darker spots. */
export const POTATO = defineSprite({
  name: 'prop.potato.full',
  origin: [0, 0],
  rows: [
    '..kkkk..',
    '.knnNnk.',
    'knNnnnnk',
    'knnnnNnk',
    '.knnnnk.',
    '..kkkk..',
  ],
});

/** The potato after a first bite, its pale yellow inside showing. */
export const POTATO_EATEN_1 = defineSprite({
  name: 'prop.potato.eaten.1',
  origin: [0, 0],
  rows: [
    '..kkk...',
    '.knyk...',
    'knNyyk..',
    'knnnyykk',
    '.knnnnk.',
    '..kkkk..',
  ],
});

/** The potato after a second bite: the last piece. */
export const POTATO_EATEN_2 = defineSprite({
  name: 'prop.potato.eaten.2',
  origin: [0, 0],
  rows: [
    '........',
    '........',
    'kkkk....',
    'kyyykkkk',
    '.knyyyk.',
    '..kkkk..',
  ],
});

export const POTATO_CRUMBS_1 = defineSprite({
  name: 'prop.potato.crumbs.1',
  origin: [1, 0],
  rows: [
    'y..',
    '...',
    '..y',
  ],
});

export const POTATO_CRUMBS_2 = defineSprite({
  name: 'prop.potato.crumbs.2',
  origin: [1, 0],
  rows: [
    '....',
    '.y..',
    '....',
    'y..y',
  ],
});

/** The salad bowl, whole. */
export const SALAD = defineSprite({
  name: 'prop.salad.full',
  origin: [0, 0],
  rows: [
    '..l.L.l.l.',
    '.lLlrlLlL.',
    'lLllLlrlLl',
    'kkkkkkkkkk',
    'kcccccccck',
    '.kcccccck.',
    '..kkkkkk..',
  ],
});

/** The salad bowl after a first bite. */
export const SALAD_EATEN_1 = defineSprite({
  name: 'prop.salad.eaten.1',
  origin: [0, 0],
  rows: [
    '..........',
    '...l.L.l..',
    '.lLlrlLlL.',
    'kkkkkkkkkk',
    'kcccccccck',
    '.kcccccck.',
    '..kkkkkk..',
  ],
});

/** The salad bowl after more bites. */
export const SALAD_EATEN_2 = defineSprite({
  name: 'prop.salad.eaten.2',
  origin: [0, 0],
  rows: [
    '..........',
    '..........',
    '..lLl.rL..',
    'kkkkkkkkkk',
    'kcccccccck',
    '.kcccccck.',
    '..kkkkkk..',
  ],
});

/** The salad bowl after most of. */
export const SALAD_EATEN_3 = defineSprite({
  name: 'prop.salad.eaten.3',
  origin: [0, 0],
  rows: [
    '..........',
    '..........',
    '..........',
    'kkkkkkkkkk',
    'kcccccccck',
    '.kcccccck.',
    '..kkkkkk..',
  ],
});

export const SALAD_CRUMBS_1 = defineSprite({
  name: 'prop.salad.crumbs.1',
  origin: [1, 0],
  rows: [
    'l..',
    '...',
    '..l',
  ],
});

export const SALAD_CRUMBS_2 = defineSprite({
  name: 'prop.salad.crumbs.2',
  origin: [1, 0],
  rows: [
    '....',
    '.l..',
    '....',
    'l..l',
  ],
});

/** The fork in the right hand, tines in the bowl. */
export const FORK = defineSprite({
  name: 'prop.salad.fork',
  origin: [3, 4],
  rows: [
    'G.G.',
    'GGG.',
    '.G..',
    '..G.',
    '...G',
  ],
});

/** The fork raised to the mouth, a leaf on it. */
export const FORK_RAISED = defineSprite({
  name: 'prop.salad.forkRaised',
  origin: [3, 5],
  rows: [
    '.l..',
    'lLl.',
    'GGG.',
    '.G..',
    '..G.',
    '...G',
  ],
});

/** The glass of water, full, half, empty. */
export const GLASS_FULL = defineSprite({
  name: 'prop.water.full',
  origin: [0, 0],
  rows: [
    'k......k',
    'kwccccck',
    'kwccccck',
    'kwccccck',
    'kwccccck',
    '.kcccck.',
    '.kkkkkk.',
  ],
});

export const GLASS_HALF = defineSprite({
  name: 'prop.water.half',
  origin: [0, 0],
  rows: [
    'k......k',
    'kwwwwwwk',
    'kwwwwwwk',
    'kwccccck',
    'kwccccck',
    '.kcccck.',
    '.kkkkkk.',
  ],
});

export const GLASS_EMPTY = defineSprite({
  name: 'prop.water.empty',
  origin: [0, 0],
  rows: [
    'k......k',
    'kwwwwwwk',
    'kwwwwwwk',
    'kwwwwwwk',
    'kwwwwwwk',
    '.kcccck.',
    '.kkkkkk.',
  ],
});

/** The mug held at the side by its handle (on the right, toward the hand). */
export const MUG = defineSprite({
  name: 'prop.coffee.mug',
  origin: [8, 3],
  rows: [
    'kkkkkkk..',
    'knnnnnkkk',
    'kwwwwwk.k',
    'kwwwwwk.k',
    'kwwwwwkkk',
    '.kwwwk...',
    '..kkk....',
  ],
});

/** The mug raised under the mouth, its handle toward the hand on the left. */
export const MUG_RAISED = defineSprite({
  name: 'prop.coffee.mugRaised',
  origin: [0, 3],
  rows: [
    '..kkkkkkk',
    'kkknnnnnk',
    'k.kwwwwwk',
    'k.kwwwwwk',
    'kkkwwwwwk',
    '...kwwwk.',
    '....kkk..',
  ],
});

/** Two wisps of steam rising from the mug, waving over three frames. Origin: centered on the cup. */
export const STEAM_1 = defineSprite({
  name: 'prop.coffee.steam.1',
  origin: [2, 3],
  rows: [
    '.g.g.',
    '..g.g',
    '.g.g.',
    'g.g..',
  ],
});

export const STEAM_2 = defineSprite({
  name: 'prop.coffee.steam.2',
  origin: [2, 3],
  rows: [
    '..g.g',
    '.g.g.',
    'g.g..',
    '.g.g.',
  ],
});

export const STEAM_3 = defineSprite({
  name: 'prop.coffee.steam.3',
  origin: [2, 3],
  rows: [
    '.g.g.',
    'g.g..',
    '.g.g.',
    '..g.g',
  ],
});

/** The ketchup bottle, upside down, nozzle at the bottom. */
export const KETCHUP = defineSprite({
  name: 'prop.ketchup.bottle',
  origin: [0, 0],
  rows: [
    'kkkkkk', // 0
    'krrrrk',
    'krwwrk',
    'krwlrk',
    'krwwrk',
    'krrrrk', // 5
    'krrrrk',
    '.kRRk.',
    '.kwwk.',
    '..kk..',
  ],
});

/** Squeezed: pinched in the middle. */
export const KETCHUP_SQUEEZED = defineSprite({
  name: 'prop.ketchup.squeezed',
  origin: [0, 0],
  rows: [
    'kkkkkk', // 0
    'krrrrk',
    'krwwrk',
    '.kwlk.',
    '.kwwk.',
    'krrrrk', // 5
    'krrrrk',
    '.kRRk.',
    '.kwwk.',
    '..kk..',
  ],
});

/** A drop between the nozzle and the mouth. */
export const KETCHUP_DROP = defineSprite({
  name: 'prop.ketchup.drop',
  origin: [0, 0],
  rows: [
    'r',
  ],
});

export const FOOD_SPRITES = [
  ARMS_HOLD,
  ARMS_HOLD_FIT,
  ARMS_RAISE,
  ARMS_RAISE_FIT,
  ARMS_FORK,
  ARMS_FORK_FIT,
  ARMS_SIP,
  ARMS_SIP_FIT,
  ARMS_OVERHEAD,
  ARMS_OVERHEAD_FIT,
  BURGER,
  BURGER_EATEN_1,
  BURGER_EATEN_2,
  BURGER_EATEN_3,
  BURGER_CRUMBS_1,
  BURGER_CRUMBS_2,
  CAKE,
  CAKE_EATEN_1,
  CAKE_EATEN_2,
  CAKE_EATEN_3,
  CAKE_CRUMBS_1,
  CAKE_CRUMBS_2,
  POTATO,
  POTATO_EATEN_1,
  POTATO_EATEN_2,
  POTATO_CRUMBS_1,
  POTATO_CRUMBS_2,
  SALAD,
  SALAD_EATEN_1,
  SALAD_EATEN_2,
  SALAD_EATEN_3,
  SALAD_CRUMBS_1,
  SALAD_CRUMBS_2,
  FORK,
  FORK_RAISED,
  GLASS_FULL,
  GLASS_HALF,
  GLASS_EMPTY,
  MUG,
  MUG_RAISED,
  STEAM_1,
  STEAM_2,
  STEAM_3,
  KETCHUP,
  KETCHUP_SQUEEZED,
  KETCHUP_DROP,
];

// ---------- poses ----------

/** Legs, then the trunk and arms sunk by `sink` px (the chewing bob, like the idle bob). */
const body = (arms: Sprite, sink = 0): BodyPart[] => [
  { id: LEGS.name },
  { id: TRUNK.name, offset: [0, sink] },
  { id: arms.name, offset: [0, sink] },
];

/** A two-handed prop sits between the hands: 3 px right of the left hand's white, 2 px above it. */
const HELD: Point = [3, -2];
export const held = (s: Sprite): PropPart[] => [{ layer: 'propFront', id: s.name, anchor: 'handL', offset: HELD }];
const frames = (durationMs: number) => durationMs / FRAME_MS;

/** Crumbs fall below the mouth once the meal is eaten. */
const CRUMBS_OFFSET: Point = [0, 3];

interface Meal {
  /** The food, whole then eaten stage by stage. */
  food: readonly Sprite[];
  durationMs: number;
  crumbs: readonly [Sprite, Sprite];
  /** The props holding this stage of the food, at the mouth or lowered. */
  props: (food: Sprite, raised: boolean) => PropPart[];
  arms: (raised: boolean) => Sprite;
}

/**
 * A meal: bites of 4 frames (2 s): raised to the mouth with the mouth open, then lowered and
 * chewed (down, sunk, up). After bite i the food is at stage floor(i × stages / bites), so the
 * last bite finishes it. Then 4 frames with free hands: crumbs fall, and the cane comes back.
 */
export function meal({ food, durationMs, crumbs, props, arms }: Meal): PoseFrame[] {
  const bites = (frames(durationMs) - 4) / 4;
  const stageAfter = (bite: number) => Math.floor((bite * food.length) / bites);
  const holding = (stage: number, raised: boolean, sink: number): PoseFrame => {
    const eaten = stage >= food.length;
    return {
      body: body(eaten && !raised ? ARMS_HOLD : arms(raised), sink),
      eyes: 'open',
      ...(raised ? { mouth: 'open' as const } : {}),
      hides: ['cane'],
      props: eaten ? [] : props(food[stage]!, raised),
    };
  };
  const out: PoseFrame[] = [];
  for (let bite = 1; bite <= bites; bite++) {
    const before = stageAfter(bite - 1);
    const after = stageAfter(bite);
    out.push(holding(before, true, 0), holding(after, false, 0), holding(after, false, 1), holding(after, false, 0));
  }
  const done = (crumb: Sprite | null, sink: number): PoseFrame => ({
    body: body(ARMS, sink),
    eyes: 'open',
    props: crumb ? [{ layer: 'propFront', id: crumb.name, anchor: 'mouth', offset: CRUMBS_OFFSET }] : [],
  });
  out.push(done(crumbs[0], 0), done(crumbs[1], 1), done(null, 0), done(null, 1));
  return out;
}

export const twoHands = (raised: boolean) => (raised ? ARMS_RAISE : ARMS_HOLD);

export const BURGER_POSE: Animation = {
  name: 'pose.burger',
  timedToAction: true,
  frames: meal({
    food: [BURGER, BURGER_EATEN_1, BURGER_EATEN_2, BURGER_EATEN_3],
    durationMs: FOOD.burger.durationMs,
    crumbs: [BURGER_CRUMBS_1, BURGER_CRUMBS_2],
    props: held,
    arms: twoHands,
  }),
};

export const CAKE_POSE: Animation = {
  name: 'pose.cake',
  timedToAction: true,
  frames: meal({
    food: [CAKE, CAKE_EATEN_1, CAKE_EATEN_2, CAKE_EATEN_3],
    durationMs: FOOD.cake.durationMs,
    crumbs: [CAKE_CRUMBS_1, CAKE_CRUMBS_2],
    props: held,
    arms: twoHands,
  }),
};

/** The potato: 8 s, so 3 bites, each taking a stage (whole, two eaten stages, then gone). */
export const POTATO_POSE: Animation = {
  name: 'pose.potato',
  timedToAction: true,
  frames: meal({
    food: [POTATO, POTATO_EATEN_1, POTATO_EATEN_2],
    durationMs: FOOD.potato.durationMs,
    crumbs: [POTATO_CRUMBS_1, POTATO_CRUMBS_2],
    props: held,
    arms: twoHands,
  }),
};

/** The bowl sits on the left hand; the fork rests in it, or comes up to the mouth with a leaf. */
export const BOWL_OFFSET: Point = [2, -2];
export const FORK_OFFSET: Point = [-1, 1];
export const FORK_RAISED_OFFSET: Point = [-1, -1];

export const SALAD_POSE: Animation = {
  name: 'pose.salad',
  timedToAction: true,
  frames: meal({
    food: [SALAD, SALAD_EATEN_1, SALAD_EATEN_2, SALAD_EATEN_3],
    durationMs: FOOD.salad.durationMs,
    crumbs: [SALAD_CRUMBS_1, SALAD_CRUMBS_2],
    props: (bowl, raised) => [
      { layer: 'propFront', id: bowl.name, anchor: 'handL', offset: BOWL_OFFSET },
      raised
        ? { layer: 'propFront', id: FORK_RAISED.name, anchor: 'handR', offset: FORK_RAISED_OFFSET }
        : { layer: 'propFront', id: FORK.name, anchor: 'handR', offset: FORK_OFFSET },
    ],
    arms: (raised) => (raised ? ARMS_FORK : ARMS_HOLD),
  }),
};

/**
 * Two sips in 10 frames (5 s): rest, rest, sip with the mouth open, sip (the drink goes down),
 * rest, rest, sip open, sip, rest, rest. `rest` gets the step of its little loop (0, 1, 2).
 */
function sips(
  levels: readonly [Sprite, Sprite, Sprite],
  rest: (level: Sprite, step: number) => PoseFrame,
  sip: (level: Sprite, open: boolean) => PoseFrame,
): PoseFrame[] {
  const [full, half, empty] = levels;
  return [
    rest(full, 0),
    rest(full, 1),
    sip(full, true),
    sip(half, false),
    rest(half, 2),
    rest(half, 0),
    sip(half, true),
    sip(empty, false),
    rest(empty, 1),
    rest(empty, 2),
  ];
}

export const WATER_POSE: Animation = {
  name: 'pose.water',
  timedToAction: true,
  frames: sips(
    [GLASS_FULL, GLASS_HALF, GLASS_EMPTY],
    (glass, step) => ({ body: body(ARMS_HOLD, step === 1 ? 1 : 0), eyes: 'open', hides: ['cane'], props: held(glass) }),
    (glass, open) => ({
      body: body(ARMS_RAISE),
      eyes: 'open',
      ...(open ? { mouth: 'open' as const } : {}),
      hides: ['cane'],
      props: held(glass),
    }),
  ),
};

/** The mug hangs from the left hand by its handle, its steam rising above the middle of the cup. */
const MUG_OFFSET: Point = [-2, 0];
const STEAM_OFFSET: Point = [-7, -4];
/** Raised, the mug sits right of the left hand, its rim just under the open mouth. */
const MUG_RAISED_OFFSET: Point = [2, 1];
const STEAM = [STEAM_1, STEAM_2, STEAM_3] as const;

export const COFFEE_POSE: Animation = {
  name: 'pose.coffee',
  timedToAction: true,
  frames: sips(
    [MUG, MUG, MUG],
    (_mug, step) => ({
      body: body(ARMS, step === 1 ? 1 : 0),
      eyes: 'open',
      props: [
        { layer: 'propFront', id: MUG.name, anchor: 'handL', offset: MUG_OFFSET },
        { layer: 'propFront', id: STEAM[step]!.name, anchor: 'handL', offset: STEAM_OFFSET },
      ],
    }),
    (_mug, open) => ({
      body: body(ARMS_SIP),
      eyes: 'open',
      ...(open ? { mouth: 'open' as const } : {}),
      props: [{ layer: 'propFront', id: MUG_RAISED.name, anchor: 'handL', offset: MUG_RAISED_OFFSET }],
    }),
  ),
};

/** The bottle hangs between the raised hands, its nozzle just above the mouth. */
const BOTTLE_OFFSET: Point = [3, -2];
const DROP_OFFSET: Point = [0, -1];

/**
 * Holding the bottle over the head, or squeezing it: the eyes screwed shut (they hide the dark
 * circles, which would cover the squint), the mouth open, and a drop when `drop`. `shiver` moves
 * the pet 1 px sideways.
 */
const ketchup = (squeeze: boolean, drop: boolean, shiver = 0): PoseFrame => ({
  body: [{ id: LEGS.name }, { id: TRUNK.name }, { id: ARMS_OVERHEAD.name, front: true }],
  eyes: squeeze ? 'squint' : 'open',
  ...(squeeze ? { mouth: 'open' as const } : {}),
  offset: [shiver, 0],
  hides: squeeze ? ['cane', 'darkCircles'] : ['cane'],
  props: [
    { layer: 'propFront', id: (squeeze ? KETCHUP_SQUEEZED : KETCHUP).name, anchor: 'handL', offset: BOTTLE_OFFSET },
    ...(drop ? [{ layer: 'propFront' as const, id: KETCHUP_DROP.name, anchor: 'mouth' as const, offset: DROP_OFFSET }] : []),
  ],
});

/** 10 frames (5 s): two squeezes of 1 s, then a shiver. */
export const KETCHUP_POSE: Animation = {
  name: 'pose.ketchup',
  timedToAction: true,
  frames: [
    ketchup(false, false),
    ketchup(true, true),
    ketchup(true, true),
    ketchup(false, false),
    ketchup(true, true),
    ketchup(true, true),
    ketchup(false, false),
    ketchup(true, false, -1),
    ketchup(true, false, 1),
    ketchup(false, false),
  ],
};

export const FOOD_ANIMATIONS: Animation[] = [
  BURGER_POSE,
  CAKE_POSE,
  SALAD_POSE,
  POTATO_POSE,
  COFFEE_POSE,
  WATER_POSE,
  KETCHUP_POSE,
];
