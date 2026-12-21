import type { Animation, BodyPart, PoseFrame, PropPart } from '../animation';
import { sequence } from '../animation';
import { SKULL_ON_THE_LEFT } from '../constants';
import { defineSprite } from '../sprite';
import type { PaletteKey } from '../palette';
import type { Point, Sprite } from '../sprite';
import { LEGS, TRUNK } from './gnocchi';
import { ARMCHAIR, SEATED_OFFSET } from './sleep';
import { SIDE_LEGS, SIDE_TRUNK } from './side';
import { walkStep } from './walk';

// The indoor activities (spec 5.6, agreed with the user for 5e). The walk is in walk.ts.
// - Reading: seated in the power nap's armchair, an open book lying flat on the lap, held by its
//   outer edges; a page turns every 2 s. A thought bubble shows what the book is about: science,
//   science fiction, a love story, a fairy tale. No reading glasses.
// - Video games: seated in a racing chair, a controller in both hands, a TV on a cabinet at the
//   right whose screen changes color every 1 s, its light on the floor.
// - Workout (12 s loop, 4 s each): pull-ups (front), bench press (side view, lying on the back),
//   treadmill (side view, the walk cycle on a moving belt).
// - Arts (12 s loop, 6 s each): playing the guitar and singing, then painting a canvas on an easel
//   (bigger from Art 3: a landscape; at Art 5: the Mona Lisa).
// Furniture (armchair, chair, TV, bar, bench, treadmill, easel) stands on the ground: it doesn't move in the
// head shake. Held props follow the pet; the book, the controller and the guitar are drawn among
// the body parts, so the hands go over them. The cane is put aside except on the treadmill.
// Nothing covers the eyes or the mouth (the pull-up top hides the mouth: it is behind the bar).
// Props are never palette-swapped and never use the body keys.
//
// Keys: k outline, w white, g/G grey (light, dark), r/R red, o orange, y yellow, n/N wood, e beige,
// u blue, c light blue, l/L green, m purple.

/** Legs, trunk, then the arms, with optional parts (a held prop) between the trunk and the arms. */
const front = (arms: Sprite, between: BodyPart[] = [], armsFront = false): BodyPart[] => [
  { id: LEGS.name },
  { id: TRUNK.name },
  ...between,
  { id: arms.name, ...(armsFront ? { front: true } : {}) },
];

// =====================================================================================
// Reading
// =====================================================================================

/** Both hands low, holding the open book by its outer edges. */
export const ARMS_READ = defineSprite({
  name: 'gnocchi.arms.read',
  origin: [16, 31],
  anchors: { handL: [4, 24], handR: [27, 24] },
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
    '....k......................k....',
    '...k........................k...', // 20
    '...k........................k...',
    '...k........................k...',
    '....kk....................kk....',
    '...kwwk..................kwwk...',
    '...kwwk..................kwwk...', // 25
    '....kk....................kk....',
    '................................',
    '................................',
    '................................',
    '................................', // 30
    '................................',
  ],
});

/** Both hands low, holding the open book by its outer edges, fit. */
export const ARMS_READ_FIT = defineSprite({
  name: 'gnocchi.arms.read.fit',
  origin: [16, 31],
  anchors: { handL: [4, 24], handR: [27, 24] },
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
    '....k......................k....',
    '...kk......................kk...',
    '..kk........................kk..', // 20
    '..kk........................kk..',
    '..kk........................kk..',
    '....kk....................kk....',
    '...kwwk..................kwwk...',
    '...kwwk..................kwwk...', // 25
    '....kk....................kk....',
    '................................',
    '................................',
    '................................',
    '................................', // 30
    '................................',
  ],
});

/** The open book, lying flat, wider than the body: 1 row of pages at the edges, 3 near the spine, a grey crease. Drawn among the body parts, under the hands. Origin: the pet origin. */
export const BOOK = defineSprite({
  name: 'prop.reading.book',
  origin: [12, 8],
  rows: [
    '.......kkkk..kkkk.......',
    '...kkkkwwwwkkwwwwkkkk...',
    'kkkwwwwwwwwggwwwwwwwwkkk',
    'kwwwwwwwwwwwwwwwwwwwwwwk',
    'kuuuuuuuuuuuuuuuuuuuuuuk',
    '.kkkkkkkkkkkkkkkkkkkkkk.',
    '........................',
    '........................',
    '........................',
  ],
});

/** A page turning: its corner peels up at the right edge. White with a grey underside, no outline. Origin: the pet origin. */
export const PAGE_PEEL = defineSprite({
  name: 'prop.reading.pagePeel',
  origin: [0, 10],
  rows: [
    '.........w', // 0
    '.......wwg',
    '.....wwgg.',
    '.....gg...',
    '..........',
    '..........', // 5
    '..........',
    '..........',
    '..........',
    '..........',
    '..........', // 10
  ],
});

/** Arching over the spine to the right, clear of the mouth. */
export const PAGE_RIGHT = defineSprite({
  name: 'prop.reading.pageRight',
  origin: [0, 11],
  rows: [
    '...www..', // 0
    '..wgggw.',
    '.wg...gw',
    '.g.....g',
    '........',
    '........', // 5
    '........',
    '........',
    '........',
    '........',
    '........', // 10
    '........',
  ],
});

/** Past the spine, falling to the left. */
export const PAGE_LEFT = defineSprite({
  name: 'prop.reading.pageLeft',
  origin: [8, 11],
  rows: [
    '..www....', // 0
    '.wgggw...',
    'wg...gw..',
    'g.....g..',
    '.........',
    '.........', // 5
    '.........',
    '.........',
    '.........',
    '.........',
    '.........', // 10
    '.........',
  ],
});

/** The thought rising: a dot above the head. Origin: the top-left corner of the bubble canvas. */
export const THOUGHT_DOTS_1 = defineSprite({
  name: 'prop.reading.thought.dots.1',
  origin: [0, 0],
  rows: [
    '.....................................................', // 0
    '.....................................................',
    '.....................................................',
    '.....................................................',
    '.....................................................',
    '.....................................................', // 5
    '.....................................................',
    '.....................................................',
    '.....................................................',
    '.....................................................',
    '.....................................................', // 10
    '.....................................................',
    '.....................................................',
    '.....................................................',
    '.....................................................',
    '.....................................................', // 15
    '.....................................................',
    '.....................................................',
    '.....................................................',
    '.....................................................',
    '.....................................................', // 20
    '.....................................................',
    '.....................................................',
    '.....................................................',
    '.....................................................',
    '.....................................................', // 25
    '.....................................................',
    '.....................................................',
    '.....................................................',
    '.....................................................',
    '.....................................................', // 30
    '.....................................................',
    '.....................................................',
    '.....................................................',
    '.....................................................',
    '.....................................................', // 35
    '.....................................................',
    '...k.................................................',
  ],
});

/** Then a second, bigger dot. */
export const THOUGHT_DOTS_2 = defineSprite({
  name: 'prop.reading.thought.dots.2',
  origin: [0, 0],
  rows: [
    '.....................................................', // 0
    '.....................................................',
    '.....................................................',
    '.....................................................',
    '.....................................................',
    '.....................................................', // 5
    '.....................................................',
    '.....................................................',
    '.....................................................',
    '.....................................................',
    '.....................................................', // 10
    '.....................................................',
    '.....................................................',
    '.....................................................',
    '.....................................................',
    '.....................................................', // 15
    '.....................................................',
    '.....................................................',
    '.....................................................',
    '.....................................................',
    '.....................................................', // 20
    '.....................................................',
    '.....................................................',
    '.....................................................',
    '.....................................................',
    '.....................................................', // 25
    '.....................................................',
    '.....................................................',
    '.....................................................',
    '.....................................................',
    '.....................................................', // 30
    '.....................................................',
    '.....kk..............................................',
    '.....kk..............................................',
    '.....................................................',
    '.....................................................', // 35
    '.....................................................',
    '...k.................................................',
  ],
});

/** The thought bubble: a white ellipse with an outline, the dots leading down to the head. */
export const THOUGHT_BUBBLE = defineSprite({
  name: 'prop.reading.thought.bubble',
  origin: [0, 0],
  rows: [
    '......................kkkkkkkkkkk....................', // 0
    '.................kkkkkwwwwwwwwwwwkkkkk...............',
    '..............kkkwwwwwwwwwwwwwwwwwwwwwkkk............',
    '...........kkkwwwwwwwwwwwwwwwwwwwwwwwwwwwkkk.........',
    '.........kkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkk.......',
    '........kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk......', // 5
    '.......kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk.....',
    '......kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk....',
    '.....kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk...',
    '....kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk..',
    '...kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk.', // 10
    '...kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk.',
    '..kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    '..kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    '..kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    '..kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk', // 15
    '..kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk',
    '...kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk.',
    '...kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk.',
    '....kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk..',
    '.....kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk...', // 20
    '......kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk....',
    '.......kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk.....',
    '........kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk......',
    '.........kkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwkk.......',
    '...........kkkwwwwwwwwwwwwwwwwwwwwwwwwwwwkkk.........', // 25
    '..............kkkwwwwwwwwwwwwwwwwwwwwwkkk............',
    '.........kk......kkkkkwwwwwwwwwwwkkkkk...............',
    '........kwwk..........kkkkkkkkkkk....................',
    '........kwwk.........................................',
    '.........kk..........................................', // 30
    '.....................................................',
    '.....kk..............................................',
    '.....kk..............................................',
    '.....................................................',
    '.....................................................', // 35
    '.....................................................',
    '...k.................................................',
  ],
});

/** The bubble pops: short strokes bursting out from its middle. */
export const THOUGHT_POP = defineSprite({
  name: 'prop.reading.thought.pop',
  origin: [0, 0],
  rows: [
    '.....................................................', // 0
    '.....................................................',
    '.....................................................',
    '.....................................................',
    '...................kk............kk..................',
    '....................k............k...................', // 5
    '.....................k..........k....................',
    '......................k........k.....................',
    '......................k........k.....................',
    '.....................................................',
    '.........kkkkk..........................kkkkk........', // 10
    '..............kkk....................kkk.............',
    '.....................................................',
    '.....................................................',
    '.....................................................',
    '.....................................................', // 15
    '..............kkk....................kkk.............',
    '.........kkkkk..........................kkkkk........',
    '.....................................................',
    '......................k........k.....................',
    '......................k........k.....................', // 20
    '.....................k..........k....................',
    '....................k............k...................',
    '...................kk............kk..................',
    '.....................................................',
    '.....................................................', // 25
    '.....................................................',
    '.....................................................',
    '.....................................................',
    '.....................................................',
    '.....................................................', // 30
    '.....................................................',
    '.....................................................',
    '.....................................................',
    '.....................................................',
    '.....................................................', // 35
    '.....................................................',
    '.....................................................',
  ],
});

/** Science: E = mc² in blue ink beside a round flask of green liquid. Origin: the top-left corner of the bubble's inside. */
export const THOUGHT_SCIENCE_1 = defineSprite({
  name: 'prop.reading.thought.science.1',
  origin: [0, 0],
  rows: [
    '.................................................', // 0
    '.................................................',
    '.................................................',
    '.................................................',
    '.................................................',
    '.................................................', // 5
    '..................................kkkk...........',
    '..................................kwgk...........',
    '..................................kwgk...........',
    '..................................kwgk...........',
    '.................................kkwgkk..........', // 10
    '........................uu.....kkwwwwwgkk........',
    '..........................u...kwwwwwwwwwgk.......',
    '......uuu................u....kllllllllllk.......',
    '......u...uuu...........uuu..klwlllllllllLk......',
    '......uu......uuuu...uu......kllllllwllllLk......', // 15
    '......u...uuu.u.u.u.u........kllllllllllLLk......',
    '......uuu.....u.u.u..uu.......kllllllllLLk.......',
    '..............................kLLlllllLLLk.......',
    '...............................kkLLLLLLkk........',
    '.................................kkkkkk..........', // 20
    '.................................................',
    '.................................................',
    '.................................................',
    '.................................................',
    '.................................................', // 25
    '.................................................',
  ],
});

/** A bubble rises out of the flask's neck. */
export const THOUGHT_SCIENCE_2 = defineSprite({
  name: 'prop.reading.thought.science.2',
  origin: [0, 0],
  rows: [
    '.................................................', // 0
    '.................................................',
    '.................................................',
    '.................................................',
    '.................................................',
    '.................................................', // 5
    '...................................c.............',
    '..................................kkkk...........',
    '..................................kwgk...........',
    '..................................kwgk...........',
    '.................................kkwgkk..........', // 10
    '........................uu.....kkwwwwwgkk........',
    '..........................u...kwwwwwlwwwgk.......',
    '......uuu................u....kllllllllllk.......',
    '......u...uuu...........uuu..kllllwllllllLk......',
    '......uu......uuuu...uu......klwlllllllllLk......', // 15
    '......u...uuu.u.u.u.u........kllllllllllLLk......',
    '......uuu.....u.u.u..uu.......kllllllllLLk.......',
    '..............................kLLlllllLLLk.......',
    '...............................kkLLLLLLkk........',
    '.................................kkkkkk..........', // 20
    '.................................................',
    '.................................................',
    '.................................................',
    '.................................................',
    '.................................................', // 25
    '.................................................',
  ],
});

