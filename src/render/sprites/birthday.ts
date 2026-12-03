import type { Animation, PoseFrame, PropPart } from '../animation';
import { defineSprite } from '../sprite';
import type { Point, Sprite } from '../sprite';
import { ARMS, LEGS, TRUNK } from './gnocchi';

// The birthday cake (spec 8.5, agreed with the user): front view, in the middle of the screen. The
// pet stands behind a big dark wooden table seen slightly from above, a round cake on it, three
// white candles lit, smiling and blushing (it shows no other status: `BIRTHDAY_STATUSES` in
// appearance.ts). It breathes in with its mouth wide open, blows through a small round mouth, and the
// flames go out, smoke rising from the wicks. Four balloons bob beside it, then float away at the end.
//
// Perspective: the table is nearer than the pet, so it reaches below the pet's ground line (rows
// +1 to +19 under it); the pet stands behind it, 4 px up, its legs hidden behind the cake and the
// bottom of its body on the cake's far edge. Everything in front of the pet stays below its mouth:
// its mouth is 17 px above its ground point, the flames' tips 14 px. Below, "rel" rows count from that ground point (negative is up).
//
// Keys: k outline, n table top, e its glints, N table front and legs, p pink frosting, w its
// highlights, the cream layer, the plate and the candles, y sponge, o its shade, g smoke, o/y
// flames, r/y/u/l balloons with R/o/c/L.

/** The pet stands this far up behind the table, so the cake and the candles fit under its mouth. */
export const BIRTHDAY_PET_OFFSET: Point = [0, -4];

// ---------- The table: 48 wide, rel +1 to +19, seen slightly from above ----------

/** The top widens toward the viewer; the front legs are long, the back ones shorter (farther away). */
export const TABLE = defineSprite({
  name: 'prop.birthday.table',
  origin: [24, 0],
  rows: [
    '....kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk....', // rel +1: far edge
    '...knnennnnnnennnnnnennnnnnennnnnnennnnnnennk...', // top
    '..knnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnk..',
    '.knnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnk.',
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk', // near edge
    'kNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNk', // front
    'kNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNk',
    'kNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNk',
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk', // bottom edge
    '.kNNk...kNk..........................kNk...kNNk.', // legs
    '.kNNk...kNk..........................kNk...kNNk.',
    '.kNNk...kNk..........................kNk...kNNk.',
    '.kNNk...kNk..........................kNk...kNNk.',
    '.kNNk...kkk..........................kkk...kNNk.',
    '.kNNk......................................kNNk.',
    '.kNNk......................................kNNk.',
    '.kNNk......................................kNNk.',
    '.kNNk......................................kNNk.',
    '.kkkk......................................kkkk.',
  ],
});
const TABLE_OFFSET: Point = [0, 1];

// ---------- The cake: rel -11 to +4, on a plate in the middle of the table top ----------

/**
 * A round cake on a round plate, seen slightly from above, drawn from ellipses (its top, its bottom
 * and its cream layer curve): a thick pink frosting top with white highlights and a glossy front
 * edge, a little wider than the side, a few big gooey pink drips over a yellow sponge with a white
 * cream layer.
 */
export const CAKE = defineSprite({
  name: 'prop.birthday.cake',
  origin: [16, 11],
  rows: [
    '.........kkkkkkkkkkkkkk.........', // rel -11: the frosting top
    '....kkkkkpwwpppppppppppkkkkk....',
    '..kkpppwwpppppppppppppppppppkk..',
    '..kppppppppppppppppppppppppppk..',
    '..kpwpppppppppppppppppppppppwk..',
    '..kpppwpwpppppppppppppwpwpwppk..',
    '...kppppppwpwpwpwpwpwpppppppk...',
    '...kyppppppppppppppppppppppyk...', // the side
    '...kyypwppppppppppppppypwppyk...',
    '..kwwyyppyyyywpyypwppyyyppywwk..',
    '.kwkywwyyyyyyyyyyppppyyyywwykwk.',
    'kwwwkyywwwwwwwwwwwppwwwwwyykwwwk',
    '.kwwwkkkyyyyyyyyyyyyyyyykkkwwwk.',
    '..kkwwwwkkkkkkkkkkkkkkkkwwwwkk..', // the plate
    '....kkkkwwwwwwwwwwwwwwwwkkkk....',
    '........kkkkkkkkkkkkkkkk........',
  ],
});

// ---------- The candles: three on the cake, rel -10 to -7, the flames rel -14 to -11 ----------

const CANDLES_ORIGIN: Point = [10, 7];
const CANDLES_OFFSET: Point = [0, -7];

const candles = (name: string, rows: string[]): Sprite => defineSprite({ name, origin: CANDLES_ORIGIN, rows });

