import type { Animation, PoseFrame } from '../animation';
import { PET_SCREEN_ORIGIN } from '../constants';
import type { Scenery, SceneryItem } from '../scenery';
import { defineSprite } from '../sprite';
import type { Sprite } from '../sprite';
import {
  SIDE_ARMS_WALK_1,
  SIDE_ARMS_WALK_2,
  SIDE_ARMS_WALK_3,
  SIDE_ARMS_WALK_4,
  SIDE_LEGS_WALK_1,
  SIDE_LEGS_WALK_2,
  SIDE_LEGS_WALK_3,
  SIDE_LEGS_WALK_4,
  SIDE_TRUNK,
} from './side';

// The walk (spec 5.6, agreed with the user for 5e): the pet walks to the right in side view,
// centered on the screen, while the park scrolls past. The cane goes along in the near hand.
// The park: a still ground (lawn, a beige path, lawn), trees, bushes, benches and a lamp post
// scrolling slowly behind the pet, and flowers, rocks and tufts scrolling twice as fast on the
// near lawn, below the feet (never over the pet). Scenery is never palette-swapped and never uses
// the body keys.
//
// Keys: k outline, l/L lawn and leaves (green, dark green), e path, n/N wood, G/g metal and rock,
// y lamp and flower hearts, r/m flowers, w a glint.

/** The still ground: a strip of lawn, the beige path the pet walks on, lawn in front. */
export const PARK_GROUND = defineSprite({
  name: 'scenery.park.ground',
  origin: [0, 0],
  rows: [
    'LLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLL', // 0
    'llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll',
    'llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll',
    'llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll',
    'llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll',
    'llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll', // 5
    'llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll',
    'llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll',
    'llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll',
    'llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll',
    'LLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLL', // 10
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
    'LLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLL',
    'llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll',
    'llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll',
    'llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll', // 25
    'llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll',
    'llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll',
    'llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll',
    'llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll',
    'llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll', // 30
    'llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll',
    'llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll',
    'llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll',
    'llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll',
    'llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll', // 35
    'llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll',
    'llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll',
    'llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll',
    'llllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllllll',
  ],
});

/** A round tree. */
export const PARK_TREE = defineSprite({
  name: 'scenery.park.tree',
  origin: [0, 0],
  rows: [
    '............k............', // 0
    '........kkkklkkkk........',
    '......kklllllllllkk......',
    '....kklllllllllllllkk....',
    '...klllllllllllllllllk...',
    '..klllllllllllllllllllk..', // 5
    '..kllllwllllllllllllllk..',
    '.klllllllllllllllllllllk.',
    '.klllllllllllllllllllllk.',
    '.klllllllllllllllllllllk.',
    '.kllllllllllllllllllllLk.', // 10
    'kllllllllllllllllllllLLLk',
    '.kllllllllllllllllllLLLk.',
    '.klllllllllllllllllLLLLk.',
    '.kllllllllllllllllLLLLLk.',
    '.klllllllllllllllLLLLLLk.', // 15
    '..kllllllllllllLLLLLLLk..',
    '..klllllllllllLLLLLLLLk..',
    '...klllllllllLLLLLLLLk...',
    '....kkllllllLLLLLLLkk....',
    '......kklllLLLLLLkk......', // 20
    '........kkkkLkkkk........',
    '..........kNkkk..........',
    '..........kNnnk..........',
    '..........kNnnk..........',
    '..........kNnnk..........', // 25
    '..........kNnnk..........',
    '..........kNnnk..........',
    '..........kNnnk..........',
    '..........kNnnk..........',
    '..........kNnnk..........', // 30
    '..........kNnnk..........',
    '..........kNnnk..........',
    '..........kNnnk..........',
    '..........kNnnk..........',
    '..........kNnnk..........', // 35
    '..........kNnnk..........',
    '..........kkkkk..........',
  ],
});