/** Science fiction: a spaceship flying through space, stars twinkling, a ringed planet, a blue glow below. */
export const THOUGHT_SPACE_1 = defineSprite({
  name: 'prop.reading.thought.space.1',
  origin: [0, 0],
  rows: [
    '...................kkkkkkkkkkk...................', // 0
    '..............kkkkckkkkkkkkkkkkkkkk..............',
    '...........kkkkkkcwckkkkkkkkkkkkkkkkkk...........',
    '........kkkkwkkkkkckkkkkkkkkkkkkkckkkkkkk........',
    '......kkkkkkkkkkkkkkkkkkkkkkkkkkcwckkkkkkkk......',
    '.....ckkkkkkkkkkkkkkkkkkkwkkkkkkkckkkkkkkkkk.....', // 5
    '....cwckkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk....',
    '...kkckkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk...',
    '..kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk..',
    '.kkkkkkkkkkkkkkkkkkkkwkkkkrrkkkkkkkkkkkkkkwkkkkk.',
    '.kkkkkkkkkkkkkkkkkkkkkkkkkrRwwkkkkkkkkkkkkkkkkkk.', // 10
    'kkkkkkkkkkkkkkkkkkkkkkkkkgwwwwwwwwwkkkkkkkkkkkkkk',
    'kkkkkkkkkkkkkkkkkkkkkkoygwwwwwwcuwwwrkkkkkkkkkkkk',
    'kkkkkkkkkkkkkkkkkkkkkoyygwwwwwwuuwwwrrkkkkkkkkkkk',
    'kkkkkkyyyookkkkkkkkkkkkokggggggggggrkkkkkkkkkkkkk',
    'kkkkkyyyooookkkkkkkkkkkkkkrRggkkkkkkkkkkkkkkwkkkk', // 15
    '.kkkyyyooooookkkkkkkkkkkkkrrkkkkkkkkkkkkkkkkkkkk.',
    '.ukkyyoooooonwwwkukkkukkkukkkukkkukkkukkkukkkukk.',
    '..wwyoooooonnkkwwkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk..',
    '...uoooooonnneeekkkukkkukkkukkkukkkukkkukkkukk...',
    '....eeeeeeeeeekukukukukukukukukukukukckukukuk....', // 20
    '.....ooonnnnkkkkkkkkkkkkkkkkkkkkkkkkcwckkkkk.....',
    '......onnnnukukukukukukukukukukukukukckukuk......',
    '........ukukukukukukukukukukwkukukukukuku........',
    '...........ukukukukukukukukukukukukuku...........',
    '..............ukukukukukukukukukuku..............', // 25
    '...................ukukukukuku...................',
  ],
});

/** The flame flares, the ship moves on 1 px, other stars twinkle. */
export const THOUGHT_SPACE_2 = defineSprite({
  name: 'prop.reading.thought.space.2',
  origin: [0, 0],
  rows: [
    '...................kkkkkkkkkkk...................', // 0
    '..............kkkkkkkkkkkkkkkkkkkkk..............',
    '...........kkkkkkkwkkkkkkkkkkkkkkkkkkk...........',
    '........kkkkwkkkkkkkkkkkkkkkkkkkkkkkkkkkk........',
    '......kkkkkkkkkkkkkkkkkkkkkkkkkkkwkkkkkkkkk......',
    '.....kkkkkkkkkkkkkkkkkkkkwkkkkkkkkkkkkkkkkkk.....', // 5
    '....kwkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk....',
    '...kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk...',
    '..kkkkkkkkkkkkkkkkkkkckkkkkkkkkkkkkkkkkkkkkkkkk..',
    '.kkkkkkkkkkkkkkkkkkkcwckkkkrrkkkkkkkkkkkkkwkkkkk.',
    '.kkkkkkkkkkkkkkkkkkkkckkkkkrRwwkkkkkkkkkkkkkkkkk.', // 10
    'kkkkkkkkkkkkkkkkkkkkkkkkkkgwwwwwwwwwkkkkkkkkkkkkk',
    'kkkkkkkkkkkkkkkkkkkkkooyygwwwwwwcuwwwrkkkkkkkkkkk',
    'kkkkkkkkkkkkkkkkkkkkkoyyygwwwwwwuuwwwrrkkkkkkkkkk',
    'kkkkkkyyyookkkkkkkkkkkooykggggggggggrkkkkkkkkkkkk',
    'kkkkkyyyooookkkkkkkkkkkkkkkrRggkkkkkkkkkkkkkwkkkk', // 15
    '.kkkyyyooooookkkkkkkkkkkkkkrrkkkkkkkkkkkkkkkkkkk.',
    '.ukkyyoooooonwwwkukkkukkkukkkukkkukkkukkkukkkukk.',
    '..wwyoooooonnkkwwkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk..',
    '...uoooooonnneeekkkukkkukkkukkkukkkukkkukkkukk...',
    '....eeeeeeeeeekukukukukukukukukukukukukukukuk....', // 20
    '.....ooonnnnkkkkkkkkkkkkkkkkkkkkkkkkkwkkkkkk.....',
    '......onnnnukukukukukukukukucukukukukukukuk......',
    '........ukukukukukukukukukucwcukukukukuku........',
    '...........ukukukukukukukukucukukukuku...........',
    '..............ukukukukukukukukukuku..............', // 25
    '...................ukukukukuku...................',
  ],
});

/** A love story: a couple dancing the tango, cheek to cheek, their joined hands held out, her back leg stretched out on the floor; beside them, a heart. */
export const THOUGHT_LOVE_1 = defineSprite({
  name: 'prop.reading.thought.love.1',
  origin: [0, 0],
  rows: [
    '.................................................', // 0
    '.................................................',
    '.............nnn.NNNN............................',
    '............nnee.eeNN............................',
    '.............nee.eeN.............................',
    '.......ekkkkk.e...e..............................', // 5
    '.......eeeeeerrrrkwkk............................',
    '.............rrrRkwkkk...........................',
    '.............rrrRkkkkk...........RRR...RRR.......',
    '............kkrrRkkkkG..........RrrrR.RrrrR......',
    '..............rR.kkkkG.........RrwprrRrrrrrR.....', // 10
    '..............rR.kkkkG.........RrprrrrrrrrrR.....',
    '.............rrRR.kkkk.........RrrrrrrrrrrrR.....',
    '............rrrrR.kkkkk.........RrrrrrrrrrR......',
    '...........rrrrRRR.kk.kk.........RrrrrrrrR.......',
    '..........rrrrRRRe.kk.kk..........RrrrrrR........', // 15
    '.........rrrRRR.ee.kk..kk..........RrrrR.........',
    '.........RRR...e.e.kk..kk...........RrR..........',
    '..............e..e.kk...kk...........R...........',
    '.............e...e.kk...kk.......................',
    '............e....e.kk....kk......................', // 20
    '...........e.....e.kk....kk......................',
    '.........RRe....RR.kkk...kkk.....................',
    '.................................................',
    '.................................................',
    '.................................................', // 25
    '.................................................',
  ],
});

/** She kicks her leg up behind her; the heart cracks. */
export const THOUGHT_LOVE_2 = defineSprite({
  name: 'prop.reading.thought.love.2',
  origin: [0, 0],
  rows: [
    '.................................................', // 0
    '.................................................',
    '.............nnn.NNNN............................',
    '............nnee.eeNN............................',
    '.............nee.eeN.............................',
    '.......ekkkkk.e...e..............................', // 5
    '.......eeeeeerrrrkwkk............................',
    '.............rrrRkwkkk...........................',
    '.............rrrRkkkkk...........RRR...RRR.......',
    '............kkrrRkkkkG..........RrrrR.RrrrR......',
    '..............rR.kkkkG.........RrwprrkrrrrrR.....', // 10
    '..............rR.kkkkG.........RrprrkrrrrrrR.....',
    '.............rrRR.kkkk.........RrrrrrkrrrrrR.....',
    '............rrrrR.kkkkk.........RrrrrrkrrrR......',
    '...........rrrrRRR.kk.kk.........RrrrkrrrR.......',
    '..........rrrrRRRe.kk.kk..........RrkrrrR........', // 15
    '.......R.rrrRRR..e.kk..kk..........RrkrR.........',
    '........eRRR.....e.kk..kk...........RkR..........',
    '.........ee......e.kk...kk...........R...........',
    '.................e.kk...kk.......................',
    '.................e.kk....kk......................', // 20
    '.................e.kk....kk......................',
    '................RR.kkk...kkk.....................',
    '.................................................',
    '.................................................',
    '.................................................', // 25
    '.................................................',
  ],
});

/** The heart breaks in two. */
export const THOUGHT_LOVE_3 = defineSprite({
  name: 'prop.reading.thought.love.3',
  origin: [0, 0],
  rows: [
    '.................................................', // 0
    '.................................................',
    '.............nnn.NNNN............................',
    '............nnee.eeNN............................',
    '.............nee.eeN.............................',
    '.......ekkkkk.e...e..............................', // 5
    '.......eeeeeerrrrkwkk............................',
    '.............rrrRkwkkk...........................',
    '.............rrrRkkkkk...................RRR.....',
    '............kkrrRkkkkG..........RRR.....RrrrR....',
    '..............rR.kkkkG.........RrrrR....RrrrrR...', // 10
    '..............rR.kkkkG........RrwprR...RrrrrrR...',
    '.............rrRR.kkkk........RrprR.....RrrrrR...',
    '............rrrrR.kkkkk.......RrrrrR.....RrrR....',
    '...........rrrrRRR.kk.kk.......RrrrrR...RrrR.....',
    '..........rrrrRRRe.kk.kk........RrrR...RrrR......', // 15
    '.......R.rrrRRR..e.kk..kk........RR.....RR.......',
    '........eRRR.....e.kk..kk.........RR....R........',
    '.........ee......e.kk...kk.........R.............',
    '.................e.kk...kk.......................',
    '.................e.kk....kk......................', // 20
    '.................e.kk....kk......................',
    '................RR.kkk...kkk.....................',
    '.................................................',
    '.................................................',
    '.................................................', // 25
    '.................................................',
  ],
});

/** She steps back down. */
export const THOUGHT_LOVE_4 = defineSprite({
  name: 'prop.reading.thought.love.4',
  origin: [0, 0],
  rows: [
    '.................................................', // 0
    '.................................................',
    '.............nnn.NNNN............................',
    '............nnee.eeNN............................',
    '.............nee.eeN.............................',
    '.......ekkkkk.e...e..............................', // 5
    '.......eeeeeerrrrkwkk............................',
    '.............rrrRkwkkk...........................',
    '.............rrrRkkkkk...................RRR.....',
    '............kkrrRkkkkG..........RRR.....RrrrR....',
    '..............rR.kkkkG.........RrrrR....RrrrrR...', // 10
    '..............rR.kkkkG........RrwprR...RrrrrrR...',
    '.............rrRR.kkkk........RrprR.....RrrrrR...',
    '............rrrrR.kkkkk.......RrrrrR.....RrrR....',
    '...........rrrrRRR.kk.kk.......RrrrrR...RrrR.....',
    '..........rrrrRRRe.kk.kk........RrrR...RrrR......', // 15
    '.........rrrRRR.ee.kk..kk........RR.....RR.......',
    '.........RRR...e.e.kk..kk.........RR....R........',
    '..............e..e.kk...kk.........R.............',
    '.............e...e.kk...kk.......................',
    '............e....e.kk....kk......................', // 20
    '...........e.....e.kk....kk......................',
    '.........RRe....RR.kkk...kkk.....................',
    '.................................................',
    '.................................................',
    '.................................................', // 25
    '.................................................',
  ],
});

/** The heart cracks again, mending. */
export const THOUGHT_LOVE_5 = defineSprite({
  name: 'prop.reading.thought.love.5',
  origin: [0, 0],
  rows: [
    '.................................................', // 0
    '.................................................',
    '.............nnn.NNNN............................',
    '............nnee.eeNN............................',
    '.............nee.eeN.............................',
    '.......ekkkkk.e...e..............................', // 5
    '.......eeeeeerrrrkwkk............................',
    '.............rrrRkwkkk...........................',
    '.............rrrRkkkkk...........RRR...RRR.......',
    '............kkrrRkkkkG..........RrrrR.RrrrR......',
    '..............rR.kkkkG.........RrwprrkrrrrrR.....', // 10
    '..............rR.kkkkG.........RrprrkrrrrrrR.....',
    '.............rrRR.kkkk.........RrrrrrkrrrrrR.....',
    '............rrrrR.kkkkk.........RrrrrrkrrrR......',
    '...........rrrrRRR.kk.kk.........RrrrkrrrR.......',
    '..........rrrrRRRe.kk.kk..........RrkrrrR........', // 15
    '.........rrrRRR.ee.kk..kk..........RrkrR.........',
    '.........RRR...e.e.kk..kk...........RkR..........',
    '..............e..e.kk...kk...........R...........',
    '.............e...e.kk...kk.......................',
    '............e....e.kk....kk......................', // 20
    '...........e.....e.kk....kk......................',
    '.........RRe....RR.kkk...kkk.....................',
    '.................................................',
    '.................................................',
    '.................................................', // 25
    '.................................................',
  ],
});

