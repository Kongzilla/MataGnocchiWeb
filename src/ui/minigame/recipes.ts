import type { Recipe } from '../../sim';
import { RECIPE } from '../constants';

// The recipes, as data (spec 5.3): what the player does, in order. Nothing in the
// kitchen's rules knows one recipe from another.

/** What the player can press in the kitchen. */
export type KitchenItem =
  | 'jug'
  | 'pasta'
  | 'pot'
  | 'knob'
  | 'can'
  | 'salt'
  | 'spoon'
  | 'pan'
  | 'grater'
  | 'parmesan'
  | 'basil'
  | 'oil'
  // The burger's. `patty` is the steak once it is in the pan; `slices` and `cut` are the tomato and the lettuce chopped.
  | 'steak'
  | 'ketchup'
  | 'patty'
  | 'tomato'
  | 'cheese'
  | 'slices'
  | 'lettuce'
  | 'cut'
  | 'mustard'
  | 'topBun'
  // The fried rice's. `grains` are the raw rice in its water, in the cooker's `innerPot`; `rice` is cooked;
  // `scallions` lie on their own small board.
  | 'cup'
  | 'grains'
  | 'innerPot'
  | 'button'
  | 'wok'
  | 'eggs'
  | 'rice'
  | 'spatula'
  | 'lid'
  | 'vegetables'
  | 'scallions'
  | 'riceOil'
  | 'soy';
/** The command words, which stay until the gesture is done. */
export type CookWord =
  | 'pour'
  | 'heat'
  | 'add'
  | 'stir'
  | 'grate'
  | 'serve'
  | 'open'
  | 'save'
  | 'catch'
  | 'chop'
  | 'flip'
  | 'toss'
  | 'wash'
  | 'drain';

/** Where a drag ends: `serve` is the dish while it is being filled, `dish` where it is eaten. */
export type Target = 'pot' | 'pan' | 'bun' | 'board' | 'cooker' | 'sink' | 'wok' | 'serve' | 'dish';
/**
 * Where an item waits when it isn't at home: put there by the gesture before, `rolling` away from the board, or the
 * ketchup's second place, `besideMustard`, or the jug's, `besideSink`. The spoon is in the pan, or `inPot`.
 */
export type Place = 'overPan' | 'overPlate' | 'onBoard' | 'rolling' | 'besideMustard' | 'besideSink' | 'inPot';

/**
 * `id`: its name in its step. `surprise`: the recipe's own, skipped when it wasn't drawn. `from`: where the item is,
 * when not at home. `doneMs`: how long the result of each gesture shows before anything else can be done; `betweenMs`:
 * the same between two gestures of the task, when it is shorter.
 */
export type Task = { id: string; surprise?: true } & (
  | {
      kind: 'tap';
      item: KitchenItem;
      from?: Place;
      word: CookWord;
      times: number;
      doneMs: number;
      betweenMs?: number;
    }
  | { kind: 'drag'; item: KitchenItem; from?: Place; onto: Target; word: CookWord; times: number; doneMs: number }
  | { kind: 'rub'; item: KitchenItem; from?: Place; word: CookWord; strokes: number; doneMs: number }
  /** Held, and moved up quickly: each time counts, in one hold or several. */
  | { kind: 'toss'; item: 'wok'; word: CookWord; times: number; doneMs: number }
  /** Ends by itself. */
  | { kind: 'wait'; ms: number }
);

const { pourMs: POUR_MS, heatMs: HEAT_MS, doneMs: DONE_MS, cookMs: COOK_MS, strokes: STROKES } = RECIPE;

/** The tasks of the three steps, in order. */
export type RecipeSteps = readonly [readonly Task[], readonly Task[], readonly Task[]];

