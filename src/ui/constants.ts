import type { Animation } from '../render/animation';
import type { Point } from '../render/sprite';
import { FRAME_MS, SCREEN_WIDTH } from '../render/constants';
import { BIRTHDAY_POSE } from '../render/sprites/birthday';
import { FAREWELL_POSE } from '../render/sprites/farewell';
import { HATCH_POSE } from '../render/sprites/lifecycle';
import { SWIRLS } from '../render/sprites/drinks';
import { HAIRCUT_SPARKLES_1, HAIRCUT_SPARKLES_2 } from '../render/sprites/barber';
import { CURE_CROSSES_1, CURE_CROSSES_2 } from '../render/sprites/healing';
import {
  FAME_BAD_BUZZ_1,
  FAME_BAD_BUZZ_2,
  FAME_CLIMB_1,
  FAME_CLIMB_2,
  FAME_VIRAL_1,
  FAME_VIRAL_2,
} from '../render/sprites/influencer';
import type { Recipe } from '../sim';
import type { KitchenItem } from './minigame/recipes';

// Every number of the main UI (spec 9 and the layout agreed for milestone 4). Sprite and pet
// numbers of spec 7 stay in src/render/constants.ts. Positions are in game-screen pixels
// (160×144), with (0, 0) at the top left.

/** Background of the game screen. */
export const SCREEN_BG = '#eef3e2';

/**
 * Night (5.4, agreed with the user): while sleeping in bed, the background turns night blue and
 * the background and the world (pet, props, scenery) are multiplied by NIGHT_FILTER. The Health bar,
 * the moon and the busy clock are drawn after it, at full brightness.
 */
export const NIGHT_BG = '#46548a';
export const NIGHT_FILTER = '#bcc0e6';

/** Every icon (stats, categories, items, coin, chart, moon) is a square of this size. */
export const ICON_SIZE = 12;

/** One bar segment (spec 2: a bar of 5 segments, x.5 is a half-filled segment). */
export const BAR_SEGMENTS = 5;
export const BAR_SEGMENT_WIDTH = 6;
export const BAR_SEGMENT_HEIGHT = 8;
/** Distance between the left edges of two segments (1 px gap). */
export const BAR_SEGMENT_STEP = BAR_SEGMENT_WIDTH + 1;
/** Where the first segment sits, from the top left of the bar's icon. */
export const BAR_OFFSET = [ICON_SIZE + 2, (ICON_SIZE - BAR_SEGMENT_HEIGHT) / 2] as const;

/** The main screen's bars (9.1): the Health bar alone, top left. The other stats are on the stats screen. */
export const MAIN_BARS = [{ stat: 'health', x: 4, y: 4 }] as const;

/**
 * The busy clock (9.4) and the moon (5.4) share the top-right corner: the moon shows while
 * sleeping in bed, which is never a timed action, so they never show together.
 */
export const PIE_SIZE = 15;
export const PIE_POSITION = [SCREEN_WIDTH - 4 - PIE_SIZE, 4] as const;
export const MOON_POSITION = [SCREEN_WIDTH - 4 - ICON_SIZE, 4] as const;
/** The pie sweeps in this many steps (one sprite per step, built once). */
export const PIE_STEPS = 60;

/** The pixel font (`font.*`): glyphs are this high, with this gap between two of them. */
export const FONT_HEIGHT = 5;
export const FONT_SPACING = 1;
/**
 * The minutes left (9.4): right-aligned this far left of the pie, vertically centered on it.
 * MINUTES_RIGHT is the first column after the text.
 */
export const MINUTES_GAP = 2;
export const MINUTES_RIGHT = PIE_POSITION[0] - MINUTES_GAP;
export const MINUTES_Y = PIE_POSITION[1] + (PIE_SIZE - FONT_HEIGHT) / 2;

/** Head shake (5.2): the whole pet moves by these x offsets, one per frame (4 × 500 ms = 2 s). */
export const HEAD_SHAKE_OFFSETS = [-1, 1, -1, 1] as const;
export const HEAD_SHAKE_MS = HEAD_SHAKE_OFFSETS.length * FRAME_MS;

/** How long a pose lasts when played once. */
const playedOnce = (pose: Animation) => pose.frames.length * FRAME_MS;