/** The heart is whole again, two sparkles around it; she kicks. */
export const THOUGHT_LOVE_6 = defineSprite({
  name: 'prop.reading.thought.love.6',
  origin: [0, 0],
  rows: [
    '.................................................', // 0
    '.................................................',
    '.............nnn.NNNN............................',
    '............nnee.eeNN............................',
    '.............nee.eeN.............................',
    '.......ekkkkk.e...e..............................', // 5
    '.......eeeeeerrrrkwkk......................y.....',
    '.............rrrRkwkkk....................yoy....',
    '.............rrrRkkkkk...........RRR...RRR.y.....',
    '............kkrrRkkkkG..........RrrrR.RrrrR......',
    '..............rR.kkkkG.........RrwprrRrrrrrR.....', // 10
    '..............rR.kkkkG.........RrprrrrrrrrrR.....',
    '.............rrRR.kkkk.........RrrrrrrrrrrrR.....',
    '............rrrrR.kkkkk.........RrrrrrrrrrR......',
    '...........rrrrRRR.kk.kk.........RrrrrrrrR.......',
    '..........rrrrRRRe.kk.kk..........RrrrrrR........', // 15
    '.......R.rrrRRR..e.kk..kk..........RrrrR.........',
    '........eRRR.....e.kk..kk.....y.....RrR..........',
    '.........ee......e.kk...kk...yoy.....R...........',
    '.................e.kk...kk....y..................',
    '.................e.kk....kk......................', // 20
    '.................e.kk....kk......................',
    '................RR.kkk...kkk.....................',
    '.................................................',
    '.................................................',
    '.................................................', // 25
    '.................................................',
  ],
});

/** The sparkles fade. */
export const THOUGHT_LOVE_7 = defineSprite({
  name: 'prop.reading.thought.love.7',
  origin: [0, 0],
  rows: [
    '.................................................', // 0
    '.................................................',
    '.............nnn.NNNN............................',
    '............nnee.eeNN............................',
    '.............nee.eeN.............................',
    '.......ekkkkk.e...e..............................', // 5
    '.......eeeeeerrrrkwkk............................',
    '.............rrrRkwkkk...........................',
    '.............rrrRkkkkk...........RRR...RRR.......',
    '............kkrrRkkkkG..........RrrrR.RrrrR......',
    '..............rR.kkkkG.........RrwprrRrrrrrR.....', // 10
    '..............rR.kkkkG.........RrprrrrrrrrrR.....',
    '.............rrRR.kkkk.........RrrrrrrrrrrrR.....',
    '............rrrrR.kkkkk.........RrrrrrrrrrR......',
    '...........rrrrRRR.kk.kk.........RrrrrrrrR.......',
    '..........rrrrRRRe.kk.kk..........RrrrrrR........', // 15
    '.......R.rrrRRR..e.kk..kk..........RrrrR.........',
    '........eRRR.....e.kk..kk...........RrR..........',
    '.........ee......e.kk...kk...........R...........',
    '.................e.kk...kk.......................',
    '.................e.kk....kk......................', // 20
    '.................e.kk....kk......................',
    '................RR.kkk...kkk.....................',
    '.................................................',
    '.................................................',
    '.................................................', // 25
    '.................................................',
  ],
});

/** A fairy tale: a knight in armor and a blue surcoat, his lance raised with its pennant, galloping a bay horse toward a castle on a hill. */
export const THOUGHT_FAIRY_TALE_1 = defineSprite({
  name: 'prop.reading.thought.fairyTale.1',
  origin: [0, 0],
  rows: [
    '.................................................', // 0
    '....................G......rrr...................',
    '....................nrrr.wggGrr..................',
    '.................n..nrr..kkgG....................',
    '.................nk..n...gggG....................',
    '.......r........nnnk.nn..cuuu....................', // 5
    '.......rr.......nnnnk.n..guuu....................',
    '.......G.......nknnnnknngcuuu....................',
    '......GrG.....nnnnnnnnkn.yyyy....................',
    '.....GrrRG...nnnnnnnnnnnncuuu....................',
    '...G.GgwgG.G.nnnnnnnnnnnngggcccnnnn..............', // 10
    '..GrGGgggGGrnNnn..nnnnnnugguuuunnnnnkk...........',
    '..GggGgGgGggGN....nnnnnnuGguuuunnnnNkkkk.........',
    '..GggGgggGggG.....nnnnnnyGgyyyynnnnN.kkk.........',
    '..GggGgNgGggG......NnnnnGGnnnnnnnnnN..kk.........',
    '..GggGgNgGggG......NNNNnnnnnnnnnNNNN..kk.........', // 15
    '..GGGGGGGGGGG.......nnnNNNNNNNNNnnNN..kk.........',
    '..lllLLLLLlll......nnnnNNNNNNNNNnnnNN..k.........',
    '..LLLLLLLLLLLllll.nnn.NN........nnnNN............',
    '...LLLLLLLLLLLLLLlkknlNNlllllllllnnnkNllllllll...',
    '....LLLLLLLLLLLLkkknLLkNLLLLLLLLLnkkNkkLLLLLL....', // 20
    '.....lllllllllllGllllklllllllllllllkkllGllll.....',
    '......LlLLlLLlLLlLLlLklLLlLLlLLlLLlLkGLLlLL......',
    '........LLLLLLLLLLLLLGLLLLLLLLLLLLLLLLLLL........',
    '...........LLLLLLLLLLLLLLLLLLLLLLLLLLL...........',
    '..............LLLLLLLLLLLLLLLLLLLLL..............', // 25
    '...................LLLLLLLLLLL...................',
  ],
});

/** The horse gathers its legs, the castle flag flaps. */
export const THOUGHT_FAIRY_TALE_2 = defineSprite({
  name: 'prop.reading.thought.fairyTale.2',
  origin: [0, 0],
  rows: [
    '.................................................', // 0
    '....................G......rrr...................',
    '....................nrrr.wggGrr..................',
    '.................n..nrr..kkgG....................',
    '.................nk..n...gggG....................',
    '.......rr.......nnnk.nn..cuuu....................', // 5
    '.......r........nnnnk.n..guuu....................',
    '.......G.......nknnnnknngcuuu....................',
    '......GrG.....nnnnnnnnkn.yyyy....................',
    '.....GrrRG...nnnnnnnnnnnncuuu....................',
    '...G.GgwgG.G.nnnnnnnnnnnngggcccnnnn..............', // 10
    '..GrGGgggGGrnNnn..nnnnnnugguuuunnnnnkk...........',
    '..GggGgGgGggGN....nnnnnnuGguuuunnnnNkkkk.........',
    '..GggGgggGggG.....nnnnnnyGgyyyynnnnN.kkk.........',
    '..GggGgNgGggG......NnnnnGGnnnnnnnnnN..kk.........',
    '..GggGgNgGggG......NNNNnnnnnnnnnNNNN..kk.........', // 15
    '..GGGGGGGGGGG.......nnnNNNNNNNNnnnNN..kk.........',
    '..lllLLLLLlll.......nnnNNNNNNNNnnnNN...k.........',
    '..LLLLLLLLLLLllll...nnNN......nnnNN..............',
    '...LLLLLLLLLLLLLLlllnnklllllllnnnNNlllllllllll...',
    '....LLLLLLLLLLLLLLLLnkLLLLLLLLkkLkkLLLLLLLLLL....', // 20
    '.....llllllllllllllllkllllllllkllkllllllllll.....',
    '......LlLLlLLlLLlLLlLklLLlLLlkLlLklLLlLLlLL......',
    '........LLLLLLLLLLLLLGLLLLLLLGLLLGLLLLLLL........',
    '...........LLLLLLLLLLLLLLLLLLLLLLLLLLL...........',
    '..............LLLLLLLLLLLLLLLLLLLLL..............', // 25
    '...................LLLLLLLLLLL...................',
  ],
});

/** The bubble canvas's top-left corner, from the head top: the first dot just above the head, to the right. */
const THOUGHT_OFFSET: Point = [7, -41];
/** The top-left corner of the bubble's inside, in the bubble canvas: where the scenes go. */
const THOUGHT_INSIDE: Point = [3, 1];
/** The topics, in order, each a list of pictures played during the bubble's 8 frames. */
const TOPICS: readonly (readonly Sprite[])[] = [
  [THOUGHT_SCIENCE_1, THOUGHT_SCIENCE_2],
  [THOUGHT_SPACE_1, THOUGHT_SPACE_2],
  // The couple steps and kicks; the heart beside them cracks, breaks, then mends itself.
  [
    THOUGHT_LOVE_1,
    THOUGHT_LOVE_1,
    THOUGHT_LOVE_2,
    THOUGHT_LOVE_3,
    THOUGHT_LOVE_4,
    THOUGHT_LOVE_5,
    THOUGHT_LOVE_6,
    THOUGHT_LOVE_7,
  ],
  [THOUGHT_FAIRY_TALE_1, THOUGHT_FAIRY_TALE_2],
];
/** Frames per topic: a dot, two dots, the bubble for 4 s, the pop, a pause. */
const TOPIC_FRAMES = 12;
const PAGES = [PAGE_PEEL, PAGE_RIGHT, PAGE_LEFT, null] as const;

const thoughtProp = (sprite: Sprite, [dx, dy]: Point = [0, 0]): PropPart => ({
  layer: 'propFront',
  id: sprite.name,
  anchor: 'headTop',
  offset: [THOUGHT_OFFSET[0] + dx, THOUGHT_OFFSET[1] + dy],
});

/** The thought on frame `i`: the dots, the bubble and its picture, or the pop. */
const thought = (i: number): PropPart[] => {
  const pictures = TOPICS[Math.floor(i / TOPIC_FRAMES) % TOPICS.length]!;
  const j = i % TOPIC_FRAMES;
  if (j === 0) return [thoughtProp(THOUGHT_DOTS_1)];
  if (j === 1) return [thoughtProp(THOUGHT_DOTS_2)];
  if (j < TOPIC_FRAMES - 2) {
    return [thoughtProp(THOUGHT_BUBBLE), thoughtProp(pictures[(j - 2) % pictures.length]!, THOUGHT_INSIDE)];
  }
  if (j === TOPIC_FRAMES - 2) return [thoughtProp(THOUGHT_POP)];
  return [];
};

/**
 * Frame `i`: seated in the armchair, the book on the lap under the hands, the turning page (or
 * none) on top, the thought above. A blink every 8 s.
 */
const reading = (i: number): PoseFrame => {
  const page = PAGES[i % PAGES.length]!;
  return {
    body: front(ARMS_READ, [{ id: BOOK.name, prop: true }]),
    eyes: i % 16 === 11 ? 'closed' : 'open',
    // Seated in the power nap's armchair, as in the nap; the book on its lap.
    offset: SEATED_OFFSET,
    hides: ['cane'],
    skull: SKULL_ON_THE_LEFT, // the thought rises on the right
    props: [
      { layer: 'propBack', id: ARMCHAIR.name, anchor: 'ground' },
      ...(page ? [{ layer: 'propFront' as const, id: page.name, anchor: 'origin' as const }] : []),
      ...thought(i),
    ],
  };
};

/**
 * 48 frames (24 s), looped: a page turns every 2 s (it peels up, arches over the spine, falls to
 * the left, then a rest); a thought rises every 6 s: one dot, two, the bubble with a topic for
 * 4 s, the pop, a pause.
 */
export const READING_POSE: Animation = {
  name: 'pose.reading',
  frames: Array.from({ length: TOPICS.length * TOPIC_FRAMES }, (_, i) => reading(i)),
};

// =====================================================================================
// Video games
// =====================================================================================

/** Both hands in front, on the controller. */
export const ARMS_GAME = defineSprite({
  name: 'gnocchi.arms.game',
  origin: [16, 31],
  anchors: { handL: [10, 23], handR: [21, 23] },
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
    '........k.kk........kk.k........',
    '.........kwwk......kwwk.........',
    '.........kwwk......kwwk.........',
    '..........kk........kk..........', // 25
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 30
    '................................',
  ],
});

/** Both hands in front, on the controller, fit. */
export const ARMS_GAME_FIT = defineSprite({
  name: 'gnocchi.arms.game.fit',
  origin: [16, 31],
  anchors: { handL: [10, 23], handR: [21, 23] },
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
    '......kk................kk......',
    '......kkk.kk........kk.kkk......',
    '.........kwwk......kwwk.........',
    '.........kwwk......kwwk.........',
    '..........kk........kk..........', // 25
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 30
    '................................',
  ],
});

/** The controller seen from above, grips toward the pet. Drawn among the body parts, under the hands. Origin: the pet origin. */
export const CONTROLLER = defineSprite({
  name: 'prop.videoGames.controller',
  origin: [7, 9],
  rows: [
    '.kkkk....kkkk.', // 0
    'kGGgGkkkkGGGGk',
    'kGgggGGGuGrGGk',
    'kGGgGGGGGrGGGk',
    'kGGGGGGGGGGGGk',
    '.kkkkkkkkkkkk.', // 5
    '..............',
    '..............',
    '..............',
    '..............',
  ],
});