const SPAGHETTI: RecipeSteps = [
  [
    { id: 'water', kind: 'drag', item: 'jug', onto: 'pot', word: 'pour', times: 1, doneMs: POUR_MS },
    { id: 'heat', kind: 'tap', item: 'knob', word: 'heat', times: 1, doneMs: HEAT_MS },
    { id: 'pasta', kind: 'drag', item: 'pasta', onto: 'pot', word: 'add', times: 1, doneMs: DONE_MS },
    { id: 'stir', kind: 'rub', item: 'spoon', from: 'inPot', word: 'stir', strokes: STROKES, doneMs: DONE_MS },
    { id: 'boil', kind: 'wait', ms: COOK_MS / 2 },
    { id: 'boilOver', surprise: true, kind: 'tap', item: 'knob', word: 'save', times: 1, doneMs: 0 },
    { id: 'boilOn', kind: 'wait', ms: COOK_MS / 2 },
    { id: 'drain', kind: 'drag', item: 'pot', onto: 'sink', word: 'drain', times: 1, doneMs: POUR_MS },
    { id: 'serve', kind: 'drag', item: 'pot', onto: 'serve', word: 'serve', times: 1, doneMs: POUR_MS },
  ],
  [
    { id: 'can', kind: 'drag', item: 'can', onto: 'pan', word: 'add', times: 1, doneMs: 0 },
    { id: 'open', kind: 'tap', item: 'can', from: 'overPan', word: 'open', times: 1, doneMs: POUR_MS },
    { id: 'heat', kind: 'tap', item: 'knob', word: 'heat', times: 1, doneMs: HEAT_MS },
    { id: 'salt', kind: 'drag', item: 'salt', onto: 'pan', word: 'add', times: 1, doneMs: POUR_MS },
    { id: 'stir', kind: 'rub', item: 'spoon', word: 'stir', strokes: STROKES, doneMs: DONE_MS },
    { id: 'simmer', kind: 'wait', ms: COOK_MS },
    { id: 'pour', kind: 'drag', item: 'pan', onto: 'serve', word: 'pour', times: 1, doneMs: POUR_MS },
  ],
  [
    { id: 'grater', kind: 'drag', item: 'grater', onto: 'dish', word: 'grate', times: 1, doneMs: 0 },
    // The basil can be used at once: the parmesan goes on for as long as the player holds it.
    { id: 'parmesan', kind: 'rub', item: 'parmesan', word: 'grate', strokes: STROKES, doneMs: 0 },
    { id: 'basil', kind: 'drag', item: 'basil', onto: 'dish', word: 'add', times: RECIPE.leaves, doneMs: DONE_MS },
    { id: 'oil', kind: 'drag', item: 'oil', onto: 'dish', word: 'pour', times: 1, doneMs: POUR_MS },
  ],
];

const CHOP = { kind: 'tap', word: 'chop', times: RECIPE.chops, betweenMs: RECIPE.chopMs, doneMs: DONE_MS } as const;
const CHOP_ON_BOARD = { from: 'onBoard', ...CHOP } as const;

const BURGER: RecipeSteps = [
  [
    { id: 'heat', kind: 'tap', item: 'knob', word: 'heat', times: 1, doneMs: HEAT_MS },
    { id: 'steak', kind: 'drag', item: 'steak', onto: 'pan', word: 'add', times: 1, doneMs: DONE_MS },
    { id: 'fry', kind: 'wait', ms: COOK_MS },
    { id: 'flip', kind: 'tap', item: 'patty', word: 'flip', times: 1, doneMs: DONE_MS },
    { id: 'fryOver', kind: 'wait', ms: COOK_MS },
    // A sauce is drawn for as long as the player holds it: done when it is let go.
    { id: 'ketchup', kind: 'drag', item: 'ketchup', onto: 'bun', word: 'pour', times: 1, doneMs: DONE_MS },
    { id: 'patty', kind: 'drag', item: 'patty', onto: 'bun', word: 'add', times: 1, doneMs: DONE_MS },
  ],
  [
    { id: 'tomato', kind: 'drag', item: 'tomato', onto: 'board', word: 'add', times: 1, doneMs: DONE_MS },
    {
      id: 'catch',
      surprise: true,
      kind: 'tap',
      item: 'tomato',
      from: 'rolling',
      word: 'catch',
      times: 1,
      doneMs: DONE_MS,
    },
    { id: 'chop', item: 'tomato', ...CHOP_ON_BOARD },
    { id: 'cheese', kind: 'drag', item: 'cheese', onto: 'serve', word: 'add', times: 1, doneMs: DONE_MS },
    { id: 'slices', kind: 'drag', item: 'slices', onto: 'serve', word: 'add', times: 1, doneMs: DONE_MS },
  ],
  [
    { id: 'lettuce', kind: 'drag', item: 'lettuce', onto: 'board', word: 'add', times: 1, doneMs: DONE_MS },
    { id: 'chop', item: 'lettuce', ...CHOP_ON_BOARD },
    { id: 'cut', kind: 'drag', item: 'cut', onto: 'serve', word: 'add', times: 1, doneMs: DONE_MS },
    {
      id: 'ketchup',
      kind: 'drag',
      item: 'ketchup',
      from: 'besideMustard',
      onto: 'dish',
      word: 'pour',
      times: 1,
      doneMs: DONE_MS,
    },
    { id: 'mustard', kind: 'drag', item: 'mustard', onto: 'dish', word: 'pour', times: 1, doneMs: DONE_MS },
    { id: 'topBun', kind: 'drag', item: 'topBun', onto: 'dish', word: 'add', times: 1, doneMs: DONE_MS },
  ],
];