export const PARK_BUSH = defineSprite({
  name: 'scenery.park.bush',
  origin: [0, 0],
  rows: [
    '........k........',
    '....kkkkLkkkk....',
    '..kkllLLLLlLLkk..',
    '.kLLlLLLLLLLLLLk.',
    '.kLLLLLLLLLLLLLk.',
    'kLLLLLLLLLLLLLLLk',
    '.kLLLLLLLLLLLLLk.',
    '.kLLLLLLLLLLLLLk.',
    '..kkLLLLLLLLLkk..',
  ],
});

export const PARK_BENCH = defineSprite({
  name: 'scenery.park.bench',
  origin: [0, 0],
  rows: [
    '.kkkkkkkkkkkkkkkkkkkk.', // 0
    '.nnnnnnnnnnnnnnnnnnnn.',
    '.nnnnnnnnnnnnnnnnnnnn.',
    '.kkkkkkkkkkkkkkkkkkkk.',
    '..GG..............GG..',
    '..GG..............GG..', // 5
    'kkGGkkkkkkkkkkkkkkGGkk',
    'nnGGnnnnnnnnnnnnnnGGnn',
    'kkGGkkkkkkkkkkkkkkGGkk',
    '..GG..............GG..',
    '..GG..............GG..', // 10
    '..GG..............GG..',
  ],
});

/** A lamp post. */
export const PARK_LAMP = defineSprite({
  name: 'scenery.park.lamp',
  origin: [0, 0],
  rows: [
    '.kkkkk.', // 0
    'kyyyyyk',
    'kyyyyyk',
    '.kkkkk.',
    '..kGk..',
    '..kGk..', // 5
    '..kGk..',
    '..kGk..',
    '..kGk..',
    '..kGk..',
    '..kGk..', // 10
    '..kGk..',
    '..kGk..',
    '..kGk..',
    '..kGk..',
    '..kGk..', // 15
    '..kGk..',
    '..kGk..',
    '..kGk..',
    '..kGk..',
    '..kGk..', // 20
    '..kGk..',
    '..kGk..',
    '..kGk..',
    '..kGk..',
    '..kGk..', // 25
    '..kGk..',
    '..kGk..',
    '..kGk..',
    '..kGk..',
    '..kGk..', // 30
    '..kGk..',
    '.kkkkk.',
    '.kkkkk.',
  ],
});

/** Flowers, rocks and grass tufts on the near lawn. */
export const PARK_FLOWER_RED = defineSprite({
  name: 'scenery.park.flower.r',
  origin: [0, 0],
  rows: [
    '.r.',
    'ryr',
    '.r.',
    '.L.',
    'LL.',
    '.L.',
  ],
});

export const PARK_FLOWER_YELLOW = defineSprite({
  name: 'scenery.park.flower.y',
  origin: [0, 0],
  rows: [
    '.y.',
    'yyy',
    '.y.',
    '.L.',
    'LL.',
    '.L.',
  ],
});

export const PARK_FLOWER_PURPLE = defineSprite({
  name: 'scenery.park.flower.m',
  origin: [0, 0],
  rows: [
    '.m.',
    'mym',
    '.m.',
    '.L.',
    'LL.',
    '.L.',
  ],
});

export const PARK_ROCK = defineSprite({
  name: 'scenery.park.rock',
  origin: [0, 0],
  rows: [
    '..kkkk..',
    '.kggggk.',
    'kgggGGGk',
    'kgGGGGGk',
    'kkkkkkkk',
  ],
});

export const PARK_TUFT = defineSprite({
  name: 'scenery.park.tuft',
  origin: [0, 0],
  rows: [
    'L.L.L',
    '.LLL.',
    'LLLLL',
  ],
});

export const PARK_SPRITES = [
  PARK_GROUND,
  PARK_TREE,
  PARK_BUSH,
  PARK_BENCH,
  PARK_LAMP,
  PARK_FLOWER_RED,
  PARK_FLOWER_YELLOW,
  PARK_FLOWER_PURPLE,
  PARK_ROCK,
  PARK_TUFT,
];

// ---------- the park ----------