/** A button lit. */
export const CONTROLLER_PRESS = defineSprite({
  name: 'prop.videoGames.controllerPress',
  origin: [7, 9],
  rows: [
    '.kkkk....kkkk.', // 0
    'kGGgGkkkkGGGGk',
    'kGgggGGGuGrGGk',
    'kGGgGGGGGyGGGk',
    'kGGGGGGGGGGGGk',
    '.kkkkkkkkkkkk.', // 5
    '..............',
    '..............',
    '..............',
    '..............',
  ],
});

/** A black racing chair with red stripes: the headrest above the head, a star base on wheels. Origin: the ground point. */
export const CHAIR = defineSprite({
  name: 'prop.videoGames.chair',
  origin: [14, 46],
  rows: [
    '........kkkkkkkkkkkk........', // 0
    '........kGGGGGGGGGGk........',
    '........kGggggggggGk........',
    '........kGGGGGGGGGGk........',
    '........kGGGkkkkGGGk........',
    '........kGGGkkkkGGGk........', // 5
    '........kGGGGGGGGGGk........',
    '...kkkkkkkkkkkkkkkkkkkkkk...',
    '...kgrrGGGGGGGGGGGGGGrrGk...',
    '...kgrrGGGGGGGGGGGGGGrrGk...',
    '...kgrrGGGGGGGGGGGGGGrrGk...', // 10
    '...kgrrGGGGGGGGGGGGGGrrGk...',
    '...kgrrGGGGGGGGGGGGGGrrGk...',
    '...kgrrGGGGGGGGGGGGGGrrGk...',
    '...kgrrGGGGGGGGGGGGGGrrGk...',
    '...kgrrGGGGGGGGGGGGGGrrGk...', // 15
    '...kgrrGGGGGGGGGGGGGGrrGk...',
    '...kgrrGGGGGGGGGGGGGGrrGk...',
    '...kgrrGGGGGGGGGGGGGGrrGk...',
    '...kgrrGGGGGGGGGGGGGGrrGk...',
    '...kgrrGGGGGGGGGGGGGGrrGk...', // 20
    '...kgrrGGGGGGGGGGGGGGrrGk...',
    '...kgrrGGGGGGGGGGGGGGrrGk...',
    'kkkkkrrGGGGGGGGGGGGGGrrkkkkk',
    'kGGGkrrGGGGGGGGGGGGGGrrkGGGk',
    'kkkkkrrGGGGGGGGGGGGGGrrkkkkk', // 25
    '..kkgrrGGGGGGGGGGGGGGrrGkk..',
    '..kkgrrGGGGGGGGGGGGGGrrGkk..',
    '..kkgrrGGGGGGGGGGGGGGrrGkk..',
    '..kkgrrGGGGGGGGGGGGGGrrGkk..',
    '..kkgrrGGGGGGGGGGGGGGrrGkk..', // 30
    '.kkkkkkkkkkkkkkkkkkkkkkkkkk.',
    '.kggggggggggggggggggggggggk.',
    '.kGGGGGGGGGGGGGGGGGGGGGGGGk.',
    '.kGGGGGGGGGGGGGGGGGGGGGGGGk.',
    '.kkkkkkkkkkkkkkkkkkkkkkkkkk.', // 35
    '............kkkk............',
    '............kggk............',
    '............kggk............',
    '............kggk............',
    '............kkkk............', // 40
    '...kGGGGGGGGGGGGGGGGGGGGk...',
    '...kkkkkkkkkkkkkkkkkkkkkk...',
    '..kkk.......kkk........kkk..',
    '..kGk.......kGk........kGk..',
    '..kkk.......kkk........kkk..', // 45
    '............................',
  ],
});

/** A flat TV on a low wooden cabinet, seen at an angle: its right side is nearer and taller. */
export const TV = defineSprite({
  name: 'prop.videoGames.tv',
  origin: [0, 0],
  rows: [
    '..........kkk.....', // 0
    '.....kkkkkkkk.....',
    'kkkkkkkkkkkkk.....',
    'kkkkkkkkkkkkkkk...',
    'kkkkkkkkkkkkkGG...',
    'kkkkkkkkkkkkkGGk..', // 5
    'kkkkkkkkkkkkkGGk..',
    'kkkkkkkkkkkkkGGk..',
    'kkkkkkkkkkkkkGGk..',
    'kkkkkkkkkkkkkGGk..',
    'kkkkkkkkkkkkkGGk..', // 10
    'kkkkkkkkkkkkkGG...',
    'kkkkkkkkkkkkkkk...',
    'kkkkkkkkkkkkk.....',
    '.....kkkkkkkk.....',
    '......kk..kkk.....', // 15
    '......kk..........',
    '......kk..........',
    'kkkkkkkkkkkkkkkkkk',
    'keeeeeeeeeeeeeeeek',
    'knnnnnnnnnnnnnnnnk', // 20
    'knnnnnnnkknnnnnnnk',
    'knnnnnnnkknnnnnnnk',
    'knnnnnnnkknnnnnnnk',
    'knnnnnnnkknnnnnnnk',
    'knnnnnnnkknnnnnnnk', // 25
    'knnnnnnnkknnnnnnnk',
    'knnnnnnnnnnnnnnnnk',
    'kNNNNNNNNNNNNNNNNk',
  ],
});

/** The screen, a new color every 1 s (blue, green, purple, light blue), with a little game on it. */
export const SCREEN_1 = defineSprite({
  name: 'prop.videoGames.screen.1',
  origin: [0, 0],
  rows: [
    '........uuu', // 0
    '...uuuuuuuu',
    'uuuuuuuuuuu',
    'uuuuuuuuuuu',
    'uuuuuuuuuuu',
    'uuuuuuuuuuu', // 5
    'uuuuuuuuuuu',
    'uuuyuuuuuuu',
    'uwwyuuuuuuu',
    'uuuwwwwwuuu',
    'uuuuuuuuwwu', // 10
    'uuuuuuuuuuu',
    '...uuuuuuuu',
    '........uuu',
  ],
});

export const SCREEN_2 = defineSprite({
  name: 'prop.videoGames.screen.2',
  origin: [0, 0],
  rows: [
    '........lll', // 0
    '...llllllll',
    'lllllllllll',
    'lllllllllll',
    'lllllllllll',
    'lllllllllll', // 5
    'lllllllllll',
    'llllyllllll',
    'lLLlyllllll',
    'lllLLLLLlll',
    'llllllllLLl', // 10
    'lllllllllll',
    '...llllllll',
    '........lll',
  ],
});

export const SCREEN_3 = defineSprite({
  name: 'prop.videoGames.screen.3',
  origin: [0, 0],
  rows: [
    '........mmm', // 0
    '...mmmmmmmm',
    'mmmmmmmmmmm',
    'mmmmmmmmmmm',
    'mmmmmmmmmmm',
    'mmmmmmmmmmm', // 5
    'mmmmmmmmmmm',
    'mmmmmymmmmm',
    'mwwmmymmmmm',
    'mmmwwwwwmmm',
    'mmmmmmmmwwm', // 10
    'mmmmmmmmmmm',
    '...mmmmmmmm',
    '........mmm',
  ],
});

export const SCREEN_4 = defineSprite({
  name: 'prop.videoGames.screen.4',
  origin: [0, 0],
  rows: [
    '........ccc', // 0
    '...cccccccc',
    'ccccccccccc',
    'ccccccccccc',
    'ccccccccccc',
    'ccccccccccc', // 5
    'ccccccccccc',
    'ccccccycccc',
    'cwwcccycccc',
    'cccwwwwwccc',
    'ccccccccwwc', // 10
    'ccccccccccc',
    '...cccccccc',
    '........ccc',
  ],
});

/** A dotted patch of the screen's light on the floor. */
export const GLOW_1 = defineSprite({
  name: 'prop.videoGames.glow.1',
  origin: [0, 0],
  rows: [
    '..u.u.u..',
    'u.u.u.u.u',
  ],
});

export const GLOW_2 = defineSprite({
  name: 'prop.videoGames.glow.2',
  origin: [0, 0],
  rows: [
    '..l.l.l..',
    'l.l.l.l.l',
  ],
});

export const GLOW_3 = defineSprite({
  name: 'prop.videoGames.glow.3',
  origin: [0, 0],
  rows: [
    '..m.m.m..',
    'm.m.m.m.m',
  ],
});

export const GLOW_4 = defineSprite({
  name: 'prop.videoGames.glow.4',
  origin: [0, 0],
  rows: [
    '..c.c.c..',
    'c.c.c.c.c',
  ],
});

/** Seated in the chair: the pet 9 px up. */
const SEATED: Point = [0, -9];
/** The TV's top-left corner, from the pet's place; the screen and its glow on the floor. */
const TV_OFFSET: Point = [26, -29];
const SCREEN_OFFSET: Point = [27, -28];
const GLOW_OFFSET: Point = [15, -2];
const SCREENS = [SCREEN_1, SCREEN_2, SCREEN_3, SCREEN_4] as const;
const GLOWS = [GLOW_1, GLOW_2, GLOW_3, GLOW_4] as const;

const gaming = (frame: number): PoseFrame => {
  const lean = frame === 4 || frame === 5 ? -1 : 0;
  const screen = Math.floor(frame / 2);
  return {
    body: front(ARMS_GAME, [{ id: (frame % 2 ? CONTROLLER_PRESS : CONTROLLER).name, prop: true }]),
    eyes: frame === 7 ? 'closed' : 'open',
    offset: [SEATED[0] + lean, SEATED[1]],
    hides: ['cane'],
    skull: [2, 0], // clear of the chair's back
    props: [
      { layer: 'propBack', id: CHAIR.name, anchor: 'ground' },
      { layer: 'propBack', id: TV.name, anchor: 'ground', offset: TV_OFFSET },
      { layer: 'propBack', id: SCREENS[screen]!.name, anchor: 'ground', offset: SCREEN_OFFSET },
      { layer: 'propBack', id: GLOWS[screen]!.name, anchor: 'ground', offset: GLOW_OFFSET },
    ],
  };
};

/**
 * 8 frames (4 s), looped: a button lit every other frame, the screen changing color every 1 s,
 * the pet leaning 1 px left on frames 4-5 and blinking on frame 7.
 */
export const VIDEO_GAMES_POSE: Animation = {
  name: 'pose.videoGames',
  frames: [0, 1, 2, 3, 4, 5, 6, 7].map(gaming),
};

// =====================================================================================
// Workout
// =====================================================================================

/** Pull-ups, hanging: the hands up on the bar. */
export const ARMS_HANG = defineSprite({
  name: 'gnocchi.arms.hang',
  origin: [16, 31],
  anchors: { handL: [4, 2], handR: [27, 2] },
  rows: [
    '................................', // 0
    '....kk....................kk....',
    '...kwwk..................kwwk...',
    '...kwwk..................kwwk...',
    '....kk....................kk....',
    '....k......................k....', // 5
    '....k......................k....',
    '....k......................k....',
    '....k......................k....',
    '....k......................k....',
    '....k......................k....', // 10
    '....k......................k....',
    '....k......................k....',
    '....k......................k....',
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
    '................................', // 25
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 30
    '................................',
  ],
});

/** Pull-ups, hanging: the hands up on the bar, fit. */
export const ARMS_HANG_FIT = defineSprite({
  name: 'gnocchi.arms.hang.fit',
  origin: [16, 31],
  anchors: { handL: [4, 2], handR: [27, 2] },
  rows: [
    '................................', // 0
    '....kk....................kk....',
    '...kwwk..................kwwk...',
    '...kwwk..................kwwk...',
    '....kk....................kk....',
    '....k......................k....', // 5
    '...kk......................kk...',
    '...kk......................kk...',
    '...kk......................kk...',
    '...kk......................kk...',
    '...kk......................kk...', // 10
    '...kk......................kk...',
    '...kk......................kk...',
    '....k......................k....',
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
    '................................', // 25
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 30
    '................................',
  ],
});

