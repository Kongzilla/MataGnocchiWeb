import type { Animation, PoseFrame, PropPart } from '../animation';
import { TRANSPARENT } from '../constants';
import type { PaletteKey } from '../palette';
import { defineSprite } from '../sprite';
import type { Point, Sprite } from '../sprite';
import { boldWord, eatButton } from './boldLetters';
import { IDLE, LEGS, TRUNK } from './gnocchi';

// The kitchen (milestone 12). Plain shapes for now, at their final sizes: a black outline and flat colors.

type Part = readonly [x: number, y: number, width: number, height: number, color: PaletteKey | typeof TRANSPARENT];

/** A box with an outline, and the parts painted in it. */
function block(name: string, [width, height]: Point, fill: PaletteKey, ...parts: Part[]): Sprite {
  const topFirst = [...parts].reverse();
  const rows = Array.from({ length: height }, (_, y) =>
    Array.from({ length: width }, (_, x) => {
      const part = topFirst.find(([px, py, w, h]) => x >= px && y >= py && x < px + w && y < py + h);
      return part ? part[4] : x === 0 || y === 0 || x === width - 1 || y === height - 1 ? 'k' : fill;
    }).join(''),
  );
  return defineSprite({ name, rows, origin: [0, 0] });
}
/** A flat color, no outline. */
const flat = (name: string, [width, height]: Point, fill: PaletteKey): Sprite =>
  block(name, [width, height], fill, [0, 0, width, height, fill]);

// ---------- the room ----------

const WALL = block('cooking.wall', [16, 16], 'e', [0, 0, 16, 16, 'e'], [0, 15, 16, 1, 'w'], [15, 0, 1, 16, 'w']);
const WORKTOP = flat('cooking.worktop', [16, 16], 'n');
const EDGE = block('cooking.edge', [16, 2], 'k', [0, 1, 16, 1, 'N']);

// ---------- what cooks ----------

const HOB: Point = [76, 60];
const RING: Part[] = [
  [16, 10, 44, 34, 'k'],
  [18, 12, 40, 30, 'G'],
];
const HOB_OFF = block('cooking.hob.off', HOB, 'G', ...RING);
const HOB_ON = block('cooking.hob.on', HOB, 'G', [16, 10, 44, 34, 'r'], [18, 12, 40, 30, 'o']);
const KNOB = block('cooking.knob', [14, 10], 'r', [6, 1, 2, 4, 'w']);

const POT: Point = [54, 44];
/** The pot's inside, seen from above. */
const INSIDE: Part = [5, 3, 44, 14, 'k'];
const POTS = [
  block('cooking.pot.empty', POT, 'g', INSIDE, [6, 4, 42, 12, 'G']),
  block('cooking.pot.water', POT, 'g', INSIDE, [6, 4, 42, 12, 'c']),
  block('cooking.pot.pasta', POT, 'g', INSIDE, [6, 4, 42, 12, 'c'], [14, 6, 26, 2, 'y'], [10, 10, 30, 2, 'y']),
  block('cooking.pot.foam', POT, 'g', [1, 1, 52, 22, 'w'], [8, 23, 8, 8, 'w'], [34, 23, 10, 14, 'w'], [12, 6, 30, 8, 'c']),
];
const PAN: Point = [54, 30];
const PANS = [
  block('cooking.pan.empty', PAN, 'G', [4, 4, 46, 18, 'k']),
  block('cooking.pan.sauce', PAN, 'G', [4, 4, 46, 18, 'r'], [10, 7, 12, 3, 'o']),
];
const SPOON = block('cooking.spoon', [8, 34], 'n', [1, 24, 6, 9, 'e']);

// ---------- what goes in ----------