/** Hatching (8.1): the bag jumps and pops (`pose.hatch`), then `ackHatchAnimation`. */
export const HATCH_POP_MS = playedOnce(HATCH_POSE);

/** Back home from an outing (5.9), or from a cure (4.10): what plays once around the pet's head, one sprite per frame. */
export const BACK_HOME = {
  /** A new haircut, a good evening with friends, or the sneezing stopped by the doctor or the vitamins (1 s). */
  stars: [HAIRCUT_SPARKLES_1.name, HAIRCUT_SPARKLES_2.name],
  /** An illness healed by the doctor or the hospital: small green crosses (2 s). */
  crosses: [CURE_CROSSES_1.name, CURE_CROSSES_2.name, CURE_CROSSES_1.name, CURE_CROSSES_2.name],
  /** A wild evening: the pet's head spins (2 s). */
  swirl: SWIRLS.map((s) => s.name),
  /** A stream that climbed, or a busk that raised the Fame (5.8): blue thumbs up and subscribers (2 s). */
  climb: [FAME_CLIMB_1.name, FAME_CLIMB_2.name, FAME_CLIMB_1.name, FAME_CLIMB_2.name],
  /** A stream gone viral: stars and more subscribers (2 s). */
  viral: [FAME_VIRAL_1.name, FAME_VIRAL_2.name, FAME_VIRAL_1.name, FAME_VIRAL_2.name],
  /** A bad buzz: red thumbs down and subscribers leaving (2 s). */
  badBuzz: [FAME_BAD_BUZZ_1.name, FAME_BAD_BUZZ_2.name, FAME_BAD_BUZZ_1.name, FAME_BAD_BUZZ_2.name],
} as const;

/** Natural death (8.2): the farewell (`pose.farewell`, 17.5 s), then `finishDeparture`. */
export const DEPARTURE_MS = playedOnce(FAREWELL_POSE);

/** A birthday (8.5): the cake (`pose.birthday`, 5.5 s), then `celebrateBirthday`. */
export const BIRTHDAY_MS = playedOnce(BIRTHDAY_POSE);

/**
 * Death from health (8.3, agreed with the user for 5g): once clicked, the ghost floats up off the
 * screen by these y offsets, one per frame (3 s), then `sendGhostToHeaven`. The grave stays.
 */
export const GHOST_RISE_OFFSETS = [-3, -9, -19, -34, -56, -90] as const;
export const GHOST_RISE_MS = GHOST_RISE_OFFSETS.length * FRAME_MS;

/** The button under a grave (9.1): it starts the same rise. */
export const GOODBYE_LABEL = 'Say goodbye';
/**
 * It does nothing for this long after the death, in real time: it comes where Actions or Cancel was, and a tap on its
 * way to them would send away a ghost the player hasn't seen.
 */
export const GOODBYE_BLOCK_MS = 500;

/** The ghost (8.3) can be clicked this many pixels around its drawn pixels. */
export const GHOST_HIT_MARGIN = 2;

/**
 * Hatching early (8.1, 9.1): `count` taps on the waiting bag, the last one less than `windowMs` after
 * the first, hatch it at once (`hatchNow`). Each tap before that squashes the bag for `squashMs` (one
 * frame). A tap counts within `hitMargin` pixels of the bag's drawn pixels, like the ghost.
 */
export const EGG_TAPS = { count: 3, windowMs: 1500, squashMs: FRAME_MS, hitMargin: 2 } as const;

/**
 * Petting (4.3, 9.1): `count` taps on the pet, each less than `windowMs` after the one before, pet it (`petThePet`).
 * It reacts to every tap for `reactMs` (one frame), and its side trip waits until `holdMs` after the last one.
 */
export const PET_TAPS = { count: 3, windowMs: 1500, reactMs: FRAME_MS, holdMs: 1500, hitMargin: 2 } as const;
/** How far the heart has risen, in px, on each of its frames. */
export const HEART_RISE = [0, 4, 8] as const;

/**
 * Taps on the queue frame (9.1) are ignored for this long, in real time, once its icons have moved:
 * a finger on its way to an action that just ended would cancel or remove the next one.
 */
export const QUEUE_TAP_BLOCK_MS = 500;
/**
 * A tap on the running action (9.1) only asks, so a stray one never loses a long job: a second tap
 * within this long, in real time, stops it.
 */
