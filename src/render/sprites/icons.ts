import { defineSprite } from '../sprite';
import type { Sprite } from '../sprite';

// UI icons (spec 2 and 9): 12×12, origin at the top left. They are drawn without a palette swap.
// Bar segments are 6×8 (the end of a bar capped at x.5 is 3×8) and filled with green ('l'); each
// stat recolors the fill (src/ui/bars.ts). The greys of a locked segment are never recolored.

function icon(name: string, rows: readonly string[]): Sprite {
  return defineSprite({ name, rows, origin: [0, 0] });
}

// ---------- bar segments (spec 2: 5 segments, x.5 is a half-filled one) ----------

const SEGMENT_EDGE = 'kkkkkk';
const segment = (name: string, inside: string) =>
  icon(name, [SEGMENT_EDGE, ...Array<string>(6).fill(inside), SEGMENT_EDGE]);

export const BAR_FULL = segment('bar.full', 'kllllk');
export const BAR_HALF = segment('bar.half', 'kllwwk');
export const BAR_EMPTY = segment('bar.empty', 'kwwwwk');

// Capped bars (9.1, 9.2). A hard cap at x.5 (Energy, the anorexic Hunger) ends the bar with the
// left half of a segment, filled or empty, open on the right: only a whole segment has a right
// outline. Nothing is drawn above it. A conditional cap (the depressive and hyperphagic Happiness)
// greys the empty part above it, outlined in dark grey: a whole segment, or a half one's right half
// (its filled left half keeps the black outline).
const endSegment = (name: string, inside: string) => icon(name, ['kkk', ...Array<string>(6).fill(inside), 'kkk']);

export const BAR_END_FULL = endSegment('bar.end.full', 'kll');
export const BAR_END_EMPTY = endSegment('bar.end.empty', 'kww');
export const BAR_LOCKED = icon('bar.locked', ['GGGGGG', ...Array<string>(6).fill('GggggG'), 'GGGGGG']);
export const BAR_HALF_LOCKED = icon('bar.half.locked', ['kkkGGG', ...Array<string>(6).fill('kllggG'), 'kkkGGG']);

// ---------- stats (spec 2) ----------

/** Health: green cross. */
export const ICON_HEALTH = icon('icon.health', [
  '............',
  '....kkkk....',
  '....kllk....',
  '....kllk....',
  '.kkkkllkkkk.',
  '.kllllllllk.',
  '.kllllllllk.',
  '.kkkkllkkkk.',
  '....kllk....',
  '....kllk....',
  '....kkkk....',
  '............',
]);

/** Hunger: burger. */
export const ICON_HUNGER = icon('icon.hunger', [
  '............',
  '...kkkkkkk..',
  '..kowooowok.',
  '.kooooowoook',
  '.kkkkkkkkkkk',
  '.klllllllllk',
  '.knnnnnnnnnk',
  '.knnnnnnnnnk',
  '.kkkkkkkkkkk',
  '.koooooooook',
  '..kkkkkkkkk.',
  '............',
]);

/** Happiness: blue heart. */
export const ICON_HAPPINESS = icon('icon.happiness', [
  '............',
  '..kkk..kkk..',
  '.kuuukkuuuk.',
  'kuwwuuuuuuuk',
  'kuwuuuuuuuuk',
  'kuuuuuuuuuuk',
  '.kuuuuuuuuk.',
  '..kuuuuuuk..',
  '...kuuuuk...',
  '....kuuk....',
  '.....kk.....',
  '............',
]);

/** Hygiene: soap bubble. */
export const ICON_HYGIENE = icon('icon.hygiene', [
  '............',
  '....kkkk....',
  '..kkcccckk..',
  '.kccwwcccck.',
  '.kcwwccccck.',
  'kcwcccccccck',
  'kcccccccccck',
  'kcccccccccck',
  '.kcccccccck.',
  '..kkcccckk..',
  '....kkkk....',
  '............',
]);