/** The lawn behind the path starts on this screen row; the pet walks on the path. */
const LAWN_Y = PET_SCREEN_ORIGIN[1] - 16;
/** Standing on the far lawn, its foot `depth` rows below the lawn's top edge. */
const standing = (sprite: Sprite, x: number, depth: number): SceneryItem => ({
  id: sprite.name,
  x,
  y: LAWN_Y + depth - sprite.height,
});
/** The back layers scroll 4 px per frame, the near lawn 8 px: both repeat every 320 px. */
const PARK_LOOP = 320;

export const PARK: Scenery = {
  name: 'park',
  layers: [
    { depth: 'back', items: [{ id: PARK_GROUND.name, x: 0, y: LAWN_Y }] },
    {
      depth: 'back',
      pxPerFrame: 4,
      loopWidth: PARK_LOOP,
      items: [
        standing(PARK_TREE, 4, 8),
        standing(PARK_BUSH, 40, 8),
        standing(PARK_BENCH, 70, 8),
        standing(PARK_TREE, 112, 6),
        standing(PARK_LAMP, 152, 8),
        standing(PARK_BUSH, 176, 7),
        standing(PARK_TREE, 204, 7),
        standing(PARK_BUSH, 236, 8),
        standing(PARK_BENCH, 262, 8),
        standing(PARK_TREE, 290, 5),
      ],
    },
    {
      // The near lawn, below the pet's feet (screen rows 129 and down).
      depth: 'front',
      pxPerFrame: 8,
      loopWidth: PARK_LOOP,
      items: [
        { id: PARK_FLOWER_RED.name, x: 10, y: 130 },
        { id: PARK_FLOWER_YELLOW.name, x: 16, y: 133 },
        { id: PARK_TUFT.name, x: 38, y: 137 },
        { id: PARK_ROCK.name, x: 62, y: 131 },
        { id: PARK_FLOWER_PURPLE.name, x: 92, y: 134 },
        { id: PARK_TUFT.name, x: 112, y: 129 },
        { id: PARK_FLOWER_RED.name, x: 140, y: 136 },
        { id: PARK_ROCK.name, x: 160, y: 138 },
        { id: PARK_FLOWER_YELLOW.name, x: 182, y: 130 },
        { id: PARK_FLOWER_PURPLE.name, x: 187, y: 133 },
        { id: PARK_TUFT.name, x: 214, y: 135 },
        { id: PARK_ROCK.name, x: 240, y: 130 },
        { id: PARK_FLOWER_RED.name, x: 262, y: 133 },
        { id: PARK_FLOWER_PURPLE.name, x: 268, y: 137 },
        { id: PARK_TUFT.name, x: 296, y: 131 },
      ],
    },
  ],
};

// ---------- the walk ----------

const LEGS_WALK = [SIDE_LEGS_WALK_1, SIDE_LEGS_WALK_2, SIDE_LEGS_WALK_3, SIDE_LEGS_WALK_4] as const;
const ARMS_WALK = [SIDE_ARMS_WALK_1, SIDE_ARMS_WALK_2, SIDE_ARMS_WALK_3, SIDE_ARMS_WALK_4] as const;

/**
 * Step `step` (0-3) of the side-view walk cycle: the legs and the near arm swing, and the body
 * sinks 1 px on the steps where the legs are apart (0 and 2). Also the treadmill's steps.
 */
export function walkStep(step: number, eyes: PoseFrame['eyes'] = 'open'): PoseFrame {
  const bob: [number, number] = [0, step % 2 === 0 ? 1 : 0];
  return {
    view: 'side',
    body: [{ id: LEGS_WALK[step]!.name }, { id: SIDE_TRUNK.name, offset: bob }, { id: ARMS_WALK[step]!.name, offset: bob }],
    eyes,
  };
}

/** 8 frames (4 s), looped for the whole walk: the 4-step cycle twice, a blink on frame 5. */
export const WALK_POSE: Animation = {
  name: 'pose.walk',
  scenery: PARK.name,
  frames: [0, 1, 2, 3, 0, 1, 2, 3].map((step, i) => walkStep(step, i === 5 ? 'closed' : 'open')),
};

export const WALK_ANIMATIONS: Animation[] = [WALK_POSE];