/** Pull-ups, halfway up: the hands on the same columns as hanging. */
export const ARMS_HANG_MID = defineSprite({
  name: 'gnocchi.arms.hang.mid',
  origin: [16, 31],
  anchors: { handL: [4, 11], handR: [27, 11] },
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
    '....kk....................kk....', // 10
    '...kwwk..................kwwk...',
    '...kwwk..................kwwk...',
    '....kk....................kk....',
    '...k........................k...',
    '..k..........................k..', // 15
    '..k..........................k..',
    '...k........................k...',
    '....k......................k....',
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

/** Pull-ups, halfway up: the hands on the same columns as hanging, fit. */
export const ARMS_HANG_MID_FIT = defineSprite({
  name: 'gnocchi.arms.hang.mid.fit',
  origin: [16, 31],
  anchors: { handL: [4, 11], handR: [27, 11] },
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
    '....kk....................kk....', // 10
    '...kwwk..................kwwk...',
    '...kwwk..................kwwk...',
    '....kk....................kk....',
    '...k........................k...',
    '.kk..........................kk.', // 15
    '.kk..........................kk.',
    '..kk........................kk..',
    '...kk......................kk...',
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

/** Pull-ups, at the top: the hands still on the same columns. */
export const ARMS_HANG_UP = defineSprite({
  name: 'gnocchi.arms.hang.up',
  origin: [16, 31],
  anchors: { handL: [4, 19], handR: [27, 19] },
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
    '....kk....................kk....',
    '...kwwk..................kwwk...',
    '...kwwk..................kwwk...', // 20
    '..k.kk....................kk.k..',
    '...kk......................kk...',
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

/** Pull-ups, at the top: the hands still on the same columns, fit. */
export const ARMS_HANG_UP_FIT = defineSprite({
  name: 'gnocchi.arms.hang.up.fit',
  origin: [16, 31],
  anchors: { handL: [4, 19], handR: [27, 19] },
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
    '....kk....................kk....',
    '...kwwk..................kwwk...',
    '...kwwk..................kwwk...', // 20
    '.kk.kk....................kk.kk.',
    '..kkk......................kkk..',
    '...kk......................kk...',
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

/** The pull-up bar on two posts, in front of the pet. Origin: the ground point. */
export const PULL_UP_BAR = defineSprite({
  name: 'prop.workout.bar',
  origin: [23, 37],
  rows: [
    '.kkk......................................kkk.', // 0
    '.kgk......................................kgk.',
    'kkgkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkgkk',
    'gkgkggggggggggggggggggggggggggggggggggggggkgkg',
    'GkgkGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGkgkG',
    'kkgkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkgkk', // 5
    '.kGk......................................kGk.',
    '.kGk......................................kGk.',
    '.kGk......................................kGk.',
    '.kGk......................................kGk.',
    '.kGk......................................kGk.', // 10
    '.kGk......................................kGk.',
    '.kGk......................................kGk.',
    '.kGk......................................kGk.',
    '.kGk......................................kGk.',
    '.kGk......................................kGk.', // 15
    '.kGk......................................kGk.',
    '.kGk......................................kGk.',
    '.kGk......................................kGk.',
    '.kGk......................................kGk.',
    '.kGk......................................kGk.', // 20
    '.kGk......................................kGk.',
    '.kGk......................................kGk.',
    '.kGk......................................kGk.',
    '.kGk......................................kGk.',
    '.kGk......................................kGk.', // 25
    '.kGk......................................kGk.',
    '.kGk......................................kGk.',
    '.kGk......................................kGk.',
    '.kGk......................................kGk.',
    '.kGk......................................kGk.', // 30
    '.kGk......................................kGk.',
    '.kGk......................................kGk.',
    '.kGk......................................kGk.',
    'kkkkk....................................kkkkk',
    'kGGGk....................................kGGGk', // 35
    'kkkkk....................................kkkkk',
    '..............................................',
  ],
});

/** Bench press (side view, before the turn): the near arm bent, the barbell low. */
export const SIDE_ARMS_PRESS = defineSprite({
  name: 'gnocchi.side.arms.press',
  origin: [16, 31],
  anchors: { handR: [25, 24], handL: [25, 24] },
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
    '................k...............', // 20
    '.................kk.............',
    '...................kkk..........',
    '......................kk.kk.....',
    '........................kwwk....',
    '........................kwwk....', // 25
    '.........................kk.....',
    '................................',
    '................................',
    '................................',
    '................................', // 30
    '................................',
  ],
});

/** Bench press (side view, before the turn): the near arm bent, the barbell low, fit. */
export const SIDE_ARMS_PRESS_FIT = defineSprite({
  name: 'gnocchi.side.arms.press.fit',
  origin: [16, 31],
  anchors: { handR: [25, 24], handL: [25, 24] },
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
    '................k...............', // 20
    '................kkk.............',
    '.................kkkkk..........',
    '...................kkkkk.kk.....',
    '........................kwwk....',
    '........................kwwk....', // 25
    '.........................kk.....',
    '................................',
    '................................',
    '................................',
    '................................', // 30
    '................................',
  ],
});

/** Bench press: the near arm straight, the barbell up. */
export const SIDE_ARMS_PRESS_UP = defineSprite({
  name: 'gnocchi.side.arms.pressUp',
  origin: [16, 31],
  anchors: { handR: [29, 24], handL: [29, 24] },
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
    '................k...............', // 20
    '.................kk.............',
    '...................kkk..........',
    '......................kkkkkk.kk.',
    '............................kwwk',
    '............................kwwk', // 25
    '.............................kk.',
    '................................',
    '................................',
    '................................',
    '................................', // 30
    '................................',
  ],
});

/** Bench press: the near arm straight, the barbell up, fit. */
export const SIDE_ARMS_PRESS_UP_FIT = defineSprite({
  name: 'gnocchi.side.arms.pressUp.fit',
  origin: [16, 31],
  anchors: { handR: [29, 24], handL: [29, 24] },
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
    '................k...............', // 20
    '................kkk.............',
    '.................kkkkk..........',
    '...................kkkkkkkkk.kk.',
    '......................kkkkk.kwwk',
    '............................kwwk', // 25
    '.............................kk.',
    '................................',
    '................................',
    '................................',
    '................................', // 30
    '................................',
  ],
});

/** A red padded bench. Origin: the ground point. */
export const BENCH = defineSprite({
  name: 'prop.workout.bench',
  origin: [24, 13],
  rows: [
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk', // 0
    'kooooooooooooooooooooooooooooooooooooook',
    'krrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrk',
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
    '....kkk..........................kkk....',
    '....kgk..........................kgk....', // 5
    '....kgk..........................kgk....',
    '....kgk..........................kgk....',
    '....kgk..........................kgk....',
    '....kgk..........................kgk....',
    '....kgk..........................kgk....', // 10
    '..kkkkkkk......................kkkkkkk..',
    '..kkkkkkk......................kkkkkkk..',
    '........................................',
  ],
});

/** The barbell seen end-on: a plate, centered on the hand. */
export const PLATE = defineSprite({
  name: 'prop.workout.plate',
  origin: [4, 4],
  rows: [
    '..kkkkk..',
    '.kGGGGGk.',
    'kGGgggGGk',
    'kGgGGGgGk',
    'kGgGkGgGk',
    'kGgGGGgGk',
    'kGGgggGGk',
    '.kGGGGGk.',
    '..kkkkk..',
  ],
});

/** A treadmill seen from the side, its console at the front (right). Origin: the ground point. */
export const TREADMILL = defineSprite({
  name: 'prop.workout.treadmill',
  origin: [24, 31],
  rows: [
    '...........................................kkkkkkk', // 0
    '...........................................kcccGrk',
    '...........................................kGGGGGk',
    '...........................................kGGGGGk',
    '...........................................kkkkkkk',
    '......................................kkkkkk...kg.', // 5
    '..............................................kg..',
    '..............................................kg..',
    '..............................................kg..',
    '..............................................kg..',
    '.............................................kg...', // 10
    '.............................................kg...',
    '.............................................kg...',
    '.............................................kg...',
    '............................................kg....',
    '............................................kg....', // 15
    '............................................kg....',
    '............................................kg....',
    '...........................................kg.....',
    '...........................................kg.....',
    '...........................................kg.....', // 20
    '...........................................kg.....',
    '..........................................kg......',
    '..........................................kg......',
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk....',
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk....', // 25
    'kGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGk....',
    'kGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGk....',
    'kGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGk....',
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk....',
    '.kk........................................kk.....', // 30
    '..................................................',
  ],
});

/** The marks on the belt, moving between two frames. */
export const BELT_1 = defineSprite({
  name: 'prop.workout.belt.1',
  origin: [22, 0],
  rows: [
    'g.....g.....g.....g.....g.....g.....g',
  ],
});

export const BELT_2 = defineSprite({
  name: 'prop.workout.belt.2',
  origin: [19, 0],
  rows: [
    'g.....g.....g.....g.....g.....g.....g',
  ],
});

// --- Pull-ups: the bar is in front of the pet and everything on it (only the sulk lines go over
// it). The pet moves up with the frame offset; its hands stay on the bar, its x never changes.
// At the top only the screwed-shut eyes show over the bar: the mouth, behind it, isn't drawn.

/** How far up the pet is: hanging (the bar above the head), halfway, chin over the bar. */
const PULL_UP = { down: -5, mid: -14, up: -22 } as const;
const PULL_UP_ARMS = { down: ARMS_HANG, mid: ARMS_HANG_MID, up: ARMS_HANG_UP } as const;

/** The ill pet's skull stays still beside the frame while the pet goes up and down. From its usual place on a standing pet. */
const PULL_UP_SKULL: Point = [17, -14];

const pullUp = (at: keyof typeof PULL_UP): PoseFrame => ({
  body: front(PULL_UP_ARMS[at], [], true),
  eyes: at === 'up' ? 'squint' : 'open',
  offset: [0, PULL_UP[at]],
  hides: at === 'up' ? ['cane', 'darkCircles', 'mouth'] : ['cane'],
  skull: [PULL_UP_SKULL[0], PULL_UP_SKULL[1] - PULL_UP[at]],
  props: [{ layer: 'propFront', id: PULL_UP_BAR.name, anchor: 'ground' }],
});
export const PULL_UPS: PoseFrame[] = [pullUp('down'), pullUp('mid'), pullUp('up'), pullUp('mid')];

// --- Bench press: the side-view pet turned a quarter counterclockwise (head left, face up), on
// the bench, pushing the barbell (seen end-on: a plate in its hand) up and down.

const ON_THE_BENCH: Point = [12, -23];
/**
 * The sulk lines, from the turned head top: upright, centered over the top of the head (on the
 * left), just touching it.
 */
const BENCH_SULK_LINES: Point = [6, -11];

const benchPress = (up: boolean): PoseFrame => ({
  view: 'side',
  turn: 'ccw',
  body: [{ id: SIDE_LEGS.name }, { id: SIDE_TRUNK.name }, { id: (up ? SIDE_ARMS_PRESS_UP : SIDE_ARMS_PRESS).name }],
  eyes: 'open',
  offset: ON_THE_BENCH,
  sulkLines: BENCH_SULK_LINES,
  hides: ['cane'],
  props: [
    { layer: 'propBack', id: BENCH.name, anchor: 'ground' },
    { layer: 'propFront', id: PLATE.name, anchor: 'handR' },
  ],
});
export const BENCH_PRESS: PoseFrame[] = [benchPress(false), benchPress(true), benchPress(true), benchPress(false)];

// --- Treadmill: the side-view walk (walk.ts), raised onto the belt, whose marks move. The near
// hand is free, so the cane shows.

const ON_THE_TREADMILL: Point = [0, -5];
const BELT_OFFSET: Point = [0, -6];

const treadmill = (step: number): PoseFrame => ({
  ...walkStep(step),
  offset: ON_THE_TREADMILL,
  skull: SKULL_ON_THE_LEFT, // the console is on the right
  props: [
    { layer: 'propBack', id: TREADMILL.name, anchor: 'ground' },
    { layer: 'propBack', id: (step % 2 ? BELT_2 : BELT_1).name, anchor: 'ground', offset: BELT_OFFSET },
  ],
});
export const TREADMILL_STEPS: PoseFrame[] = [0, 1, 2, 3].map(treadmill);

/** How long each exercise lasts in the loop. */
export const WORKOUT_PART_MS = 4000;

/** 24 frames (12 s), looped: 4 s of pull-ups, 4 s of bench press, 4 s on the treadmill. */
export const WORKOUT_POSE: Animation = {
  name: 'pose.workout',
  frames: sequence([
    { frames: PULL_UPS, ms: WORKOUT_PART_MS },
    { frames: BENCH_PRESS, ms: WORKOUT_PART_MS },
    { frames: TREADMILL_STEPS, ms: WORKOUT_PART_MS },
  ]),
};

// =====================================================================================
// Arts
// =====================================================================================

/** An orange acoustic guitar held across the body, neck to the left. Drawn among the body parts, between the trunk and the arms. Origin: the pet origin. */
export const GUITAR = defineSprite({
  name: 'prop.arts.guitar',
  origin: [20, 11],
  rows: [
    'kkkk............................', // 0
    'kgNkkkkkkk................kkkk..',
    'kNgkNNNNNNkkkkkk......k..kooook.',
    'kkkkkkkkkkNNNNNNkkkkkkokkooooNok',
    '..........kkkkkkNNNNooookkoooNok',
    '................kkkkooookkoooNok', // 5
    '...................koooooooooook',
    '....................kkokkkooook.',
    '......................k...kkkk..',
    '................................',
    '................................', // 10
    '................................',
  ],
});

/** The fretting arm under the neck, the hand over it; the strumming forearm across the body to the sound hole. */
export const ARMS_GUITAR = defineSprite({
  name: 'gnocchi.arms.guitar',
  origin: [16, 31],
  anchors: { handL: [1, 22], handR: [22, 23] },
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
    '...........................k....',
    '............................k...', // 20
    '.kk.........................k...',
    'kwwk.................kk...kk....',
    'kwwk................kwwkkk......',
    '.kk...k.............kwwk........',
    '..kkkk...............kk.........', // 25
    '................................',
    '................................',
    '................................',
    '................................',
    '................................', // 30
    '................................',
  ],
});

/** The fretting arm under the neck, the hand over it; the strumming forearm across the body to the sound hole, fit. */
export const ARMS_GUITAR_FIT = defineSprite({
  name: 'gnocchi.arms.guitar.fit',
  origin: [16, 31],
  anchors: { handL: [1, 22], handR: [22, 23] },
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
    '...........................kk...',
    '............................kk..', // 20
    '.kk.........................kk..',
    'kwwk.................kk...kk....',
    'kwwk................kwwkkk......',
    '.kk.kkk.............kwwk........',
    '..kkkk...............kk.........', // 25
    '..kk............................',
    '................................',
    '................................',
    '................................',
    '................................', // 30
    '................................',
  ],
});

/** Strumming: the right hand 2 px lower. */
export const ARMS_GUITAR_STRUM = defineSprite({
  name: 'gnocchi.arms.guitar.strum',
  origin: [16, 31],
  anchors: { handL: [1, 22], handR: [22, 25] },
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
    '...........................k....',
    '............................k...', // 20
    '.kk.........................k...',
    'kwwk......................kk....',
    'kwwk.....................k......',
    '.kk...k..............kk.........',
    '..kkkk..............kwwkk.......', // 25
    '....................kwwk........',
    '.....................kk.........',
    '................................',
    '................................',
    '................................', // 30
    '................................',
  ],
});

/** Strumming: the right hand 2 px lower, fit. */
export const ARMS_GUITAR_STRUM_FIT = defineSprite({
  name: 'gnocchi.arms.guitar.strum.fit',
  origin: [16, 31],
  anchors: { handL: [1, 22], handR: [22, 25] },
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
    '...........................kk...',
    '............................kk..', // 20
    '.kk.........................kk..',
    'kwwk......................kk....',
    'kwwk.....................k......',
    '.kk.kkk..............kk.........',
    '..kkkk..............kwwkk.......', // 25
    '..kk................kwwk........',
    '.....................kk.........',
    '................................',
    '................................',
    '................................', // 30
    '................................',
  ],
});