export const QUEUE_CONFIRM_MS = 3000;
export const CANCEL_QUESTION = 'Cancel?';
export const WAKE_QUESTION = 'Wake up?';
/** The icon of an action that joins the queue hops for this long (9.1): the menu stays open over the pet. */
export const QUEUE_JOIN_MS = 300;

/** Save at least this often (spec 3.1), on top of saving after every state change. */
export const AUTOSAVE_MS = 30_000;
/**
 * A gap this long in real time between two updates of a visible page means the computer slept
 * (spec 3.1): the player counts as away for it (4.5). Frames come many times a second, and a hidden
 * page is marked away.
 */
export const SUSPEND_GAP_MS = 5 * 60_000;
/**
 * A save still marked present but at least this old when the page opens was not closed cleanly
 * (spec 3.1): the player counts as away from its last moment (4.5). One simulated step: a reload
 * right after a save is not a crash.
 */
export const CLOSED_GAP_MS = 60_000;

/**
 * Shown instead of the game when the save comes from a newer version (spec 3.1, 9.0): the game
 * doesn't run, so it never writes over that save. The button reloads the page.
 */
export const NEWER_SAVE_NOTICE = 'This pet was saved by a newer version of MataGnocchi. Reload the page to get it.';
export const RELOAD_LABEL = 'Reload';
/** The Reload button once clicked, while the new version is fetched (spec 9.7). */
export const LOADING_LABEL = 'Loading…';
/**
 * Shown instead of the game once another copy has been opened or clicked (spec 3.1, 9.0). This copy saves
 * nothing, and plays again when clicked, or once the other is hidden or closed.
 */
export const ASIDE_NOTICE = "You're now playing in another tab or app.";
export const PLAY_HERE_LABEL = 'Play here';
/**
 * Shown when the other copy can't step aside: it can't save its pet, or it runs a version of the game from
 * before copies did.
 */
export const OTHER_TAB_NOTICE = 'MataGnocchi is open in another tab or window. Close or hide it to play here.';

/**
 * The birthday bar (9.2), under the Age number, with no outlines: a 1 px line exactly as wide as the
 * stat bars (34 px), a 1 px upright tick at its right end, `height` tall, and a square dot 3×3
 * centered on the line, moving one pixel at a time from the line's first column to the tick. The
 * sprite has `margin` blank columns on each side, so the dot stays whole at both ends; the DOM pulls
 * them back with negative margins, so the line lines up with the stat bars.
 */
export const BIRTHDAY_BAR = {
  lineWidth: BAR_SEGMENTS * BAR_SEGMENT_STEP - 1,
  height: 3,
  margin: 1,
} as const;

/** HTML icons (buttons, menu, stats screen) are drawn at this integer scale. */
export const HTML_ICON_SCALE = 3;
/** The stats screen's icons and bars when its rows don't fit at the normal size (9.2). */
export const HTML_ICON_SCALE_SMALL = 2;
/** The icons in a menu's title row (9.3): Back, the category's, the coin of the money, Close. */
export const MENU_TITLE_ICON_SCALE = 2;
/** The skull in the top right corner of a tile that heals the ill pet (4.10, 9.3). */
export const TILE_ILL_SCALE = 2;
/** The coin of a price, on a tile's information line (9.3). */
export const TILE_COIN_SCALE = 1;
/** The Share symbol in the install card's text (9.7). */
export const INSTALL_ICON_SCALE = 2;
/** The title of the categories (9.3). */
export const MENU_TITLE = 'Actions';

/** The controls are beside the screen from this window width on, even in a window taller than wide (9.0). */
export const WIDE_LAYOUT_MIN_WIDTH = 760;

/**
 * The sizes of the page (9.0), in CSS pixels. The room kept for the controls is computed from them,
 * not measured, so the screen keeps its size whatever is open. The page's CSS uses the same sizes.
 */
