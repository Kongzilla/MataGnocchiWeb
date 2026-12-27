import type { Animation, PoseFrame, PropPart } from '../animation';
import { TRANSPARENT } from '../constants';
import type { PaletteKey } from '../palette';
import { defineSprite } from '../sprite';
import type { Point, Sprite } from '../sprite';
import { boldWord, eatButton } from './boldLetters';
import * as BURGER from './burgerArt';
import * as ART from './cookingArt';
import type { Drawing } from './cookingArt';
import { IDLE, LEGS, TRUNK } from './gnocchi';
import * as PAGE from './pageArt';
import * as RICE from './riceArt';

// The kitchen (milestone 12): what its shaded drawings (cookingArt.ts) are called and where they hang from, the
// shadows, the bar, the words, and the pet's poses. The room is render/kitchen.ts.

/** The pictures of one thing, named `<prefix>.<state>`. */
const drawn = (prefix: string, { rows, colors }: Drawing, origin: Point = [0, 0]): Sprite[] =>
  Object.entries(rows).map(([state, picture]) =>
    defineSprite({ name: state === 'plain' ? prefix : `${prefix}.${state}`, rows: picture, origin, colors }),
  );

const THINGS: readonly Sprite[] = [
  ...drawn('cooking.shelf', ART.SHELF_OIL),
  ...drawn('cooking.shelf', ART.SHELF_WINE),
  ...drawn('cooking.hob', ART.HOB),
  ...drawn('cooking.burner', ART.BURNER),
  ...drawn('cooking.knob', ART.KNOB),
  ...drawn('cooking.pot', ART.POT),
  ...drawn('cooking.pot', ART.POT_STIRRED),
  ...drawn('cooking.pot', ART.POT_DRAIN),
  ...drawn('cooking.boil', ART.BOIL),
  ...drawn('cooking.pan', ART.PAN),
  ...drawn('cooking.simmer', ART.SIMMER),
  ...drawn('cooking.spoon', ART.SPOON),
  ...drawn('cooking.spoon', ART.SPOON_IN_WATER),
  ...drawn('cooking.salt', ART.SALT),
  ...drawn('cooking.jug', ART.JUG),
  ...drawn('cooking.pasta', ART.PASTA),
  ...drawn('cooking.can', ART.CAN),
  ...drawn('cooking.stream', ART.STREAM),
  ...drawn('cooking.stream', ART.STREAM_DRAIN),
  ...drawn('cooking.stream', ART.STREAM_SALT),
  ...drawn('cooking.grater', ART.GRATER),
  ...drawn('cooking.parmesan', ART.PARMESAN),
  ...drawn('cooking.basil', ART.BASIL),
  ...drawn('cooking.leaf', ART.LEAF),
  ...drawn('cooking.flake', ART.FLAKE),
  ...drawn('cooking.oil', ART.OIL),
  ...drawn('cooking.plate', ART.PLATE),
  ...drawn('cooking.shine', ART.SHINE),
  ...drawn('cooking.burger', BURGER.BURGER),
  ...drawn('cooking.topBun', BURGER.TOP_BUN),
  ...drawn('cooking.bun', BURGER.BUN),
  ...drawn('cooking.steak', BURGER.STEAK),
  ...drawn('cooking.patty', BURGER.PATTY),
  ...drawn('cooking.sizzle', BURGER.SIZZLE),
  ...drawn('cooking.ketchup', BURGER.KETCHUP),
  ...drawn('cooking.mustard', BURGER.MUSTARD),
  ...drawn('cooking.board', BURGER.BOARD),
  ...drawn('cooking.knife', BURGER.KNIFE),
  ...drawn('cooking.fryingPan', BURGER.FRYING_PAN),
  ...drawn('cooking.tomato', BURGER.TOMATO),
  ...drawn('cooking.tomato.rolling', BURGER.ROLLING),
  ...drawn('cooking.slices', BURGER.SLICES),
  ...drawn('cooking.cheese', BURGER.CHEESE),
  ...drawn('cooking.lettuce', BURGER.LETTUCE),
  ...drawn('cooking.cut', BURGER.CUT),
  ...drawn('cooking.bowl', RICE.BOWL),
  ...drawn('cooking.bowl', RICE.ON_TOP),
  ...drawn('cooking.cooker', RICE.COOKER),
  ...drawn('cooking.innerPot', RICE.INNER_POT),
  ...drawn('cooking.ripple', RICE.RIPPLE),
  ...drawn('cooking.sink', RICE.SINK),
  ...drawn('cooking.button', RICE.BUTTON),
  ...drawn('cooking.steam', RICE.STEAM),
  ...drawn('cooking.cup', RICE.CUP),
  ...drawn('cooking.wok', RICE.WOK),
  ...drawn('cooking.flames', RICE.FLAMES_FRONT),
  ...drawn('cooking.flames', RICE.FLAMES),
  ...drawn('cooking.toss', RICE.TOSS),
  ...drawn('cooking.fire', RICE.FIRE),
  ...drawn('cooking.lid', RICE.LID),
  ...drawn('cooking.spatula', RICE.SPATULA),
  ...drawn('cooking.eggs', RICE.EGGS),
  ...drawn('cooking.rice', RICE.RICE),
  ...drawn('cooking.vegetables', RICE.VEGETABLES),
  ...drawn('cooking.scallions', RICE.SCALLIONS),
  ...drawn('cooking.smallKnife', RICE.SMALL_KNIFE),
  ...drawn('cooking.riceOil', RICE.RICE_OIL),
  ...drawn('cooking.soy', RICE.SOY),
  ...drawn('cooking.stream', RICE.STREAMS),
  ...drawn('cooking.page', PAGE.PAGE_SPAGHETTI),
  ...drawn('cooking.page', PAGE.PAGE_BURGER),
  ...drawn('cooking.page', PAGE.PAGE_RICE),
  ...drawn('cooking.craving', PAGE.CRAVING_SPAGHETTI),
  ...drawn('cooking.craving', PAGE.CRAVING_BURGER),
  ...drawn('cooking.craving', PAGE.CRAVING_RICE),
  ...drawn('cooking.heart', PAGE.HEART),
];