/** Energy: lightning bolt. */
export const ICON_ENERGY = icon('icon.energy', [
  '......kkkk..',
  '.....kyyk...',
  '....kyyk....',
  '...kyyk.....',
  '..kyykkkkk..',
  '..kyyyyyyk..',
  '..kkkkyyk...',
  '.....kyk....',
  '....kyk.....',
  '...kyk......',
  '...kk.......',
  '............',
]);

/** Fitness: dumbbell. */
export const ICON_FITNESS = icon('icon.fitness', [
  '............',
  '............',
  '.kkk....kkk.',
  '.kGk....kGk.',
  'kkGkkkkkkGkk',
  'kGGggggggGGk',
  'kkGkkkkkkGkk',
  '.kGk....kGk.',
  '.kkk....kkk.',
  '............',
  '............',
  '............',
]);

/** Intelligence: book. */
export const ICON_INTELLIGENCE = icon('icon.intelligence', [
  '............',
  '.kkkkkkkkk..',
  '.kuuuuuuuk..',
  '.kuwwwwwuk..',
  '.kuuuuuuuk..',
  '.kuuuuuuuk..',
  '.kuuuuuuuk..',
  '.kuuuuuuuk..',
  '.kwwwwwwwk..',
  '.kkkkkkkkk..',
  '............',
  '............',
]);

/** Art: paint palette. */
export const ICON_ART = icon('icon.art', [
  '............',
  '...kkkkkk...',
  '..kbrbbubk..',
  '.kbbbbbbbbk.',
  '.klbbbbmbbk.',
  '.kbbbkkbbbk.',
  '.kybbkkbbbk.',
  '.kbbbbbbbk..',
  '..kbbbbbk...',
  '...kkkkk....',
  '............',
  '............',
]);

/** Fame: a gold star, shaded on its right. */
export const ICON_FAME = icon('icon.fame', [
  '.....kk.....',
  '....kyyk....',
  '....kyyk....',
  'kkkkyyyykkkk',
  'kyyyyyyyyytk',
  '.kyyyyyyytk.',
  '..kyyyyytk..',
  '..kyyyyytk..',
  '.kyyykkyytk.',
  '.kyyk..kytk.',
  'kytk....kttk',
  'kkk......kkk',
]);

/** Age: a blue stick figure, its legs one trunk, slightly hunched over a cane. */
export const ICON_AGE = icon('icon.age', [
  '.....cu.....',
  '....cuuu....',
  '....uuuu....',
  '.....uu.....',
  '...cuu......',
  '...uu.uu..n.',
  '...uu...un.n',
  '...uu....n.n',
  '...uu....n..',
  '...uu....n..',
  '...uu....n..',
  '..uuuu...n..',
]);

/** The vitamins' protection, beside the Health bar (9.2): a small version of their pill. */
export const ICON_PROTECTED = icon('icon.protected', [
  '....kkk.',
  '...krrrk',
  '..krrrrk',
  '.kwkrrk.',
  'kwwwkk..',
  'kwwwk...',
  '.kkk....',
]);

/**
 * Ill (4.10), beside the Health bar (9.2) and on the Healing category, the doctor and the hospital
 * (9.3): a small version of the skull over the pet, as high as the pill.
 */
export const ICON_ILL = icon('icon.ill', [
  '..kkkkk..',
  '.kwwwwwk.',
  'kwkkwkkwk',
  'kwkkwkkwk',
  '.kwwkwwk.',
  '..kwkwk..',
  '..kkkkk..',
]);

/** Just cured (4.10), beside the Health bar (9.2): a shield with a white cross, as high as the pill and the skull. */
export const ICON_IMMUNE = icon('icon.immune', [
  'kkkkkkkkk',
  'kcuuwuuuk',
  'kcuwwwuuk',
  'kuuuwuuuk',
  '.kuuuuuk.',
  '..kuuuk..',
  '...kkk...',
]);