export const PAGE_PADDING = 8;
/** Between the screen, the main buttons and the panel. */
export const PAGE_GAP = 10;
export const SCREEN_BORDER = 4;
/** The main buttons: a 36 px icon, its padding and border. Their shadow is in the gap below. */
export const MAIN_BUTTONS = 54;
/** The queue frame under them, from the adult cake (9.1). */
export const QUEUE_FRAME = 48;
/** The menu's title row: 48 px and the buttons' 3 px shadow. */
export const BUTTON_ROW = 51;
/** The panel's border (3 px) and padding (8 px, the buttons' shadows included), top and bottom. */
export const PANEL_CHROME = 22;
/** Between the menu's title row and its tiles. */
export const PANEL_GAP = 8;
/** The smallest tiles: the room kept for the menu counts these. */
export const TILE_HEIGHT = 76;
/** The tiles grow up to this where their rows fit (two, or three of categories), the screen's size being settled first. */
export const TILE_HEIGHT_MAX = 88;
export const TILE_GAP = 6;
/**
 * The categories per row (9.3): three like the items, so an adult's seven take three rows; or four where three rows of
 * the smallest tiles don't fit under the queue frame.
 */
export const CATEGORY_COLUMNS = { usual: 3, small: 4 } as const;
/** The controls column beside the screen. */
export const COLUMN_MIN = 288;
export const COLUMN_MAX = 360;
/** Below this scale, one row of tiles is enough room under the screen. */
export const SMALL_SCREEN_SCALE = 1.5;
/**
 * The stats screen at its normal icon size (9.2): a row, the gap between two, a line between two groups of stats and
 * how many there are, and the rows, Fame's from the adult cake. With less room, it is drawn one size smaller.
 */
export const STATS = { row: 36, gap: 6, line: 2, lines: 2, rows: 10, rowsWithFame: 11 } as const;

// ---------- minigames (milestone 11) ----------

/** The stage of a minigame (decision 1a): upright on a phone held upright, sideways on a wide window. */
export type Orientation = 'upright' | 'sideways';
/** The stage's fixed size in stage pixels, drawn at the largest whole scale that fits the page. */
export const STAGE_SIZE = { upright: [120, 208], sideways: [208, 120] } as const;
/** The stage's Back button (decision 9): its tap target is at least this big, in css px, from the top-right corner. */
export const STAGE_CANCEL_TARGET_CSS = 48;
/** The floor's edge is this many stage pixels above the pet's origin, so its feet stand on the floor. */
export const STAGE_FLOOR_ABOVE_FEET = 4;
/** Decision 12 of milestone 11: 3 min of game time without any input cancels a minigame. */
export const MINIGAME_IDLE_CANCEL_MS = 3 * 60_000;
/** Every board game's word at the start, the pet's reaction after a round, and the word at the end (ms). */
export const STAGE_TIMES = { wordMs: 2000, reactionMs: 2000, endWordMs: 2000 } as const;
/**
 * Dragging on the stage (milestone 12): how far beside its target a drop still counts and how far from
 * where it was pressed it must be, in stage pixels, how long a missed item takes to slide back, and the least a finger
 * gets to press, in css px.
 */
export const DRAG = { dropMargin: 8, leastPx: 8, slideBackMs: 200, touchCss: 48 } as const;
/** Rubbing on the stage: a move of this many stage pixels one way is a stroke. */
export const RUB = { strokePx: 10 } as const;
/** How fast what waits for the player blinks: on and off every frame. */
export const STAGE_BLINK_MS = FRAME_MS;
/**
 * What every board game has on the stage, per orientation (decision 1b), in stage pixels: the pet's origin
 * (where its feet stand), the discs from `pips`, `pipStep` apart, on the left, the word's top middle (the
 * words differ in width) and the top left of the Back button, top right.
 */
export const STAGE_LAYOUT: Readonly<
  Record<Orientation, { pet: Point; pips: Point; pipStep: number; word: Point; back: Point }>
> = {
  upright: { pet: [42, 118], pips: [4, 6], pipStep: 9, word: [60, 38], back: [72, 3] },
  sideways: { pet: [40, 96], pips: [4, 6], pipStep: 9, word: [104, 24], back: [160, 3] },
};
/**
 * Rock paper scissors (decisions 6a-6c): each round's neutral second and its face shown twice (500 ms each,
 * with 500 ms neutral after each), the flip and the hold; six rounds, three lost to succeed.
 */