const JUG = block('cooking.jug', [24, 32], 'w', [1, 10, 22, 21, 'c']);
const JUG_POUR = block('cooking.jug.pour', [32, 24], 'w', [1, 8, 20, 15, 'c']);
const PASTA = block('cooking.pasta', [14, 44], 'y', [1, 20, 12, 5, 'r']);
const CAN = block('cooking.can', [24, 38], 'g', [1, 8, 22, 22, 'r'], [7, 13, 10, 10, 'w']);
const CAN_POUR = block('cooking.can.pour', [38, 24], 'g', [8, 1, 22, 22, 'r'], [13, 7, 10, 10, 'w']);
const GRATER = block(
  'cooking.grater',
  [22, 38],
  'g',
  [7, 3, 8, 3, 'G'],
  ...[10, 16, 22, 28].flatMap((y): Part[] => [4, 10, 16].map((x) => [x, y, 2, 2, 'k'])),
);
/** A block of it, with its rind. */
const PARMESAN = block('cooking.parmesan', [24, 18], 'e', [1, 14, 22, 3, 'o']);
/** A small plant in its pot. The leaves to pick lie over it. */
const BASIL = block(
  'cooking.basil',
  [30, 34],
  'L',
  [0, 20, 30, 1, 'k'],
  [0, 21, 30, 13, TRANSPARENT],
  [6, 21, 18, 13, 'k'],
  [7, 22, 16, 11, 'o'],
);
const LEAF = block('cooking.leaf', [12, 9], 'l', [2, 4, 8, 1, 'L']);
const FLAKE = flat('cooking.flake', [3, 1], 'w');

// ---------- the plate and its bar ----------

const PLATE: Point = [86, 36];
const PLATES = [
  block('cooking.plate.empty', PLATE, 'w', [12, 6, 62, 20, 'g'], [13, 7, 60, 18, 'w']),
  block('cooking.plate.pasta', PLATE, 'w', [12, 6, 62, 20, 'o'], [13, 7, 60, 18, 'y']),
  block('cooking.plate.sauce', PLATE, 'w', [12, 6, 62, 20, 'o'], [13, 7, 60, 18, 'y'], [22, 8, 42, 13, 'r']),
];
const BAR = block('cooking.bar', [76, 16], 'w', [1, 13, 74, 2, 'g']);
const BAR_POINT = block('cooking.bar.point', [12, 9], 'w');
/** Half a point: what the pet has, what the plate adds. */
const BAR_HAVE = flat('cooking.bar.have', [5, 7], 'o');
const BAR_GAIN = flat('cooking.bar.gain', [5, 7], 'l');
const STAR_ROWS = [
    '....kkk....',
    '....kyk....',
    '...kkykk...',
    'kkkkyyykkkk',
    'kyyyyyyyyyk',
    '.kyyyyyyyk.',
    '..kyyyyyk..',
    '..kyyyyyk..',
    '.kyykkkyyk.',
    '.kykk.kkyk.',
    '.kkk...kkk.',
];
/** What finishing the recipe earns: empty before. */
const STAR = defineSprite({ name: 'cooking.star', origin: [5, 5], rows: STAR_ROWS });

const STAR_EMPTY = defineSprite({
  name: 'cooking.star.empty',
  origin: [5, 5],
  rows: STAR_ROWS.map((row) => row.replaceAll('y', 'w')),
});

/** Eat, with each price a plate can have. */
const EATS = ['1', '2', '3'].map((price) => eatButton(`cooking.eat.${price}`, price));

const WORDS = Object.entries({
  pour: 'POUR!',
  heat: 'HEAT!',
  add: 'ADD!',
  stir: 'STIR!',
  grate: 'GRATE!',
  serve: 'SERVE!',
  open: 'OPEN!',
  save: 'SAVE!',
  catch: 'CATCH!',
}).map(([id, text]) => boldWord(`cooking.word.${id}`, text));

/** The wait is normal: a clock that stands still, where the word goes. */
const CLOCK = defineSprite({
  name: 'cooking.clock',
  origin: [0, 0],
  rows: [
    '.....kkkkkkk.....',
    '...kkwwwwwwwkk...',
    '..kwwwwwkwwwwwk..',
    '.kwwwwwwwwwwwwwk.',
    '.kwwwwwwkwwwwwwk.',
    'kwwwwwwwkwwwwwwwk',
    'kwwwwwwwkwwwwwwwk',
    'kwwwwwwwkwwwwwwwk',
    'kwkwwwwwkkkkkwkwk',
    'kwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwk',
    '.kwwwwwwwwwwwwwk.',
    '.kwwwwwwwwwwwwwk.',
    '..kwwwwwkwwwwwk..',
    '...kkwwwwwwwkk...',
    '.....kkkkkkk.....',
  ],
});

// ---------- the pet ----------