const stirWok = (id: string): Task => ({
  id,
  kind: 'rub',
  item: 'spatula',
  word: 'stir',
  strokes: STROKES,
  doneMs: DONE_MS,
});

/** `times` at least: it goes on for as long as the player holds the wok. */
const tossWok = (id: string): Task => ({
  id,
  kind: 'toss',
  item: 'wok',
  word: 'toss',
  times: RECIPE.tosses,
  doneMs: DONE_MS,
});

/** The bowl fills by itself at the end of the first two steps. The cooker's pot has water in it from the start. */
const FRIED_RICE: RecipeSteps = [
  [
    { id: 'rice', kind: 'drag', item: 'cup', onto: 'cooker', word: 'add', times: 1, doneMs: DONE_MS },
    { id: 'wash', kind: 'rub', item: 'grains', word: 'wash', strokes: STROKES, doneMs: DONE_MS },
    { id: 'drain', kind: 'drag', item: 'innerPot', onto: 'sink', word: 'drain', times: 1, doneMs: POUR_MS },
    {
      id: 'water',
      kind: 'drag',
      item: 'jug',
      from: 'besideSink',
      onto: 'cooker',
      word: 'pour',
      times: 1,
      doneMs: POUR_MS,
    },
    { id: 'button', kind: 'tap', item: 'button', word: 'heat', times: 1, doneMs: 0 },
    { id: 'steam', kind: 'wait', ms: COOK_MS },
  ],
  [
    { id: 'oil', kind: 'drag', item: 'riceOil', onto: 'wok', word: 'pour', times: 1, doneMs: POUR_MS },
    { id: 'heat', kind: 'tap', item: 'knob', word: 'heat', times: 1, doneMs: HEAT_MS },
    { id: 'eggs', kind: 'drag', item: 'eggs', onto: 'wok', word: 'add', times: 1, doneMs: DONE_MS },
    stirWok('stirEggs'),
    { id: 'addRice', kind: 'drag', item: 'rice', onto: 'wok', word: 'add', times: 1, doneMs: DONE_MS },
    { id: 'fire', surprise: true, kind: 'drag', item: 'lid', onto: 'wok', word: 'save', times: 1, doneMs: DONE_MS },
    stirWok('stirRice'),
    tossWok('tossRice'),
  ],
  [
    { id: 'vegetables', kind: 'drag', item: 'vegetables', onto: 'wok', word: 'add', times: 1, doneMs: DONE_MS },
    stirWok('stirAll'),
    { id: 'soy', kind: 'drag', item: 'soy', onto: 'wok', word: 'pour', times: 1, doneMs: POUR_MS },
    tossWok('tossAll'),
    { id: 'chop', item: 'scallions', ...CHOP },
    { id: 'serve', kind: 'drag', item: 'wok', onto: 'serve', word: 'serve', times: 1, doneMs: POUR_MS },
    { id: 'scallions', kind: 'drag', item: 'scallions', onto: 'dish', word: 'add', times: 1, doneMs: DONE_MS },
  ],
];

export const RECIPE_STEPS: Readonly<Record<Recipe, RecipeSteps>> = {
  spaghetti: SPAGHETTI,
  burger: BURGER,
  friedRice: FRIED_RICE,
};