export const RPS = {
  neutralMs: 1000,
  faceMs: 500,
  blinks: 2,
  flipMs: 500,
  holdMs: 1000,
  rounds: 6,
  lossesToSucceed: 3,
} as const;
/** Its cards' top left corners on the stage: the pet's, the player's three, and how far the chosen one rises. */
export const RPS_LAYOUT: Readonly<
  Record<Orientation, { petCard: Point; cards: readonly [Point, Point, Point]; raise: number }>
> = {
  // The pet's card beside it, three cards in a row at the bottom.
  upright: {
    petCard: [64, 78],
    cards: [
      [7, 152],
      [45, 152],
      [83, 152],
    ],
    raise: 6,
  },
  // The pet and its card on the left half, the cards on the right.
  sideways: {
    petCard: [62, 56],
    cards: [
      [105, 52],
      [141, 52],
      [177, 52],
    ],
    raise: 6,
  },
};
/**
 * Tic tac toe: the pet's turn (a short pause, then its mark alone for a moment) and how long the winning line
 * shows; three rounds, two lost to succeed.
 */
export const TTT = { rounds: 3, lossesToSucceed: 2, petPauseMs: 500, petShownMs: 500, lineMs: 1000 } as const;
/** Its board on the stage: the top left of the first square, a square's size, and from one square to the next. */
export const TTT_LAYOUT: Readonly<Record<Orientation, { board: Point; square: number; step: number }>> = {
  upright: { board: [22, 126], square: 24, step: 26 },
  sideways: { board: [116, 30], square: 24, step: 26 },
};
/**
 * Number guessing: the "?" at the start of a round, the "..." after a wrong guess, the number once found; five
 * rounds, three to succeed, each in three guesses or fewer.
 */
export const GUESS = {
  rounds: 5,
  roundsToSucceed: 3,
  numbers: 10,
  guesses: 3,
  thinkMs: 1000,
  answerMs: 1000,
  foundMs: 1000,
} as const;
/** Its places on the stage: the first tile's top left, from one tile to the next and from row to row, and the pet's thought. */
export const GUESS_LAYOUT: Readonly<
  Record<Orientation, { tiles: Point; step: number; rowStep: number; thought: Point }>
> = {
  upright: { tiles: [4, 130], step: 23, rowStep: 33, thought: [70, 78] },
  sideways: { tiles: [98, 30], step: 22, rowStep: 33, thought: [65, 54] },
};
/**
 * Mental math: a sum a round (these operations, shuffled), of numbers from 1 to `max` (`maxTimes` when
 * multiplying); how far off the two wrong cards are; four right answers to succeed; the sum alone before its
 * cards, then the marked answer.
 */
export const MATH = {
  ops: ['+', '+', '-', '-', '×', '×'],
  max: 20,
  maxTimes: 10,
  near: [1, 3],
  far: [5, 10],
  rightToSucceed: 4,
  sumMs: 500,
  answerMs: 1000,
} as const;
/** Its places on the stage: the blackboard's top left, the three cards', and how far the chosen one rises. */
export const MATH_LAYOUT: Readonly<
  Record<Orientation, { board: Point; cards: readonly [Point, Point, Point]; raise: number }>
> = {
  upright: {
    board: [8, 28],
    cards: [
      [3, 150],
      [41, 150],
      [79, 150],
    ],
    raise: 6,
  },
  sideways: {
    board: [99, 24],
    cards: [
      [91, 66],
      [129, 66],
      [167, 66],
    ],
    raise: 6,
  },
};

// ---------- cooking (milestone 12) ----------

/**
 * The chance (in %) of each surprise, the most parmesan drawn, and how long
 * the pet is happy at a plate.
 */
export const COOK = { surpriseChance: 40, flakesMax: 24, petReactMs: 2000 } as const;
/**
 * What the gestures of the recipes ask for and take (5.3): how long the result of a pour, of the stove heating up
 * and of anything else shows, and how soon after a chop the next one can come; how long the food cooks by itself, the
 * strokes of the spoon and of the parmesan, the leaves of basil, the chops of anything on a board, and the tosses of the
 * wok after each stir.
 */
export const RECIPE = {
  pourMs: 1000,
  heatMs: 1000,
  doneMs: 500,
  chopMs: 120,
  cookMs: 2000,
  strokes: 6,
  leaves: 3,
  chops: 3,
  tosses: 2,
} as const;
/**
 * The burger's surprise: how long the tomato rolls, from the board to where it stops, how many pictures one turn of it
 * has, and how many turns it makes: as many as its size needs for that way, so it rolls and doesn't slide.
 */
