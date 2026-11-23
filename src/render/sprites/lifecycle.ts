import type { Animation, PoseFrame, PropPart } from '../animation';
import { defineSprite } from '../sprite';
import type { Point } from '../sprite';

// The lifecycle art (spec 8.1, 8.3, agreed with the user for 5g): the egg, its hatching, the
// grave and the ghost. None of it is the pet: no body parts, only props (never palette-swapped,
// and never the body keys, so the pale swap can't give a depressive pet away before hatching).
//
// Keys: k outline, w plastic and ghost, c sheen, y/o the gnocchi seen through the bag, r/R the
// label, g/G stone, n/N earth, l/L grass, p blush, o/y the halo.

/** The egg (8.1): a clear plastic bag of gnocchi pasta, tied at the top, a red label with a little gnocchi. Origin: the ground point under it, one row below its pixels (like the pet's feet). */
export const EGG = defineSprite({
  name: 'egg',
  origin: [10, 21],
  rows: [
    '.......kkkkkk.......', // 0
    '......kwwcwwck......',
    '.......kwwwck.......',
    '.......kRRRRk.......',
    '......kwwrrwck......',
    '....kkwwwwwwwwkk....', // 5
    '...kyyywwwwwwwwck...',
    '..kwyoywwyoywwwwck..',
    '.kwwwwwwwyyywwwwwck.',
    '.kwyoywyyywwyyywwck.',
    'kwwyyywyoywwyoywwwck', // 10
    'kRRRRRkkkkkkRRRRRRRk',
    'krrrrkyoyyoykrrrrrrk',
    'krrrrrkkkkkkrrrwwrrk',
    'kRRRRRRRRRRRRRRRRRRk',
    'kwwwwwwwwwwwwwwwwwck', // 15
    'kwyyywwwwwwyyywwwwck',
    'kwyoywyoywwyoywwwwck',
    'kwwwwwyyywwwwyoywwck',
    '.kwyoywwwyyywyyywck.',
    '..kkkkkkkkkkkkkkkk..', // 20
    '....................',
  ],
});

/** The bag squashed: wider and shorter, the bottom on the ground. */
export const EGG_SQUASH = defineSprite({
  name: 'egg.squash',
  origin: [10, 19],
  rows: [
    '.......kkkkkk.......', // 0
    '.......kwcwck.......',
    '.......kRRRRk.......',
    '......kwrrrrck......',
    '....kkwwwwwwwwkk....',
    '...kyyywwwwwwwwck...', // 5
    '..kwyoywwyoywwwwck..',
    '.kwwwwwwwyyyyyywwck.',
    '.kyoywwyyywwyoywwck.',
    'kwyyywwyoywwwwwwwwck',
    'kRRRRkkkkkkRRRRRRRRk', // 10
    'krrrkyoyyoykrrrrwwrk',
    'krrrrkkkkkkrrrrrrrrk',
    'kwwwwwwwwwwwwwwwwwck',
    'kyyywwwwwwwyyywwwwck',
    'kyoywwyoywwyoywwwwck', // 15
    'kwwwwwyyywwwwyoywwck',
    '.kyoywwwwyyywyyywck.',
    '..kkkkkkkkkkkkkkkk..',
    '....................',
  ],
});

/** The bag stretched: narrower and taller (the wobble, and the jump before it pops). */
export const EGG_STRETCH = defineSprite({
  name: 'egg.stretch',
  origin: [9, 22],
  rows: [
    '.......kkkk.......', // 0
    '......kwcwck......',
    '.......kwck.......',
    '.......kRRk.......',
    '......kwrrck......',
    '....kkwwwwwwkk....', // 5
    '...kyywwwwwwwck...',
    '..kyoywwyoywwwck..',
    '.kwwwwwwyyywwwwck.',
    '.kyoywyyywwyyywck.',
    'kwyyywyoywwyoywwck', // 10
    'kRRRRRRRRRRRRRRRRk',
    'krrrrkkkkkkrrrrrrk',
    'krrrkyoyyoykrrwwrk',
    'krrrrkkkkkkrrrrrrk',
    'kRRRRRRRRRRRRRRRRk', // 15
    'kyyywwwwwwyyywwwck',
    'kyoywyoywwyoywwwck',
    'kwwwwyyywwwwyoywck',
    'kwyoywwwyyywyyywck',
    '.kyyywwwyoywwwwck.', // 20
    '..kkkkkkkkkkkkkk..',
    '..................',
  ],
});

/** Hatching (8.1): the bag bursts, an 8-point star, torn bits of plastic and gnocchi flying out. Origin: the ground point under the bag. */
export const POP = defineSprite({
  name: 'fx.pop',
  origin: [19, 32],
  rows: [
    '..........................kkk.........', // 0
    '.........kkk.............kyoyk........',
    '........kyoyk.............kkk.........',
    '.........kkk..........................',
    '......................................',
    '......................................', // 5
    '...................k.............kk...',
    '...................y............kwk...',
    '..kk...............y............kk....',
    '..kwk.............kyk.................',
    '...kk.............kyk.................', // 10
    '..........yk......yyy......ky.........',
    '..........kyy.....ywy.....yyk.........',
    '...........yyyk...ywy...kyyy..........',
    '............yyyy.kywyk.yyyy...........',
    '............kywyykywykyywyk.......kkk.', // 15
    '.kkk.........yywwywwwywwyy.......kyoyk',
    'kyoyk.........ywwwwwwwwwy.........kkk.',
    '.kkk.........kkywwwwwwwykk............',
    '........kkyyyyywwwwwwwwwyyyyykk.......',
    '.....kyyyyywwwwwwwwwwwwwwwwwyyyyyk....', // 20
    '........kkyyyyywwwwwwwwwyyyyykk.......',
    '.............kkywwwwwwwykk............',
    '..............ywwwwwwwwwy.............',
    '.............yywwywwwywwyy........k...',
    '....kkk.....kywyykywykyywyk......kwk..', // 25
    '....kwk.....yyyy.kywyk.yyyy......kkk..',
    '.....k.....yyyk...ywy...kyyy..........',
    '..........kyy.....ywy.....yyk.........',
    '..........yk......yyy......ky.........',
    '..................kyk.................', // 30
    '..................kyk.................',
    '...................y..................',
  ],
});