// ---------- the shadows ----------

/** See-through, a little lighter at the edge. */
const SHADE = { 0: '#3a1a0c3b', 1: '#3a1a0c6b' };
/** An oval shadow on the worktop. */
function shadow(name: string, [width, height]: Point): Sprite {
  const rows = Array.from({ length: height }, (_, y) =>
    Array.from({ length: width }, (_, x) => {
      const far = ((2 * x + 1) / width - 1) ** 2 + ((2 * y + 1) / height - 1) ** 2;
      return far > 1 ? TRANSPARENT : far > 0.72 ? '0' : '1';
    }).join(''),
  );
  return defineSprite({ name: `cooking.shadow.${name}`, rows, origin: [0, 0], colors: SHADE });
}
/** The shape of a sprite, for what lies flat with slanted sides. */
const silhouette = (name: string, rows: readonly string[]): Sprite =>
  defineSprite({
    name: `cooking.shadow.${name}`,
    rows: rows.map((row) => row.replace(/[^.]/g, '1')),
    origin: [0, 0],
    colors: SHADE,
  });
/** A straight one, for what lies flat. */
const flatShadow = (name: string, [width, height]: Point): Sprite =>
  defineSprite({
    name: `cooking.shadow.${name}`,
    rows: Array.from({ length: height }, () => '1'.repeat(width)),
    origin: [0, 0],
    colors: SHADE,
  });
const SHADOWS = [
  shadow('pet', [34, 5]),
  shadow('plate', [91, 36]),
  shadow('pot', [48, 16]),
  shadow('standing', [26, 8]),
  shadow('small', [20, 6]),
  shadow('wide', [38, 12]),
  shadow('bowl', [66, 18]),
  flatShadow('small.board', [54, 28]),
  shadow('topBun', [50, 22]),
  ...Object.entries(ART.HOB.rows).map(([orientation, rows]) => silhouette(`hob.${orientation}`, rows)),
  ...Object.entries(BURGER.BOARD.rows).map(([orientation, rows]) => silhouette(`board.${orientation}`, rows)),
  flatShadow('pasta', [12, 42]),
  flatShadow('knife.upright', [8, 58]),
  flatShadow('knife.sideways', [8, 50]),
  flatShadow('smallKnife', [6, 37]),
];