export const ROLL = { ms: 2500, frames: 12, turns: { upright: 1.6, sideways: 1.2 } } as const;
/**
 * A line of sauce, in points: the most it can have, how far apart they are, how far two can be and still be joined, and
 * how many make a line. It is drawn inside an oval only: on the bottom bun, from its corner, or on the lettuce, from the
 * corner of the finished dish.
 */
export const SAUCE = {
  points: 60,
  apartPx: 2,
  joinPx: 16,
  enough: 4,
  ovals: {
    bun: { middle: [23, 10], radii: [17, 6] },
    lettuce: { middle: [45, 27], radii: [25, 7] },
  },
} as const;
/** The steak turned over in the pan: how high it jumps. */
export const FLIP = { upPx: 16 } as const;
/**
 * The knife in the hand (9.8), seen from above: how far around the board it still follows the pointer, how far down it
 * the pointer holds it, how much higher it is between two chops, and its size, on the big board and on the small one.
 * The back of its blade is in its middle.
 */
export const KNIFE = {
  beside: 6,
  along: 0.32,
  upPx: 6,
  size: { upright: [10, 62], sideways: [10, 54], small: [8, 40] },
} as const;
/** The wok in the hand tosses the food when it goes up this far within this time; how long the food flies. */
export const TOSS = { upPx: 8, withinMs: 150, ms: 500 } as const;
/**
 * The white shine on the star once the recipe is finished (9.8): how long after the plate it starts, how long it
 * takes to cross, from one start to the next, and its width in stage pixels.
 */
export const STAR_SHINE = { afterMs: 400, sweepMs: 1400, everyMs: 3000, width: 3 } as const;
/** How far the spoon in the hand moves from its place, sideways and up or down, in stage pixels. */
export const TOOL_REACH: Point = [14, 6];
/** The same in a pot, whose mouth is smaller: the hand that washes the rice, and the spoon in the pasta. */
export const POT_REACH: Point = [11, 3];
/** The size of each thing of the kitchen, in stage pixels. The pet's is from its hat to the food. */
export const KITCHEN_SIZES = {
  hob: [76, 62],
  burner: [54, 30],
  knob: [14, 10],
  pot: [54, 44],
  pan: [54, 30],
  fryingPan: [82, 30],
  spoon: [8, 34],
  jug: [24, 32],
  pasta: [14, 44],
  can: [24, 38],
  salt: [16, 28],
  grater: [22, 38],
  parmesan: [24, 18],
  basil: [30, 34],
  leaf: [12, 9],
  oil: [14, 38],
  steak: [36, 20],
  bun: [46, 25],
  ketchup: [14, 38],
  patty: [36, 20],
  tomato: [40, 32],
  cheese: [30, 20],
  slices: [42, 22],
  lettuce: [40, 32],
  cut: [44, 22],
  mustard: [14, 38],
  topBun: [52, 30],
  cooker: [60, 56],
  button: [14, 10],
  cup: [24, 28],
  grains: [52, 20],
  innerPot: [52, 38],
  sink: [66, 50],
  wok: [76, 38],
  spatula: [8, 34],
  eggs: [30, 22],
  rice: [36, 26],
  lid: [64, 32],
  vegetables: [36, 26],
  scallions: [54, 28],
  riceOil: [14, 38],
  soy: [14, 38],
  smallKnife: [12, 40],
  bar: [76, 16],
  eat: [52, 16],
  clock: [17, 17],
  petEating: [32, 44],
} as const satisfies Record<string, Point>;
/** The dish of each recipe with its plate, as big as it gets, in stage pixels. */
export const DISH_SIZES: Readonly<Record<Recipe, Point>> = {
  spaghetti: [90, 47],
  burger: [90, 66],
  friedRice: [74, 56],
};
/** The dish while it is being filled: the burger has no top bun yet. */
export const SERVE_SIZES: Readonly<Record<Recipe, Point>> = { ...DISH_SIZES, burger: [90, 48] };
/** Where a recipe's dish stands, and what goes around it, as top left corners in stage pixels. */
export interface DishPlaces {
  /** The dish while it is being filled, and the one to eat or to finish. */
  serve: Point;
  dish: Point;
  bar: Point;
  eat: Point;
  eatAlone: Point;
  /** The pet's origin on the worktop, behind the finished dish; how much lower at each plate, if that is not as tall. */
  petEats: Point;
  petLower?: readonly [number, number, number];
  /** CATCH! then, as a top middle: when its hat is in the word's usual place. */
  biteWord?: Point;
}
/** The recipe page: how long the dish just chosen leaves nothing else to press, so that a double tap chooses only. */
export const PAGE = { pickMs: 300 } as const;
/** The dishes to choose from, on their page: the two at the back look smaller than the one at the front. */
export const PAGE_SIZES: Readonly<Record<'back' | 'front', Readonly<Record<Recipe, Point>>>> = {
  back: { spaghetti: [54, 28], burger: [46, 34], friedRice: [42, 35] },
  front: { spaghetti: [70, 37], burger: [66, 49], friedRice: [56, 47] },
};
/**
 * The page's places, in stage pixels: the middle of the bottom of each dish, from left to right (the second is at the
 * front), and the top left corner of the pet's thought, there and at the finished plate of the dish it craves. The
 * thought takes the place of one of the shelves (0 is the one with the oil).
 */