/** Music notes rising on the right. */
export const NOTE_1 = defineSprite({
  name: 'prop.arts.note.1',
  origin: [0, 4],
  rows: [
    '..kk',
    '..kk',
    '..k.',
    'kkk.',
    'kk..',
  ],
});

export const NOTE_2 = defineSprite({
  name: 'prop.arts.note.2',
  origin: [0, 4],
  rows: [
    '.kkkk',
    '.k..k',
    '.k..k',
    'kk.kk',
    'kk.kk',
  ],
});

// From Art 3 (5.6), some notes are pink or gold: no black outline, 2-px strokes in the color with
// a darker side (purple on the pink, orange on the gold) and a white glint on the heads. Bigger
// than the black ones; the origin is still the bottom left.

/** F: the color, D: its shade, W: the glint. */
const EIGHTH_NOTE = [
  '..FD..',
  '..FFD.',
  '..FD.D',
  '..FD..',
  '..FD..',
  'WFFD..',
  'FFDD..',
  '.DD...',
];
const BEAMED_NOTES = [
  '.FFFFFD',
  '.FDDDFD',
  '.FD..FD',
  '.FD..FD',
  'WFD.WFD',
  'FFD.FFD',
  '.DD..DD',
];
const NOTE_COLORS = {
  pink: { F: 'p', D: 'm', W: 'w' },
  gold: { F: 'y', D: 'o', W: 'w' },
} as const;

/** A template's rows with its placeholder letters replaced by palette keys. */
const paint = (rows: readonly string[], colors: Readonly<Record<string, string>>): string[] =>
  rows.map((r) => [...r].map((c) => colors[c] ?? c).join(''));

const colorNote = (name: string, rows: readonly string[], color: keyof typeof NOTE_COLORS): Sprite =>
  defineSprite({ name, origin: [0, rows.length - 1], rows: paint(rows, NOTE_COLORS[color]) });

export const NOTE_1_PINK = colorNote('prop.arts.note.1.pink', EIGHTH_NOTE, 'pink');
export const NOTE_1_GOLD = colorNote('prop.arts.note.1.gold', EIGHTH_NOTE, 'gold');
export const NOTE_2_PINK = colorNote('prop.arts.note.2.pink', BEAMED_NOTES, 'pink');
export const NOTE_2_GOLD = colorNote('prop.arts.note.2.gold', BEAMED_NOTES, 'gold');

// At Art 5 (5.6), butterflies flutter around the music: wings open, then beating (smaller), every
// other frame. Origin at the middle of the body.

const butterfly = (name: string, rows: readonly string[], colors: Readonly<Record<string, string>>): Sprite =>
  defineSprite({ name, origin: [4, 4], rows: paint(rows, colors) });

/** O: the wings, Y: their spots, W: the white tips. */
const BUTTERFLY_OPEN = [
  '.k.....k.',
  '..k...k..',
  '.kkk.kkk.',
  'kWOOkOOWk',
  'kOYOkOYOk',
  '.kkOkOkk.',
  '..kOkOk..',
  '...k.k...',
];
const BUTTERFLY_BEAT = [
  '.........',
  '..k...k..',
  '...k.k...',
  '..kk.kk..',
  '.kOOkOOk.',
  '.kOYkYOk.',
  '..kOkOk..',
  '...k.k...',
];
const BUTTERFLY_COLORS = {
  orange: { O: 'o', Y: 'y', W: 'w' },
  blue: { O: 'c', Y: 'u', W: 'w' },
  pink: { O: 'p', Y: 'm', W: 'w' },
} as const;
type ButterflyColor = keyof typeof BUTTERFLY_COLORS;

/** Each butterfly with its wings open, then beating. */
const butterflyPair = (color: ButterflyColor): readonly [Sprite, Sprite] => [
  butterfly(`prop.arts.butterfly.${color}`, BUTTERFLY_OPEN, BUTTERFLY_COLORS[color]),
  butterfly(`prop.arts.butterfly.${color}.beat`, BUTTERFLY_BEAT, BUTTERFLY_COLORS[color]),
];
export const BUTTERFLIES: Record<ButterflyColor, readonly [Sprite, Sprite]> = {
  orange: butterflyPair('orange'),
  blue: butterflyPair('blue'),
  pink: butterflyPair('pink'),
};

/** An easel standing at the right, a blank canvas on it (no left outline, like the painted ones). */
export const EASEL = defineSprite({
  name: 'prop.arts.easel',
  origin: [0, 0],
  rows: [
    '.........N..........', // 0
    '.........N..........',
    '.kkkkkkkkkkkkkkkkkk.',
    '.wwwwwwwwwwwwwwwwwk.',
    '.wwwwwwwwwwwwwwwwwk.',
    '.wwwwwwwwwwwwwwwwwk.', // 5
    '.wwwwwwwwwwwwwwwwwk.',
    '.wwwwwwwwwwwwwwwwwk.',
    '.wwwwwwwwwwwwwwwwwk.',
    '.wwwwwwwwwwwwwwwwwk.',
    '.wwwwwwwwwwwwwwwwwk.', // 10
    '.wwwwwwwwwwwwwwwwwk.',
    '.wwwwwwwwwwwwwwwwwk.',
    '.wwwwwwwwwwwwwwwwwk.',
    '.wwwwwwwwwwwwwwwwwk.',
    '.wwwwwwwwwwwwwwwwwk.', // 15
    '.kkkkkkkkkkkkkkkkkk.',
    'nnnnnnnnnnnnnnnnnnnn',
    'NNNNNNNNNNNNNNNNNNNN',
    '...n.....N......n...',
    '...n.....N......n...', // 20
    '...n.....N......n...',
    '..n......N......nn..',
    '..n......N.......n..',
    '..n......N.......n..',
    '..n......N.......n..', // 25
    '..n......N.......n..',
    '.n.......N.......nn.',
    '.n.......N.......nn.',
    '.n.......N.......nn.',
    '.n.......N.......nn.', // 30
  ],
});

/** The canvas filling in: sky and grass, then the sun, then a flower. */
export const CANVAS_1 = defineSprite({
  name: 'prop.arts.canvas.1',
  origin: [0, 0],
  rows: [
    'cccccccccccccccc', // 0
    'cccccccccccccccc',
    'cccccccccccccccc',
    'cccccccccccccccc',
    'cccccccccccccccc',
    'cccccccccccccccc', // 5
    'cccccccccccccccc',
    'cccccccccccccccc',
    'llllllllllllllll',
    'llllllllllllllll',
    'llllllllllllllll', // 10
    'llllllllllllllll',
    'llllllllllllllll',
  ],
});

export const CANVAS_2 = defineSprite({
  name: 'prop.arts.canvas.2',
  origin: [0, 0],
  rows: [
    'cccccccccccccccc', // 0
    'ccccccccccccyycc',
    'cccccccccccyyyyc',
    'cccccccccccyyyyc',
    'ccccccccccccyycc',
    'cccccccccccccccc', // 5
    'cccccccccccccccc',
    'cccccccccccccccc',
    'llllllllllllllll',
    'llllllllllllllll',
    'llllllllllllllll', // 10
    'llllllllllllllll',
    'llllllllllllllll',
  ],
});

export const CANVAS_3 = defineSprite({
  name: 'prop.arts.canvas.3',
  origin: [0, 0],
  rows: [
    'cccccccccccccccc', // 0
    'ccccccccccccyycc',
    'cccccccccccyyyyc',
    'cccccrcccccyyyyc',
    'ccccryrcccccyycc',
    'cccccrcccccccccc', // 5
    'cccccLcccccccccc',
    'ccccLLcccccccccc',
    'lllllLllllllllll',
    'llllllllllllllll',
    'llllllllllllllll', // 10
    'llllllllllllllll',
    'llllllllllllllll',
  ],
});

/** From Art 3 (5.6): a landscape filling in: the sky and the mountains, then the hills, the lake and a tree, then the sun, a house and flowers. */
export const CANVAS_ART3_1 = defineSprite({
  name: 'prop.arts.canvas.art3.1',
  origin: [0, 0],
  rows: [
    'cccccccccccccccccccccccccccc', // 0
    'cccccccccccccccccccccccccccc',
    'ccwwwccccccccccccccccccccccc',
    'cwwwwwwccccccccccccccccccccc',
    'cccccccccccgcccccccccccccccc',
    'ccccccccccgwgccccccccccccccc', // 5
    'cccccgcccgwwgGccccgccccccccc',
    'ccccgwgGgggwgGGGcgggGccccccc',
    'gggggggGggggggGGGggggGGccccc',
    'ggggggggGgggggggGGgggGGGGGGc',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwww', // 10
    'wwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwww', // 15
    'wwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwww',
  ],
});

export const CANVAS_ART3_2 = defineSprite({
  name: 'prop.arts.canvas.art3.2',
  origin: [0, 0],
  rows: [
    'cccccccccccccccccccccccccccc', // 0
    'cccccccccccccccccccccccccccc',
    'ccwwwccccccccccccccccccccccc',
    'cwwwwwwccccccccccccccccccccc',
    'cccccccccccgcccccccccccccccc',
    'ccccccccccgwgccccccccccccccc', // 5
    'cccccgcccgwwgGccccgccccccccc',
    'ccccgwgGgggwgGGGcgggGccccccc',
    'cLLggggGggggggGGGggggGGccccc',
    'LlLLggggGgggggggGGgggcGccccc',
    'LlLLlllgggggggGGllllllllllll', // 10
    'LLLLllllllllllllllllllllllll',
    'LLLLllllluuuuuuuulllllllllll',
    'llllllllucuuuuuuuullllllllll',
    'llllllllluuuuuucuullllllllll',
    'llllllllllllllllllllllllllll', // 15
    'lllllllLlllllllllllllllllLll',
    'lLlLllllllllllllLlllllllllll',
    'llllllLlllllllllllllLlllllll',
    'llllllllllllLllllllllllllLll',
  ],
});

export const CANVAS_ART3_3 = defineSprite({
  name: 'prop.arts.canvas.art3.3',
  origin: [0, 0],
  rows: [
    'cccccccccccccccccccccccccccc', // 0
    'ccccccccccccccccccccccyyyccc',
    'ccwwwccccccccccccccccyyyyycc',
    'cwwwwwwccccccccccccccyyyyocc',
    'cccccccccccgccccccccccyooccc',
    'ccccccccccgwgccccccccccccccc', // 5
    'cccccgcccgwwgGccccgccccccccc',
    'ccccgwgGgggwgGGGcgggGccccccc',
    'cLLggggGggggggGGGggggGGccccc',
    'LlLLggggGgggggggGGggggGrRccc',
    'LlLLlllgggggggGGlllllrrrRlll', // 10
    'LLLLlllllllllllllllllrrrrRRl',
    'LLLLllllluuuuuuuullllwwwwell',
    'lnllllllucuuuuuuuulllwncwell',
    'lnllllllluuuuuucuullllnwwell',
    'llllllllllllllllllllllllllll', // 15
    'llrllllLllllllllpllllllllLll',
    'lLyLllllllllllllLlllyllllrll',
    'llllllLllllllwllllllLlllllll',
    'llllllllllllLllllllllllllLll',
  ],
});

