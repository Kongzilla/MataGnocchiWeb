import type { Recipe } from '../../sim';
import { RECIPE } from '../constants';

// The recipes, as data (spec 5.3): what the player does, in order. Nothing in the
// kitchen's rules knows one recipe from another.

/** The recipes the kitchen can cook so far. */
export type KitchenRecipe = Extract<Recipe, 'spaghetti'>;
/** What the player can press in the kitchen. */
export type KitchenItem =
  'jug' | 'pasta' | 'pot' | 'knob' | 'can' | 'spoon' | 'pan' | 'grater' | 'parmesan' | 'basil' | 'oil';
/** The command words, which stay until the gesture is done. */
export type CookWord = 'pour' | 'heat' | 'add' | 'stir' | 'grate' | 'serve' | 'open' | 'save' | 'catch';

/** Where a drag ends: `serve` is the dish while it is being filled, `dish` where it is eaten. */
export type Target = 'pot' | 'pan' | 'serve' | 'dish';
/** Where a gesture puts an item that then waits for another one. */
export type Place = 'overPan' | 'overPlate';

/**
 * `id`: its name in its step. `surprise`: the recipe's own, skipped when it wasn't drawn. `from`: where the item is,
 * when not at home. `doneMs`: how long the result of each gesture shows before anything else can be done.
 */
export type Task = { id: string; surprise?: true } & (
  | { kind: 'tap'; item: KitchenItem; from?: Place; word: CookWord; times: number; doneMs: number }
  | { kind: 'drag'; item: KitchenItem; from?: Place; onto: Target; word: CookWord; times: number; doneMs: number }
  | { kind: 'rub'; item: KitchenItem; word: CookWord; strokes: number; doneMs: number }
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
    { id: 'boil', kind: 'wait', ms: COOK_MS / 2 },
    { id: 'boilOver', surprise: true, kind: 'tap', item: 'knob', word: 'save', times: 1, doneMs: 0 },
    { id: 'boilOn', kind: 'wait', ms: COOK_MS / 2 },
    { id: 'serve', kind: 'drag', item: 'pot', onto: 'serve', word: 'serve', times: 1, doneMs: POUR_MS },
  ],
  [
    { id: 'can', kind: 'drag', item: 'can', onto: 'pan', word: 'add', times: 1, doneMs: 0 },
    { id: 'open', kind: 'tap', item: 'can', from: 'overPan', word: 'open', times: 1, doneMs: POUR_MS },
    { id: 'heat', kind: 'tap', item: 'knob', word: 'heat', times: 1, doneMs: HEAT_MS },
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

export const RECIPE_STEPS: Readonly<Record<KitchenRecipe, RecipeSteps>> = { spaghetti: SPAGHETTI };