/** The chef's hat: a puffed top on a band, down to the forehead. */
const HAT = defineSprite({
  name: 'prop.cooking.hat',
  origin: [12, 16],
  rows: [
    '....kkkkk..kkkkkkk......',
    '..kkwwwwwkkwwwwwwwkkk...',
    '.kwwwwwwwwwwwwwwwwwwwkk.',
    'kwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwwwwwwwwgk',
    'kwwwwwwwwwwwwwwwwwwwwwgk',
    '.kwwwwwwwwwwwwwwwwwwwgk.',
    '..kkwwwwwwwwwwwwwwwgkk..',
    '...kwwwgwwwwgwwwwgwgk...',
    '...kwwwgwwwwgwwwwgwgk...',
    '...kwwwgwwwwgwwwwgwgk...',
    '...kwwwgwwwwgwwwwgwgk...',
    '...kggggggggggggggggk...',
    '...kwwwwwwwwwwwwwwwgk...',
    '...kwwwwwwwwwwwwwwwgk...',
    '...kwwwwwwwwwwwwwwwgk...',
    '...kkkkkkkkkkkkkkkkkk...',
  ],
});

/** Both hands on the edge of the plate it eats from. */
const ARMS_GRAB = defineSprite({
  name: 'gnocchi.arms.grab',
  origin: [16, 31],
  anchors: { handL: [3, 24], handR: [28, 24] },
  rows: [
    ...Array.from({ length: 18 }, () => '.'.repeat(32)),
    '....k......................k....', // 18
    '...k........................k...',
    '...k........................k...', // 20
    '...k........................k...',
    '...k........................k...',
    '...kk......................kk...',
    '..kwwk....................kwwk..',
    '..kwwk....................kwwk..', // 25
    '...kk......................kk...',
    ...Array.from({ length: 5 }, () => '.'.repeat(32)),
  ],
});
/** Spaghetti from its mouth down to the plate, swinging as it slurps. */
const STRANDS = ['yo.yo', '.yoyo'].map((row, i) =>
  defineSprite({ name: `prop.cooking.strand.${i + 1}`, origin: [2, 0], rows: Array.from({ length: 15 }, () => row) }),
);

export const COOKING_SPRITES: readonly Sprite[] = [
  WALL,
  WORKTOP,
  EDGE,
  HOB_OFF,
  HOB_ON,
  KNOB,
  ...POTS,
  ...PANS,
  SPOON,
  JUG,
  JUG_POUR,
  PASTA,
  CAN,
  CAN_POUR,
  GRATER,
  PARMESAN,
  BASIL,
  LEAF,
  FLAKE,
  ...PLATES,
  BAR,
  BAR_POINT,
  BAR_HAVE,
  BAR_GAIN,
  STAR,
  STAR_EMPTY,
  ...EATS,
  ...WORDS,
  CLOCK,
  HAT,
  ARMS_GRAB,
  ...STRANDS,
];

const HAT_ON: PropPart = { layer: 'front', id: HAT.name, anchor: 'headTop' };
/** The hat takes the place of the béret and the headband; the cane is put aside. */
const chef = (frame: PoseFrame): PoseFrame => ({
  ...frame,
  hides: ['beret', 'headband', 'cane'],
  props: [HAT_ON],
});
const STILL = IDLE.frames[0]!;
const hop = (up: boolean): PoseFrame => chef({ ...STILL, eyes: 'squint', mouth: 'open', ...(up ? { offset: [0, -2] } : {}) });

/** `sunk`: the body goes down a pixel, the hands stay on the plate. */
const slurp = (sunk: 0 | 1): PoseFrame => {
  const frame = chef({
    ...STILL,
    mouth: 'open',
    body: [{ id: LEGS.name }, { id: TRUNK.name, offset: [0, sunk] }, { id: ARMS_GRAB.name }],
  });
  const strand: PropPart = { layer: 'front', id: STRANDS[sunk]!.name, anchor: 'mouth', offset: [0, 1] };
  return { ...frame, props: [...frame.props!, strand] };
};

export const COOKING_ANIMATIONS: readonly Animation[] = [
  /** Behind the worktop: the idle bob and its blink (7.1). */
  { name: 'pose.cooking.watch', frames: IDLE.frames.map(chef) },
  /** At each plate, for 2 s. */
  { name: 'pose.cooking.happy', frames: [hop(true), hop(false), hop(true), hop(false)] },
  /** The pot boils over: it jumps, its mouth open. */
  { name: 'pose.cooking.surprised', frames: [chef({ ...STILL, mouth: 'open', offset: [0, -2] }), chef({ ...STILL, mouth: 'open' })] },
  /** On the worktop, eating from the plate, its hands on the edge. */
  { name: 'pose.cooking.bite', frames: [slurp(0), slurp(1)] },
];