/**
 * At Art 5 (5.6): the Mona Lisa, 30×44, turned slightly to the left, lit from the upper left, the
 * in-between tones dithered (checkers of two palette colors). It fills in: the hazy landscape
 * (crags, a lake, a winding road, a bridge), then her dark hair, dark dress and golden sleeves around
 * a blank face, neck and hands, then the face (heavy-lidded eyes, the nose's shadow, the smile), the
 * neck and chest, and the folded hands.
 */
export const CANVAS_ART5_1 = defineSprite({
  name: 'prop.arts.canvas.art5.1',
  origin: [0, 0],
  rows: [
    'cecececececececececececececece', // 0
    'ececececececececececececececec',
    'cecececececececececececececece',
    'ecececececececwwececececeeecec',
    'cecececececwwwwwwwcececeewcece',
    'ecececececwwwwwwwwwcwcecwcwcec', // 5
    'cececececwwwwwwwwwwwewcwcLeeee',
    'ececececewwwwwwwwwwweeeeLgeewc',
    'cececececwwwwwwwwwwwweeegLgwcw',
    'ececececwwwwwwwwwwwwwcwgLgecLe',
    'cececeeewwwwwwwwwwwwwLcLgLgLge', // 10
    'ecwceewewwwwwwwwwwwwwgLgLgLgLc',
    'cwewcwcwwwwwwwwwwwwwwwgLgLgLgL',
    'eeeewcLcwwwwwwwwwwwwwwLgLgLgLg',
    'eegeeLcLewwwwwwwwwwwwLgLgLgLgL',
    'wgLgecLgewwwwwwwwwwwwgLgLgLgLg', // 15
    'cLgLcLgLwwwwwwwwwwwwwwLLLLLLgL',
    'LgLgLgLgwwwwwwwwwwwwwwNLLgNLLg',
    'gLgLgLgLwwwwwwwwwwwwwwLLLNLLLL',
    'wewewewewwwwwwwwwwwwwwNLNLLLNL',
    'ewewewewwwwwwwwwwwwwwwLnnnnnnn', // 20
    'NLNLneNwwwwwwwwwwwwwwwwnnnnnnn',
    'LNLNewLwwwwwwwwwwwwwwwwwNnnNnn',
    'NLNwwwwwwwwwwwwwwwwwwwwwwwNNNN',
    'LnwwwwwwwwwwwwwwwwwwwwwwwwwNNN',
    'nwwwwwwwwwwwwwwwwwwwwwwwwwwwNN', // 25
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwN',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwww', // 30
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwww', // 35
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwww', // 40
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
  ],
});

export const CANVAS_ART5_2 = defineSprite({
  name: 'prop.arts.canvas.art5.2',
  origin: [0, 0],
  rows: [
    'cecececececececececececececece', // 0
    'ececececececececececececececec',
    'cecececececececececececececece',
    'ecececececececkkececececeeecec',
    'cecececececNkNkkkkcececeewcece',
    'ecececececNkNkkkkkkcwcecwcwcec', // 5
    'cececececnkNNwwwwkkkewcwcLeeee',
    'ececececeNNkwwwwwwkkeeeeLgeewc',
    'cececececNkNwwwwwwwkkeeegLgwcw',
    'ececececNkNwwwwwwwwkkcwgLgecLe',
    'cececeeekNNwwwwwwwwkkLcLgLgLge', // 10
    'ecwceeweNkNwwwwwwwwkkgLgLgLgLc',
    'cwewcwcwkkNwwwwwwwwkkkgLgLgLgL',
    'eeeewcLckNNwwwwwwwwkkkLgLgLgLg',
    'eegeeLcLeNNwwwwwwwwkkLgLgLgLgL',
    'wgLgecLgekNwwwwwwwwkkgLgLgLgLg', // 15
    'cLgLcLgLNkkNwwwwwwkkkkLLLLLLgL',
    'LgLgLgLgkkkkwwwwwwkkkkNLLgNLLg',
    'gLgLgLgLkkkkwwwwwNkkkkLLLNLLLL',
    'wewewewekkkkwwwwwwkkkkNLNLLLNL',
    'ewewewewkkkwwwwwwwkkkkLnnnnnnn', // 20
    'NLNLneNkkwwwwwwwwwwwkkknnnnnnn',
    'LNLNeNLkwwwwwwwwwwwwwkkNNnnNnn',
    'NLNNNNnwwwwwwwwwwwwwwwnNNNNNNN',
    'LnNNNNNonwwwwwwwwwwwnoNNNNNNNN',
    'nNNNNNNNnnnwwwwwwwnnnNNNNNNNNN', // 25
    'NNNnNNNNNNnononononNNNNNNnNNNN',
    'NNneNNNNNNNNNnnnNNNNNNNkNnnkNk',
    'NneNNNNNNNNNNNNNNNNNNNNNkNNNkN',
    'nenNNNNNNNNNNNNNNNNNNNNkNknenk',
    'ennNNNNNNNNNNNNNNNNNNNNNkNenNn', // 30
    'enneNNNNNNNNNNNNNNNNNNNkNknNnn',
    'nneennNNNNNNNNNNNNNNNNNNkNNNnn',
    'neeennneNNNNNNNNNNNNNNNkNkNNnn',
    'eeennnnneeNNNNwwwwNNNNNNkNkNNn',
    'NeeennneenneNwwwwwwwNNNkNkNNne', // 35
    'NNNnnneennewwwwwwwwwwwkNkNknen',
    'NNNNNNnnnenwwwwwwwwwwwNkNkNnnN',
    'NNNNNNNNeennwwwwwwwwwnenneenne',
    'NNNNNNNNNNnnnwwwwwwwwwneennnne',
    'NNNNNNNNNNNNNwwwwwwwwwweennnee', // 40
    'NNNNNNNNNNNNNNwwwwwwwwwennnnne',
    'NNNNNNNNNNNNNNNNNNNNNNkNkNkNkN',
    'NNNNNNNNNNNNNNNNNNNNNNNkNkNkNk',
  ],
});

export const CANVAS_ART5_3 = defineSprite({
  name: 'prop.arts.canvas.art5.3',
  origin: [0, 0],
  rows: [
    'cecececececececececececececece', // 0
    'ececececececececececececececec',
    'cecececececececececececececece',
    'ecececececececkkececececeeecec',
    'cecececececNkNkkkkcececeewcece',
    'ecececececNkNkkkkkkcwcecwcwcec', // 5
    'cececececnkNNeeeekkkewcwcLeeee',
    'ececececeNNkeeeeeekkeeeeLgeewc',
    'cececececNkNeeeeeeekkeeegLgwcw',
    'ececececNkNnneeennnkkcwgLgecLe',
    'cececeeekNNnNeeeeNekkLcLgLgLge', // 10
    'ecwceeweNkNeeeeeeenkkgLgLgLgLc',
    'cwewcwcwkkNeeeeneeekkkgLgLgLgL',
    'eeeewcLckNNeeeeeeenkkkLgLgLgLg',
    'eegeeLcLeNNeeneeneekkLgLgLgLgL',
    'wgLgecLgekNeeenneenkkgLgLgLgLg', // 15
    'cLgLcLgLNkkNeeeeenkkkkLLLLLLgL',
    'LgLgLgLgkkkkneeennkkkkNLLgNLLg',
    'gLgLgLgLkkkkennnnNkkkkLLLNLLLL',
    'wewewewekkkkeenennkkkkNLNLLLNL',
    'ewewewewkkkeeeenenkkkkLnnnnnnn', // 20
    'NLNLneNkkeeeeeeeeenekkknnnnnnn',
    'LNLNeNLkeeeeeeeeeeenekkNNnnNnn',
    'NLNNNNneneeeeeeeeenenenNNNNNNN',
    'LnNNNNNonneeeeeeenennoNNNNNNNN',
    'nNNNNNNNnnneeeeeeennnNNNNNNNNN', // 25
    'NNNnNNNNNNnononononNNNNNNnNNNN',
    'NNneNNNNNNNNNnnnNNNNNNNkNnnkNk',
    'NneNNNNNNNNNNNNNNNNNNNNNkNNNkN',
    'nenNNNNNNNNNNNNNNNNNNNNkNknenk',
    'ennNNNNNNNNNNNNNNNNNNNNNkNenNn', // 30
    'enneNNNNNNNNNNNNNNNNNNNkNknNnn',
    'nneennNNNNNNNNNNNNNNNNNNkNNNnn',
    'neeennneNNNNNNNNNNNNNNNkNkNNnn',
    'eeennnnneeNNNNeneeNNNNNNkNkNNn',
    'NeeennneenneNeeeeeeeNNNkNkNNne', // 35
    'NNNnnneenneneeeeeeeeenkNkNknen',
    'NNNNNNnnneneeeeeeeeennNkNkNnnN',
    'NNNNNNNNeennnnnnnnnnnnenneenne',
    'NNNNNNNNNNnnneeeeeeennneennnne',
    'NNNNNNNNNNNNNneeeeeeeeeeennnee', // 40
    'NNNNNNNNNNNNNNnenenennnennnnne',
    'NNNNNNNNNNNNNNNNNNNNNNkNkNkNkN',
    'NNNNNNNNNNNNNNNNNNNNNNNkNkNkNk',
  ],
});

/**
 * A bigger easel for a bigger canvas (from Art 3), drawn like the small one: the mast over the top,
 * the canvas outlined at the top, right and bottom (`canvasRows` rows in all), then the ledge and
 * the three legs spreading out.
 */
function easelRows(width: number, height: number, legs: number): string[] {
  const w = width + 3; // a blank column, the canvas, its outline, a blank column
  const mast = Math.floor(w / 2) - 1;
  const row = (fill: (x: number) => string) => Array.from({ length: w }, (_, x) => fill(x)).join('');
  const edge = row((x) => (x > 0 && x < w - 1 ? 'k' : '.'));
  return [
    row((x) => (x === mast ? 'N' : '.')),
    row((x) => (x === mast ? 'N' : '.')),
    edge,
    ...Array.from({ length: height }, () => row((x) => (x === 0 || x === w - 1 ? '.' : x === w - 2 ? 'k' : 'w'))),
    edge,
    row(() => 'n'),
    row(() => 'N'),
    ...Array.from({ length: legs }, (_, j) => {
      const spread = Math.floor((j * 3) / legs);
      return row((x) =>
        x === 3 - spread || x === w - 4 + spread || (spread === 2 && x === w - 3) ? 'n' : x === mast ? 'N' : '.',
      );
    }),
  ];
}
/** The mast, the canvas and its outline: the rows above the ledge. */
const canvasRows = (height: number) => height + 4;

/** From Art 3: a landscape canvas, 28×20. */
export const EASEL_ART3 = defineSprite({ name: 'prop.arts.easel.art3', origin: [0, 0], rows: easelRows(28, 20, 12) });

const ART5_ROWS = easelRows(30, 44, 13);
/**
 * At Art 5: a portrait canvas, 30×44. Too tall for one prop (`PROP_MAX`), so the easel is in two
 * pieces: the mast and the canvas, then the stand (the ledge and the legs) right under it.
 */
export const EASEL_ART5 = defineSprite({
  name: 'prop.arts.easel.art5',
  origin: [0, 0],
  rows: ART5_ROWS.slice(0, canvasRows(44)),
});
export const EASEL_ART5_STAND = defineSprite({
  name: 'prop.arts.easel.art5.stand',
  origin: [0, 0],
  rows: ART5_ROWS.slice(canvasRows(44)),
});