/** Death from health (8.3): a rounded grey headstone with a little gnocchi carved on it, on a mound of earth with grass and a flower. Origin: the ground point. */
export const GRAVE = defineSprite({
  name: 'grave',
  origin: [11, 19],
  rows: [
    '........kkkkkk........', // 0
    '.......kggggggk.......',
    '......kggggggggk......',
    '.....kggggggggggk.....',
    '....kgggGGGGGGggGk....',
    '....kggGggggggGgGk....', // 5
    '....kggGgGggGgGgGk....',
    '....kggGggggggGgGk....',
    '....kgggGGGGGGggGk....',
    '....kgggggggggggGk....',
    '....kgggggggggggGk....', // 10
    '....kgggggggggggGk....',
    '....kggrggggggggGk....',
    '..l.kgryrgggggggGl.l..',
    '.lLlkggrggggggggGLlL..',
    '....kkkLkkkkkkkkkk....', // 15
    '..kkknnnnnnnnnnnnkkk..',
    '.kNNNNNNNNNNNNNNNNNNk.',
    'kkkkkkkkkkkkkkkkkkkkkk',
    '......................',
  ],
});

/** The ghost (8.3): the gnocchi's pillow shape in white, two ridges, a wavy hem instead of legs, the pet's own neutral face, a gold halo. It hovers over the grave. Origin: its top-left corner (the pose places it from the ground point). */
export const GHOST = defineSprite({
  name: 'ghost',
  origin: [0, 0],
  rows: [
    '.......oooooooo.......', // 0
    '.....ooyyyyyyyyoo.....',
    '....oyo........oyo....',
    '....oyyo......oyyo....',
    '.....ooyyyyyyyyoo.....',
    '.......oooooooo.......', // 5
    '......................',
    '......................',
    '.....kkkkkkkkkkkk.....',
    '...kkwwwwwwwwwwwwkk...',
    '..kwwwwwwwwwwwwwwwwk..', // 10
    '.kwwwwwwwwwwwwwwwwwwk.',
    'kwwwwwwwwwwwwwwwwwwwwk',
    '.kcwwwwwwwwwwwwwwwwck.',
    'kwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwkwwwwwwwwkwwwwwk', // 15
    'kwwwwwkwwwwwwwwkwwwwwk',
    '.kcwwwwwwwwwwwwwwwwck.',
    'kwwwppwwwwkkwwwwppwwwk',
    'kwwwwwwwwwwwwwwwwwwwck',
    'kwwwwwwwwwwwwwwwwwwwck', // 20
    'kwwwwwwwwwwwwwwwwwwwck',
    'kwwwwwwcwwwwwwwwwwwwck',
    'kcwwwwckcwwwwwccwwwwck',
    '.kcwwck.kcwwwckkcwwwck',
    '..kcck...kcwck..kcwck.', // 25
    '...kk.....kck....kck..',
    '...........k......k...',
  ],
});

export const LIFECYCLE_SPRITES = [
  EGG,
  EGG_SQUASH,
  EGG_STRETCH,
  POP,
  GRAVE,
  GHOST,
];

// ---------- poses ----------
// The frames have no body parts: they draw only their props (compose.ts), the egg, the pop, the
// grave and the ghost, on the pet's place.

/** A frame showing one sprite on the pet origin, moved by `offset`. */
const alone = (id: string, offset?: Point): PoseFrame => ({
  body: [],
  eyes: 'open',
  offset,
  props: [{ layer: 'propFront', id, anchor: 'origin' }],
});

/** The egg (8.1): wobble E, the bag squashing and stretching in place, the bottom on the ground. */
export const EGG_POSE: Animation = {
  name: 'pose.egg',
  frames: [EGG, EGG_SQUASH, EGG, EGG_STRETCH].map((s) => alone(s.name)),
};

/** Hatching: the bag jumps this far, stretched, then pops. */
export const HATCH_JUMP: Point = [0, -2];
/** Hatching (8.1), played once: the jump (500 ms), then the pop (500 ms). The pet appears after it. */
export const HATCH_POSE: Animation = {
  name: 'pose.hatch',
  frames: [alone(EGG_STRETCH.name, HATCH_JUMP), alone(POP.name)],
};

/** Where the ghost's top-left corner sits from the pet origin: hovering over the grave. */
export const GHOST_OFFSET: Point = [-11, -59];
/** The ghost bobs: up 1 px every other frame. */
export const GHOST_BOB = [0, -1] as const;
const GRAVE_PROP: PropPart = { layer: 'propBack', id: GRAVE.name, anchor: 'ground' };
/**
 * Death from health (8.3): the ghost bobs over the grave. The bob is the frame offset, so it moves
 * the ghost (on the pet origin) and not the grave (on the ground); the UI's rise moves it the same way.
 */
export const GHOST_POSE: Animation = {
  name: 'pose.ghost',
  frames: GHOST_BOB.map((dy) => ({
    body: [],
    eyes: 'open',
    offset: [0, dy],
    props: [GRAVE_PROP, { layer: 'propFront', id: GHOST.name, anchor: 'origin', offset: GHOST_OFFSET }],
  })),
};

export const LIFECYCLE_ANIMATIONS: Animation[] = [EGG_POSE, HATCH_POSE, GHOST_POSE];