export const PAGE_LAYOUT: Readonly<
  Record<Orientation, { dishes: readonly [Point, Point, Point]; thought: Point; shelf: 0 | 1 }>
> = {
  upright: {
    dishes: [
      [37, 125],
      [60, 187],
      [89, 125],
    ],
    thought: [84, 28],
    shelf: 1,
  },
  sideways: {
    dishes: [
      [35, 103],
      [105, 111],
      [173, 104],
    ],
    thought: [118, 4],
    shelf: 0,
  },
};
/**
 * The kitchen, per orientation, in stage pixels: the worktop's far edge, the pet's origin behind it, the word's top
 * middle, and top left corners. Upright it is a column: the pet, the hob or the plate, then what to use. Sideways,
 * the hob or the plate is on the left, what to use on the right, and the pet in the middle. What starts a drag is
 * away from the sides, where phones have their back gesture.
 */
export const KITCHEN_LAYOUT: Readonly<
  Record<
    Orientation,
    {
      top: number;
      /** On the wall: the shelf with the oil, and the one with the wine. */
      shelves: readonly [Point, Point];
      pet: Point;
      word: Point;
      hob: Point;
      /** Under the pot and the pan. */
      burner: Point;
      /** Where each thing lies until it is used. */
      items: Readonly<Record<KitchenItem, Point>>;
      /** The can and the grater once they have been dragged there, in the middle of the pan and of the plate. */
      overPan: Point;
      overPlate: Point;
      /** The spaghetti's: the spoon in the pot, and the sink, beside the stove. */
      inPot: Point;
      sinkByHob: Point;
      /** The burger's: the bottom bun, the board with its size, the knife, what is chopped, and where the tomato stops. */
      bun: Point;
      board: Point;
      boardSize: Point;
      knife: Point;
      onBoard: Point;
      rolling: Point;
      /** The ketchup at the end. */
      besideMustard: Point;
      /** The fried rice's: the rice cooker, the sink with its jug, and the knife beside the scallions. */
      cooker: Point;
      sink: Point;
      besideSink: Point;
      smallKnife: Point;
      /** The leaves to pick, from the corner of the basil's plant. */
      leaves: readonly [Point, Point, Point];
      dishes: Readonly<Record<Recipe, DishPlaces>>;
    }
  >