/** The left arm down with the palette, the right one reaching to the canvas. */
export const ARMS_PAINT = defineSprite({
  name: 'gnocchi.arms.paint',
  origin: [16, 31],
  anchors: { handL: [1, 21], handR: [30, 17] },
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
    '.............................kk.',
    '............................kwwk',
    '....k......................kkwwk',
    '...k.........................kk.',
    '.kk.............................', // 20
    'kwwk............................',
    'kwwk............................',
    '.kk.............................',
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

/** The left arm down with the palette, the right one reaching to the canvas, fit. */
export const ARMS_PAINT_FIT = defineSprite({
  name: 'gnocchi.arms.paint.fit',
  origin: [16, 31],
  anchors: { handL: [1, 21], handR: [30, 17] },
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
    '.............................kk.',
    '....k.....................kkkwwk',
    '...kk......................kkwwk',
    '..kk.........................kk.',
    '.kk.............................', // 20
    'kwwk............................',
    'kwwk............................',
    '.kk.............................',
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

/** Dabbing: the right hand 1 px up. */
export const ARMS_PAINT_DAB = defineSprite({
  name: 'gnocchi.arms.paint.dab',
  origin: [16, 31],
  anchors: { handL: [1, 21], handR: [30, 16] },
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
    '.............................kk.', // 15
    '............................kwwk',
    '............................kwwk',
    '....k......................kkkk.',
    '...k............................',
    '.kk.............................', // 20
    'kwwk............................',
    'kwwk............................',
    '.kk.............................',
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

/** Dabbing: the right hand 1 px up, fit. */
export const ARMS_PAINT_DAB_FIT = defineSprite({
  name: 'gnocchi.arms.paint.dab.fit',
  origin: [16, 31],
  anchors: { handL: [1, 21], handR: [30, 16] },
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
    '.............................kk.', // 15
    '............................kwwk',
    '....k.....................kkkwwk',
    '...kk......................kkkk.',
    '..kk............................',
    '.kk.............................', // 20
    'kwwk............................',
    'kwwk............................',
    '.kk.............................',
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

/** The palette, over the left hand. */
export const PALETTE_BOARD = defineSprite({
  name: 'prop.arts.palette',
  origin: [6, 2],
  rows: [
    '.kkkkkk..',
    'keeeeeekk',
    'kereeueek',
    'keyeelek.',
    '.kkkkkkk.',
  ],
});

/** The brush in the right hand, its tip in the color being painted. */
const brush = (color: PaletteKey): Sprite =>
  defineSprite({
    name: `prop.arts.brush.${color}`,
    origin: [0, 4],
    rows: [`....${color}`, '...g.', '..n..', '.n...', 'n....'],
  });
export const BRUSH_BLUE = brush('u');
export const BRUSH_YELLOW = brush('y');
export const BRUSH_RED = brush('r');
export const BRUSH_GREEN = brush('l');
export const BRUSH_DARK = brush('N');
export const BRUSH_SKIN = brush('e');

// --- Music by Art (5.6, 5.8): black notes, pink and gold ones from Art 3, butterflies too at Art 5.

/** The Art levels that change the arts and busking poses (`ART_POSES` in constants.ts): below 3, from 3, at 5. */
export type ArtLevel = 0 | 3 | 5;

/**
 * The note of a slot (each side has two, rising in turn) at its `rise`-th rise. Below Art 3, both
 * are black: ♪ then ♫ on the right, ♫ then ♪ on the left. From Art 3 the first slot of each side
 * is colored instead, changing at every rise (pink ♪ and gold ♫ on the right, gold ♪ and pink ♫ on
 * the left), and the second stays black.
 */
export function musicNote(art: ArtLevel, side: 'right' | 'left', slot: 0 | 1, rise: number): Sprite {
  const black = side === 'right' ? [NOTE_1, NOTE_2] : [NOTE_2, NOTE_1];
  if (art === 0 || slot === 1) return black[slot]!;
  const colored = side === 'right' ? [NOTE_1_PINK, NOTE_2_GOLD] : [NOTE_1_GOLD, NOTE_2_PINK];
  return colored[rise % 2]!;
}

/**
 * The butterflies' loops, from the pet's place on the ground (so the head shake doesn't move them):
 * an orange one at the upper left, a blue one at the upper right, a pink one high over the head,
 * each going around its loop in 12 frames (6 s), out of step, the blue one the other way round.
 */
const LOOP: readonly Point[] = [
  [10, 0],
  [9, 2],
  [5, 3],
  [0, 4],
  [-5, 3],
  [-9, 2],
  [-10, 0],
  [-9, -2],
  [-5, -3],
  [0, -4],
  [5, -3],
  [9, -2],
];
const FLIGHTS: readonly { color: keyof typeof BUTTERFLIES; center: Point; start: number; reverse: boolean }[] = [
  { color: 'orange', center: [-40, -50], start: 0, reverse: false },
  { color: 'blue', center: [40, -48], start: 5, reverse: true },
  { color: 'pink', center: [0, -62], start: 9, reverse: false },
];

/** The butterflies at frame `i`: each beats its wings every other frame, out of step with the next. */
export function butterflies(i: number): PropPart[] {
  return FLIGHTS.map(({ color, center, start, reverse }, n) => {
    const step = (reverse ? LOOP.length - (i % LOOP.length) : i) + start;
    const [dx, dy] = LOOP[step % LOOP.length]!;
    const sprite = BUTTERFLIES[color][(i + n) % 2]!;
    return { layer: 'propFront', id: sprite.name, anchor: 'ground', offset: [center[0] + dx, center[1] + dy] };
  });
}

// --- Guitar: the guitar between the trunk and the arms, both on the front layer, so the hands
// are over it. Two notes rise on the right, one after the other, and the pet sings.

/** A note's place on its way up, from the head top. */
const NOTE_PATH: readonly Point[] = [
  [13, 2],
  [15, -2],
  [14, -6],
];

const guitar = (frame: number, art: ArtLevel): PoseFrame => {
  // Each note rises for 3 frames, then rests for 3; the second one is 3 frames behind.
  const notes = [
    { note: musicNote(art, 'right', 0, Math.floor(frame / 6)), step: frame % 6 },
    { note: musicNote(art, 'right', 1, Math.floor((frame + 3) / 6)), step: (frame + 3) % 6 },
  ].filter(({ step }) => step < NOTE_PATH.length);
  return {
    body: [
      { id: LEGS.name },
      { id: TRUNK.name },
      { id: GUITAR.name, prop: true, front: true },
      { id: (frame % 2 ? ARMS_GUITAR_STRUM : ARMS_GUITAR).name, front: true },
    ],
    eyes: frame % 6 === 5 ? 'closed' : 'open',
    ...(frame % 4 < 2 ? { mouth: 'open' as const } : {}),
    hides: ['cane'],
    skull: SKULL_ON_THE_LEFT, // the notes rise on the right
    props: [
      ...notes.map(({ note, step }): PropPart => ({ layer: 'propFront', id: note.name, anchor: 'headTop', offset: NOTE_PATH[step] })),
      ...(art === 5 ? butterflies(frame) : []),
    ],
  };
};
const guitarFrames = (art: ArtLevel): PoseFrame[] => Array.from({ length: 12 }, (_, i) => guitar(i, art));
export const GUITAR_FRAMES: PoseFrame[] = guitarFrames(0);

// --- Painting: the easel at the right, the palette over the left hand, the brush in the right one
// dabbing at the canvas, which fills in every 3 frames. The canvas grows with Art (5.6): a small
// one (sky and grass, sun, flower), from Art 3 a landscape, at Art 5 the Mona Lisa (dithered: the
// only sprite with more than one shade per material). Each starts
// at the brush's tip, clear of the pet.

interface Painting {
  easel: Sprite;
  /** The easel's lower piece, right under it, when it is too tall for one prop. */
  stand?: Sprite;
  /** The easel's top-left corner, from the pet's place; the canvas is 1 px right and 3 px down. */
  offset: Point;
  /** The canvas at each stage after the blank one. */
  stages: readonly [Sprite, Sprite, Sprite];
  /** The brush's tip is in the color about to be painted, at each stage from the blank one. */
  brushes: readonly [Sprite, Sprite, Sprite, Sprite];
}
const PAINTINGS: Record<ArtLevel, Painting> = {
  0: {
    easel: EASEL,
    offset: [17, -31],
    stages: [CANVAS_1, CANVAS_2, CANVAS_3],
    brushes: [BRUSH_BLUE, BRUSH_YELLOW, BRUSH_RED, BRUSH_RED],
  },
  3: {
    easel: EASEL_ART3,
    offset: [17, -38],
    stages: [CANVAS_ART3_1, CANVAS_ART3_2, CANVAS_ART3_3],
    brushes: [BRUSH_BLUE, BRUSH_GREEN, BRUSH_RED, BRUSH_RED],
  },
  5: {
    easel: EASEL_ART5,
    stand: EASEL_ART5_STAND,
    offset: [17, -63],
    stages: [CANVAS_ART5_1, CANVAS_ART5_2, CANVAS_ART5_3],
    brushes: [BRUSH_BLUE, BRUSH_DARK, BRUSH_SKIN, BRUSH_SKIN],
  },
};

const painting = (frame: number, art: ArtLevel): PoseFrame => {
  const { easel, stand, offset, stages, brushes } = PAINTINGS[art];
  const stage = Math.floor(frame / 3);
  const canvas = stage > 0 ? stages[stage - 1] : undefined;
  return {
    body: front(frame % 2 ? ARMS_PAINT_DAB : ARMS_PAINT),
    eyes: 'open',
    hides: ['cane'],
    skull: SKULL_ON_THE_LEFT, // the easel is on the right
    props: [
      { layer: 'propBack', id: easel.name, anchor: 'ground', offset },
      ...(stand
        ? [{ layer: 'propBack', id: stand.name, anchor: 'ground', offset: [offset[0], offset[1] + easel.rows.length] } as PropPart]
        : []),
      ...(canvas
        ? [{ layer: 'propBack', id: canvas.name, anchor: 'ground', offset: [offset[0] + 1, offset[1] + 3] } as PropPart]
        : []),
      { layer: 'propFront', id: brushes[stage]!.name, anchor: 'handR' },
      { layer: 'propFront', id: PALETTE_BOARD.name, anchor: 'handL' },
    ],
  };
};
const paintingFrames = (art: ArtLevel): PoseFrame[] => Array.from({ length: 12 }, (_, i) => painting(i, art));
export const PAINTING_FRAMES: PoseFrame[] = paintingFrames(0);

/** How long each art lasts in the loop. */
export const ARTS_PART_MS = 6000;

const artsPose = (name: string, guitarPart: PoseFrame[], paintingPart: PoseFrame[]): Animation => ({
  name,
  frames: sequence([
    { frames: guitarPart, ms: ARTS_PART_MS },
    { frames: paintingPart, ms: ARTS_PART_MS },
  ]),
});

/** 24 frames (12 s), looped: 6 s of guitar, 6 s of painting. */
export const ARTS_POSE: Animation = artsPose('pose.arts', GUITAR_FRAMES, PAINTING_FRAMES);
/** From Art 3: pink and gold notes, a landscape. At Art 5: butterflies too, the Mona Lisa (5.6). */
export const ARTS_ART3_POSE: Animation = artsPose('pose.arts.art3', guitarFrames(3), paintingFrames(3));
export const ARTS_ART5_POSE: Animation = artsPose('pose.arts.art5', guitarFrames(5), paintingFrames(5));

export const ACTIVITY_ANIMATIONS: Animation[] = [
  READING_POSE,
  VIDEO_GAMES_POSE,
  WORKOUT_POSE,
  ARTS_POSE,
  ARTS_ART3_POSE,
  ARTS_ART5_POSE,
];

export const ACTIVITY_SPRITES = [
  ARMS_READ,
  ARMS_READ_FIT,
  BOOK,
  PAGE_PEEL,
  PAGE_RIGHT,
  PAGE_LEFT,
  THOUGHT_DOTS_1,
  THOUGHT_DOTS_2,
  THOUGHT_BUBBLE,
  THOUGHT_POP,
  THOUGHT_SCIENCE_1,
  THOUGHT_SCIENCE_2,
  THOUGHT_SPACE_1,
  THOUGHT_SPACE_2,
  THOUGHT_LOVE_1,
  THOUGHT_LOVE_2,
  THOUGHT_LOVE_3,
  THOUGHT_LOVE_4,
  THOUGHT_LOVE_5,
  THOUGHT_LOVE_6,
  THOUGHT_LOVE_7,
  THOUGHT_FAIRY_TALE_1,
  THOUGHT_FAIRY_TALE_2,
  ARMS_GAME,
  ARMS_GAME_FIT,
  CONTROLLER,
  CONTROLLER_PRESS,
  CHAIR,
  TV,
  SCREEN_1,
  SCREEN_2,
  SCREEN_3,
  SCREEN_4,
  GLOW_1,
  GLOW_2,
  GLOW_3,
  GLOW_4,
  ARMS_HANG,
  ARMS_HANG_FIT,
  ARMS_HANG_MID,
  ARMS_HANG_MID_FIT,
  ARMS_HANG_UP,
  ARMS_HANG_UP_FIT,
  PULL_UP_BAR,
  SIDE_ARMS_PRESS,
  SIDE_ARMS_PRESS_FIT,
  SIDE_ARMS_PRESS_UP,
  SIDE_ARMS_PRESS_UP_FIT,
  BENCH,
  PLATE,
  TREADMILL,
  BELT_1,
  BELT_2,
  GUITAR,
  ARMS_GUITAR,
  ARMS_GUITAR_FIT,
  ARMS_GUITAR_STRUM,
  ARMS_GUITAR_STRUM_FIT,
  NOTE_1,
  NOTE_2,
  NOTE_1_PINK,
  NOTE_1_GOLD,
  NOTE_2_PINK,
  NOTE_2_GOLD,
  ...Object.values(BUTTERFLIES).flat(),
  EASEL,
  CANVAS_1,
  CANVAS_2,
  CANVAS_3,
  EASEL_ART3,
  CANVAS_ART3_1,
  CANVAS_ART3_2,
  CANVAS_ART3_3,
  EASEL_ART5,
  EASEL_ART5_STAND,
  CANVAS_ART5_1,
  CANVAS_ART5_2,
  CANVAS_ART5_3,
  ARMS_PAINT,
  ARMS_PAINT_FIT,
  ARMS_PAINT_DAB,
  ARMS_PAINT_DAB_FIT,
  PALETTE_BOARD,
  BRUSH_BLUE,
  BRUSH_YELLOW,
  BRUSH_RED,
  BRUSH_GREEN,
  BRUSH_DARK,
  BRUSH_SKIN,
];