/** Lit: orange flames with a yellow heart, on white candles. */
export const CANDLES_LIT_1 = candles('prop.birthday.candles.lit.1', [
    '..o.......o.......o.',
    '.oo......oo......oo.',
    'oyyo....oyyo....oyyo',
    '.yy......yy......yy.',
    'kwwk....kwwk....kwwk',
    'kwwk....kwwk....kwwk',
    'kwwk....kwwk....kwwk',
    'kwwk....kwwk....kwwk',
]);
/** Flickering: the outer flames' tips lean outward. */
export const CANDLES_LIT_2 = candles('prop.birthday.candles.lit.2', [
    '.o........o......o..',
    '.oo......oo......oo.',
    'oyyo....oyyo....oyyo',
    '.yy......yy......yy.',
    'kwwk....kwwk....kwwk',
    'kwwk....kwwk....kwwk',
    'kwwk....kwwk....kwwk',
    'kwwk....kwwk....kwwk',
]);
/** Blown: the flames bend down and away, small and out of breath. */
export const CANDLES_BLOWN = candles('prop.birthday.candles.blown', [
    '....................',
    '....................',
    'oo.......oo.......oo',
    '.yo......yy......oy.',
    'kwwk....kwwk....kwwk',
    'kwwk....kwwk....kwwk',
    'kwwk....kwwk....kwwk',
    'kwwk....kwwk....kwwk',
]);
export const CANDLES_OUT = candles('prop.birthday.candles.out', [
    '....................',
    '....................',
    '....................',
    '....................',
    'kwwk....kwwk....kwwk',
    'kwwk....kwwk....kwwk',
    'kwwk....kwwk....kwwk',
    'kwwk....kwwk....kwwk',
]);

// ---------- The smoke: wisps from the wicks, drifting outward, clear of the eyes and the smile ----------

const SMOKE_ORIGIN: Point = [13, 8];
/** The smoke's bottom row is just above the wicks (rel -12). */
const SMOKE_OFFSET: Point = [0, -12];

const smoke = (name: string, rows: string[]): Sprite => defineSprite({ name, origin: SMOKE_ORIGIN, rows });

export const SMOKE_1 = smoke('prop.birthday.smoke.1', [
    '...........................',
    '...........................',
    '...........................',
    '...........................',
    '...........................',
    '...........................',
    '...........................',
    '...g..........g.......g....',
    '....g........g.......g.....',
]);
export const SMOKE_2 = smoke('prop.birthday.smoke.2', [
    '...........................',
    '...........................',
    '...........................',
    '...........................',
    '.g......................g..',
    '.g..............g.......g..',
    '..g............g.......g...',
    '...........................',
    '...........................',
]);
export const SMOKE_3 = smoke('prop.birthday.smoke.3', [
    'g.........................g',
    '.g.......................g.',
    '...........................',
    '..................g........',
    '...........................',
    '...........................',
    '...........................',
    '...........................',
    '...........................',
]);

// ---------- The blowing mouth ----------

/** Blowing: a small round mouth (rows 17-19 of the trunk). The mustache covers it. */
export const MOUTH_BLOW = defineSprite({
  name: 'mouth.blow',
  origin: [2, 1],
  rows: [
    '.kk.',
    'kRRk',
    '.kk.',
  ],
});

// ---------- The balloons: three, bobbing beside the pet, then floating away ----------

/** A balloon (9 wide, 10 tall, a smooth round outline) on its string; its origin is the string's loose end. */
const balloon = (name: string, rows: string[]): Sprite => defineSprite({ name, origin: [4, 20], rows });

export const BALLOON_RED = balloon('prop.birthday.balloon.red', [
  '..kkkkk..',
  '.krrrrrk.',
  'krwwrrrrk',
  'krwrrrrrk',
  'krrrrrrRk',
  'krrrrrrRk',
  '.krrrrRk.',
  '.krrrrRk.',
  '..krrRk..',
  '...kkk...',
  '...kRk...',
  '....k....',
  '...k.....',
  '...k.....',
  '....k....',
  '.....k...',
  '.....k...',
  '....k....',
  '...k.....',
  '...k.....',
  '....k....',
]);
export const BALLOON_YELLOW = balloon('prop.birthday.balloon.yellow', [
  '..kkkkk..',
  '.kyyyyyk.',
  'kywwyyyyk',
  'kywyyyyyk',
  'kyyyyyyok',
  'kyyyyyyok',
  '.kyyyyok.',
  '.kyyyyok.',
  '..kyyok..',
  '...kkk...',
  '...kok...',
  '....k....',
  '...k.....',
  '...k.....',
  '....k....',
  '.....k...',
  '.....k...',
  '....k....',
  '...k.....',
  '...k.....',
  '....k....',
]);
export const BALLOON_BLUE = balloon('prop.birthday.balloon.blue', [
  '..kkkkk..',
  '.kuuuuuk.',
  'kuccuuuuk',
  'kucuuuuuk',
  'kuuuuuuuk',
  'kuuuuuuuk',
  '.kuuuuuk.',
  '.kuuuuuk.',
  '..kuuuk..',
  '...kkk...',
  '...kuk...',
  '....k....',
  '...k.....',
  '...k.....',
  '....k....',
  '.....k...',
  '.....k...',
  '....k....',
  '...k.....',
  '...k.....',
  '....k....',
]);
export const BALLOON_GREEN = balloon('prop.birthday.balloon.green', [
  '..kkkkk..',
  '.klllllk.',
  'klwwllllk',
  'klwlllllk',
  'kllllllLk',
  'kllllllLk',
  '.kllllLk.',
  '.kllllLk.',
  '..kllLk..',
  '...kkk...',
  '...kLk...',
  '....k....',
  '...k.....',
  '...k.....',
  '....k....',
  '.....k...',
  '.....k...',
  '....k....',
  '...k.....',
  '...k.....',
  '....k....',
]);