> = {
  upright: {
    top: 80,
    shelves: [
      [4, 30],
      [81, 30],
    ],
    pet: [60, 90],
    word: [60, 20],
    hob: [22, 86],
    burner: [33, 103],
    items: {
      knob: [53, 133],
      pot: [33, 86],
      pan: [33, 98],
      spoon: [56, 90],
      jug: [80, 162],
      grains: [34, 95],
      innerPot: [34, 95],
      pasta: [22, 158],
      can: [82, 164],
      salt: [34, 170],
      grater: [82, 164],
      parmesan: [84, 170],
      basil: [22, 158],
      oil: [61, 154],
      steak: [57, 178],
      ketchup: [96, 160],
      patty: [42, 99],
      tomato: [70, 174],
      cheese: [70, 112],
      slices: [26, 104],
      lettuce: [70, 174],
      cut: [26, 104],
      mustard: [18, 160],
      topBun: [56, 164],
      cup: [86, 172],
      button: [53, 124],
      wok: [22, 90],
      eggs: [52, 176],
      rice: [10, 172],
      spatula: [56, 84],
      lid: [28, 156],
      vegetables: [74, 176],
      scallions: [22, 170],
      riceOil: [88, 168],
      soy: [26, 162],
    },
    leaves: [
      [1, 3],
      [17, 2],
      [9, 11],
    ],
    overPan: [48, 82],
    overPlate: [49, 69],
    inPot: [56, 76],
    sinkByHob: [27, 152],
    bun: [8, 176],
    board: [8, 83],
    boardSize: [103, 74],
    knife: [77, 90],
    onBoard: [26, 104],
    rolling: [40, 168],
    besideMustard: [37, 160],
    cooker: [30, 86],
    sink: [11, 150],
    besideSink: [86, 137],
    smallKnife: [84, 160],
    dishes: {
      spaghetti: {
        serve: [15, 155],
        dish: [15, 92],
        bar: [22, 143],
        eat: [10, 176],
        eatAlone: [34, 176],
        petEats: [60, 102],
      },
      burger: {
        serve: [15, 158],
        dish: [15, 89],
        bar: [22, 158],
        eat: [10, 181],
        eatAlone: [34, 181],
        petEats: [60, 104],
        petLower: [10, 3, 0],
      },
      friedRice: {
        serve: [23, 150],
        dish: [23, 84],
        bar: [22, 143],
        eat: [10, 176],
        eatAlone: [34, 176],
        petEats: [60, 94],
      },
    },
  },
  sideways: {
    top: 50,
    shelves: [
      [130, 16],
      [167, 16],
    ],
    pet: [104, 60],
    word: [49, 17],
    hob: [8, 54],
    burner: [21, 71],
    items: {
      knob: [35, 101],
      pot: [21, 54],
      pan: [21, 66],
      spoon: [44, 58],
      jug: [164, 72],
      grains: [20, 65],
      innerPot: [20, 65],
      pasta: [106, 64],
      can: [172, 76],
      salt: [134, 82],
      grater: [172, 76],
      parmesan: [170, 82],
      basil: [106, 64],
      oil: [146, 62],
      steak: [146, 94],
      ketchup: [184, 74],
      patty: [30, 67],
      tomato: [156, 78],
      cheese: [74, 74],
      slices: [22, 68],
      lettuce: [156, 76],
      cut: [22, 68],
      mustard: [120, 74],
      topBun: [142, 80],
      cup: [149, 78],
      button: [39, 94],
      wok: [10, 58],
      eggs: [146, 86],
      rice: [100, 82],
      spatula: [44, 52],
      lid: [109, 74],
      vegetables: [162, 80],
      scallions: [106, 80],
      riceOil: [184, 72],
      soy: [118, 74],
    },
    leaves: [
      [1, 3],
      [17, 2],
      [9, 11],
    ],
    overPan: [36, 52],
    overPlate: [44, 44],
    inPot: [44, 44],
    sinkByHob: [100, 60],
    bun: [96, 92],
    board: [4, 53],
    boardSize: [103, 62],
    knife: [82, 56],
    onBoard: [22, 68],
    rolling: [130, 82],
    besideMustard: [103, 74],
    cooker: [16, 56],
    sink: [81, 60],
    besideSink: [174, 72],
    smallKnife: [172, 74],
    dishes: {
      spaghetti: {
        serve: [106, 67],
        dish: [10, 67],
        bar: [112, 56],
        eat: [110, 90],
        eatAlone: [124, 90],
        petEats: [55, 77],
      },
      burger: {
        serve: [112, 68],
        dish: [10, 52],
        bar: [112, 56],
        eat: [103, 94],
        eatAlone: [124, 90],
        petEats: [55, 67],
        petLower: [10, 3, 0],
        biteWord: [106, 1],
      },
      friedRice: {
        serve: [110, 60],
        dish: [18, 58],
        bar: [112, 56],
        eat: [102, 94],
        eatAlone: [124, 90],
        petEats: [55, 68],
        biteWord: [106, 1],
      },
    },
  },
};