// ---------- the plate's bar ----------

type Part = readonly [x: number, y: number, width: number, height: number, color: string];

/** A box with an outline, and the parts painted in it. */
function block(
  name: string,
  [width, height]: Point,
  fill: string,
  colors: Readonly<Record<string, string>>,
  ...parts: Part[]
): Sprite {
  const topFirst = [...parts].reverse();
  const rows = Array.from({ length: height }, (_, y) =>
    Array.from({ length: width }, (_, x) => {
      const part = topFirst.find(([px, py, w, h]) => x >= px && y >= py && x < px + w && y < py + h);
      return part ? part[4] : x === 0 || y === 0 || x === width - 1 || y === height - 1 ? 'k' : fill;
    }).join(''),
  );
  return defineSprite({ name, rows, origin: [0, 0], colors });
}
const BAR = block('cooking.bar', [76, 16], 'w', { 1: '#cfd4de' }, [1, 13, 74, 2, '1']);
const BAR_POINT = block('cooking.bar.point', [12, 9], 'w', { 1: '#e8eaf0' }, [1, 1, 10, 1, '1']);
/** Half a point, lit above and darker below: what the pet has, what the plate adds. */
const half = (name: string, fill: PaletteKey, lit: string, dark: string) =>
  block(name, [5, 7], fill, { 1: lit, 2: dark }, [0, 0, 5, 7, fill], [0, 0, 5, 1, '1'], [0, 6, 5, 1, '2']);
const BAR_HAVE = half('cooking.bar.have', 'o', '#ffb35c', '#c96a12');
const BAR_GAIN = half('cooking.bar.gain', 'l', '#8fe07a', '#2e7d32');
const STAR_ROWS = [
  '....kkk....',
  '....k1k....',
  '...kk1kk...',
  'kkkk111kkkk',
  'k111yyyyyyk',
  '.kyyyyyyyk.',
  '..kyyyyyk..',
  '..kyyy22k..',
  '.ky2kkk22k.',
  '.k2kk.kk2k.',
  '.kkk...kkk.',
];
/** What finishing the recipe earns: empty before. */
const STAR = defineSprite({
  name: 'cooking.star',
  origin: [5, 5],
  rows: STAR_ROWS,
  colors: { 1: '#fff3a8', 2: '#e0a514' },
});
const STAR_EMPTY = defineSprite({
  name: 'cooking.star.empty',
  origin: [5, 5],
  rows: STAR_ROWS.map((row) => row.replace(/[1y]/g, 'w').replaceAll('2', '3')),
  colors: { 3: '#d5dbe6' },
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
  chop: 'CHOP!',
  flip: 'FLIP!',
  toss: 'TOSS!',
  wash: 'WASH!',
  drain: 'DRAIN!',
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

const [HAT] = drawn('prop.cooking.hat', ART.HAT, [12, 18]) as [Sprite];

/** Both hands down, behind the plate it eats from. */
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
const STRANDS = drawn('prop.cooking.strand', ART.STRAND, [2, 0]);

export const COOKING_SPRITES: readonly Sprite[] = [
  ...THINGS,
  ...SHADOWS,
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

/** Behind the dish it eats from. `sunk`: the body goes down a pixel, the hands stay. */
const munch = (sunk: 0 | 1): PoseFrame =>
  chef({
    ...STILL,
    mouth: 'open',
    body: [{ id: LEGS.name }, { id: TRUNK.name, offset: [0, sunk] }, { id: ARMS_GRAB.name }],
  });
const slurp = (sunk: 0 | 1): PoseFrame => {
  const frame = munch(sunk);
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
  /** On the worktop, eating from the plate: its pasta, or anything else. */
  { name: 'pose.cooking.bite', frames: [slurp(0), slurp(1)] },
  { name: 'pose.cooking.munch', frames: [munch(0), munch(1)] },
];