/** Perfumed (4.4), beside the Hygiene bar (9.2): a small version of the menu's bottle, as high as the pill. */
export const ICON_PERFUMED = icon('icon.perfumed', [
  '.k.kkkk..',
  'kRkttttk.',
  'kRtttkk..',
  '.k.kttk..',
  '..kpwppRk',
  '..kppppRk',
  '...kkkkk.',
]);

/** Money, and the Work category (9.3): coin. */
export const ICON_COIN = icon('icon.coin', [
  '............',
  '...kkkkkk...',
  '..kyyyyyyk..',
  '.kyywyyyyok.',
  '.kywyyoyyok.',
  '.kyyyyoyyok.',
  '.kyyyyoyyok.',
  '.kyyyyoyyok.',
  '.kyyyyyyook.',
  '..kyyyyook..',
  '...kkkkkk...',
  '............',
]);

// ---------- main buttons (9.1) ----------

/** The chart button: a bar chart. */
export const ICON_CHART = icon('icon.chart', [
  '............',
  '........kkk.',
  '........klk.',
  '....kkk.klk.',
  '....kuk.klk.',
  '....kuk.klk.',
  'kkk.kuk.klk.',
  'krk.kuk.klk.',
  'krk.kuk.klk.',
  'krk.kuk.klk.',
  'kkkkkkkkkkkk',
  '............',
]);

/** The menu's title row (9.3): Back, a U-turn arrow. One color, so the dark page can recolor it. */
export const ICON_BACK = icon('icon.back', [
  '....k.......',
  '...kk.......',
  '..kkkkkkk...',
  '.kkkkkkkkk..',
  '..kkkkkkkkk.',
  '...kk...kkk.',
  '....k....kk.',
  '.........kk.',
  '........kkk.',
  '...kkkkkkk..',
  '...kkkkkk...',
  '............',
]);

/** The menu's title row (9.3): Close, a cross. */
export const ICON_CLOSE = icon('icon.close', [
  '............',
  '.kk......kk.',
  '.kkk....kkk.',
  '..kkk..kkk..',
  '...kkkkkk...',
  '....kkkk....',
  '....kkkk....',
  '...kkkkkk...',
  '..kkk..kkk..',
  '.kkk....kkk.',
  '.kk......kk.',
  '............',
]);

/** The install card (9.7): the iPhone's Share symbol, a box with an arrow going up. */
export const ICON_SHARE = icon('icon.share', [
  '.....uu.....',
  '....uuuu....',
  '...u.uu.u...',
  '.....uu.....',
  '..uu.uu.uu..',
  '..u..uu..u..',
  '..u..uu..u..',
  '..u......u..',
  '..u......u..',
  '..u......u..',
  '..uuuuuuuu..',
  '............',
]);

// ---------- game screen ----------

/** Sleeping in bed (5.4): a small moon in the top corner of the screen. */
export const ICON_MOON = icon('icon.moon', [
  '............',
  '....kkkk....',
  '..kkyyk.....',
  '.kyyk.......',
  '.kyk........',
  'kyyk........',
  'kyyk........',
  'kyyk........',
  '.kyk........',
  '.kyyk.......',
  '..kkyyk.....',
  '....kkkk....',
]);

export const ICON_SPRITES: readonly Sprite[] = [
  ICON_MOON,
  BAR_FULL,
  BAR_HALF,
  BAR_EMPTY,
  BAR_END_FULL,
  BAR_END_EMPTY,
  BAR_LOCKED,
  BAR_HALF_LOCKED,
  ICON_HEALTH,
  ICON_HUNGER,
  ICON_HAPPINESS,
  ICON_HYGIENE,
  ICON_ENERGY,
  ICON_FITNESS,
  ICON_INTELLIGENCE,
  ICON_ART,
  ICON_FAME,
  ICON_AGE,
  ICON_PROTECTED,
  ICON_ILL,
  ICON_IMMUNE,
  ICON_PERFUMED,
  ICON_COIN,
  ICON_CHART,
  ICON_BACK,
  ICON_CLOSE,
  ICON_SHARE,
];