/**
 * Where each balloon's string ends, from the pet's ground point, and which frames it bobs up on: two
 * on the left, the green one high on the right near the middle, the blue one low on the right.
 */
const BALLOONS: readonly { id: string; at: Point; bob: 0 | 1 }[] = [
  { id: BALLOON_RED.name, at: [-31, -13], bob: 0 },
  { id: BALLOON_YELLOW.name, at: [-22, -26], bob: 1 },
  { id: BALLOON_GREEN.name, at: [15, -33], bob: 0 },
  { id: BALLOON_BLUE.name, at: [29, -17], bob: 1 },
];
/**
 * How far up the balloons have floated at each frame: they stay (bobbing 1 px) while the candles
 * burn, then float away once they are blown out, faster and faster, off the screen by the last frame.
 */
export const BALLOON_RISE = [0, 0, 0, 0, 0, 0, 0, -4, -16, -45, -110] as const;

function balloonProps(frame: number): PropPart[] {
  const rise = BALLOON_RISE[frame]!;
  return BALLOONS.map(({ id, at, bob }) => ({
    layer: 'propBack',
    id,
    anchor: 'ground',
    offset: [at[0], at[1] + rise - (frame % 2 === bob ? 1 : 0)],
  }));
}

// ---------- The pose: 11 frames (5.5 s), played once ----------

const body = (dy: number) => [
  { id: LEGS.name },
  { id: TRUNK.name, offset: [0, dy] as Point },
  { id: ARMS.name, offset: [0, dy] as Point },
];

type Step = Pick<PoseFrame, 'eyes' | 'mouth'> & { dy: number; candles: Sprite; smoke?: Sprite };

const STEPS: readonly Step[] = [
  { dy: 0, eyes: 'open', candles: CANDLES_LIT_1 },
  { dy: 1, eyes: 'open', candles: CANDLES_LIT_2 },
  { dy: 0, eyes: 'closed', candles: CANDLES_LIT_1 }, // blink
  { dy: 1, eyes: 'open', candles: CANDLES_LIT_2 },
  { dy: 0, eyes: 'open', candles: CANDLES_LIT_1 },
  // Breathing in, the mouth wide open (the body stays down: lifted, it would show over the cake).
  { dy: 0, eyes: 'closed', mouth: 'open', candles: CANDLES_LIT_2 },
  { dy: 0, eyes: 'closed', mouth: 'blow', candles: CANDLES_BLOWN }, // blowing
  { dy: 0, eyes: 'closed', mouth: 'blow', candles: CANDLES_OUT, smoke: SMOKE_1 },
  { dy: 1, eyes: 'open', candles: CANDLES_OUT, smoke: SMOKE_2 },
  { dy: 0, eyes: 'open', candles: CANDLES_OUT, smoke: SMOKE_3 },
  { dy: 1, eyes: 'open', candles: CANDLES_OUT },
];

export const BIRTHDAY_POSE: Animation = {
  name: 'pose.birthday',
  frames: STEPS.map(({ dy, candles: lit, smoke: wisps, ...face }, i): PoseFrame => ({
    body: body(dy),
    ...face,
    offset: BIRTHDAY_PET_OFFSET,
    hides: ['cane'],
    props: [
      ...balloonProps(i),
      { layer: 'propFront', id: TABLE.name, anchor: 'ground', offset: TABLE_OFFSET },
      { layer: 'propFront', id: CAKE.name, anchor: 'ground' },
      { layer: 'propFront', id: lit.name, anchor: 'ground', offset: CANDLES_OFFSET },
      ...(wisps ? [{ layer: 'propFront', id: wisps.name, anchor: 'ground', offset: SMOKE_OFFSET } as const] : []),
    ],
  })),
};

export const BIRTHDAY_SPRITES = [
  MOUTH_BLOW,
  TABLE,
  CAKE,
  CANDLES_LIT_1,
  CANDLES_LIT_2,
  CANDLES_BLOWN,
  CANDLES_OUT,
  SMOKE_1,
  SMOKE_2,
  SMOKE_3,
  BALLOON_RED,
  BALLOON_YELLOW,
  BALLOON_BLUE,
  BALLOON_GREEN,
];
export const BIRTHDAY_ANIMATIONS: Animation[] = [BIRTHDAY_POSE];
