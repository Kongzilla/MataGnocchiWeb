import type { Animation, PoseFrame, PropPart } from '../animation';
import { defineSprite } from '../sprite';
import type { Sprite } from '../sprite';
import { ARMS, LEGS, TRUNK } from './gnocchi';
import { ARMS_TOSS, SPARKLES_1, SPARKLES_2 } from './vitamins';

// The perfume (spec 5.5; the bottle of draft B with the droplets of draft A, the user's choice): the pet raises
// a pink bottle with a squeeze bulb in its left hand, sprays twice over its head with its eyes closed, the droplets
// fall around it, and it hops with the vitamins' sparkles. Played once: the 10 frames last the 5 s of the action
// (`timedToAction`). The right hand keeps the cane. Nothing covers the eyes or the mouth.
//
// Keys: k outline, w white, p/R pink (light, dark), t gold, v violet, c light blue.

/** The bulb at the left, the nozzle at the right. Origin: under the bottle, in the hand. */
export const BOTTLE = defineSprite({
  name: 'prop.perfume.bottle',
  origin: [7, 10],
  rows: [
    '.kkk........', // 0
    'kppRk..kkk..',
    'kpRRkkktttkk',
    '.kkk...kkkk.',
    '........kk..',
    '......kkkkk.', // 5
    '.....kpwpppk',
    '....kpwppppk',
    '....kpppppRk',
    '.....kppRRk.',
    '......kkkk..', // 10
  ],
});

/** The first spray. The droplets have their origin on the head top. */
export const MIST_1 = defineSprite({
  name: 'prop.perfume.mist.1',
  origin: [10, 10],
  rows: [
    '.....v.....', // 0
    '........vv.',
    '..c.....vv.',
    '.....cc....',
    'v....cc..c.',
    '..vv.......', // 5
    '..vv.......',
    '......v....',
    '...........',
    '...........',
    '...........', // 10
  ],
});

/** It spreads over the head. */
export const MIST_2 = defineSprite({
  name: 'prop.perfume.mist.2',
  origin: [11, 13],
  rows: [
    '...........v...............', // 0
    '...........................',
    '.......vv.......vv.........',
    '.......vv.......vv.........',
    '...c.......vv........cc....',
    '...........vv........cc....', // 5
    '........c.........v........',
    '.v............cc...........',
    '....vv........cc...........',
    '....vv.................v...',
    '...........................', // 10
    'v..........................',
    '...........................',
    '.........................cc',
    '.........................cc',
  ],
});

/** It falls around the pet. */
export const MIST_3 = defineSprite({
  name: 'prop.perfume.mist.3',
  origin: [18, 11],
  rows: [
    '....................cc.............', // 0
    '.............vv.....cc......v......',
    '.............vv....................',
    '........................vv.........',
    '.........c.......v......vv.........',
    '...................................', // 5
    '..............................cc...',
    '..............................cc...',
    '...................................',
    '....vv.............................',
    '....vv.............................', // 10
    '.................................v.',
    '...................................',
    '...................................',
    'cc.................................',
    'cc.................................', // 15
    '................................vv.',
    '................................vv.',
    '...................................',
    '....vv.............................',
    '....vv.............................', // 20
    '...................................',
    '..................................c',
    'v..................................',
    '...................................',
    '...................................', // 25
    '...................................',
    '..v................................',
    '.................................vv',
    '.................................vv',
  ],
});

/** The last droplets, near the ground. */
export const MIST_4 = defineSprite({
  name: 'prop.perfume.mist.4',
  origin: [21, 8],
  rows: [
    '...............v...........v..............', // 0
    '..........................................',
    '..........................................',
    '..........................................',
    '..........................................',
    '..........................................', // 5
    '..........................................',
    '..........................................',
    '..........................................',
    '..........................................',
    '..........................................', // 10
    '..........................................',
    '..........................................',
    '..........................................',
    '...vv................................cc...',
    '...vv................................cc...', // 15
    '..........................................',
    '..........................................',
    '..........................................',
    '..........................................',
    'c.......................................vv', // 20
    '........................................vv',
    '..........................................',
    '..........................................',
    '..........................................',
    '......vv..................................', // 25
    '......vv............................v.....',
    '..........................................',
    '..........................................',
    '..v....................................cc.',
    '.......................................cc.', // 30
  ],
});

export const PERFUME_SPRITES = [BOTTLE, MIST_1, MIST_2, MIST_3, MIST_4];

// ---------- the pose ----------

const body = (arms: Sprite, sink = 0): PoseFrame['body'] => [
  { id: LEGS.name },
  { id: TRUNK.name, offset: [0, sink] },
  { id: arms.name, offset: [0, sink] },
];
const bottle: PropPart = { layer: 'propFront', id: BOTTLE.name, anchor: 'handL', offset: [0, -1] };
const mist = (...sprites: Sprite[]): PropPart[] =>
  sprites.map((sprite) => ({ layer: 'propFront', id: sprite.name, anchor: 'headTop' }));
const sparkles = (sprite: Sprite): PropPart[] => [
  { layer: 'propFront', id: sprite.name, anchor: 'headTop', offset: [0, -7] },
];

/** 10 frames (5 s): ready, up, two sprays (2 each, the second falling), the last droplets, then a hop and sparkles (3). */
export const PERFUME_POSE: Animation = {
  name: 'pose.perfume',
  timedToAction: true,
  frames: [
    { body: body(ARMS), eyes: 'open', props: [bottle] },
    { body: body(ARMS_TOSS), eyes: 'open', props: [bottle] },
    { body: body(ARMS_TOSS, 1), eyes: 'closed', props: [bottle, ...mist(MIST_1)] },
    { body: body(ARMS_TOSS), eyes: 'closed', props: [bottle, ...mist(MIST_2)] },
    { body: body(ARMS_TOSS, 1), eyes: 'closed', props: [bottle, ...mist(MIST_2, MIST_1)] },
    { body: body(ARMS_TOSS), eyes: 'closed', props: [bottle, ...mist(MIST_3)] },
    { body: body(ARMS, 1), eyes: 'closed', props: mist(MIST_4) },
    { body: body(ARMS), eyes: 'squint', offset: [0, -2], hides: ['darkCircles'], props: sparkles(SPARKLES_1) },
    { body: body(ARMS), eyes: 'open', offset: [0, -1], props: sparkles(SPARKLES_2) },
    { body: body(ARMS, 1), eyes: 'open', props: sparkles(SPARKLES_1) },
  ],
};
