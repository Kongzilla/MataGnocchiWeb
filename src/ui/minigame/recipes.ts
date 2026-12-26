import type { Recipe } from '../../sim';
import { RECIPE } from '../constants';

// The recipes, as data (docs/new-features.md, milestone 12): what the player does, in order. Nothing in the
// kitchen's rules knows one recipe from another.

/** What the player can press in the kitchen. */
export type KitchenItem =
  'jug' | 'pasta' | 'pot' | 'knob' | 'can' | 'spoon' | 'pan' | 'grater' | 'parmesan' | 'basil' | 'oil';
/** The command words, which stay until the gesture is done. */
export type CookWord = 'pour' | 'heat' | 'add' | 'stir' | 'grate' | 'serve' | 'open' | 'save' | 'catch';

/** `doneMs`: how long the result of each gesture shows before anything else can be done. */
export type Task =
  | { kind: 'tap'; item: KitchenItem; word: CookWord; times: number; doneMs: number }
  | { kind: 'drag'; item: KitchenItem; onto: 'pot' | 'pan' | 'plate'; word: CookWord; times: number; doneMs: number }
  | { kind: 'rub'; item: KitchenItem; word: CookWord; strokes: number; doneMs: number }
  /** Ends by itself. `boilsOver`: the recipe's surprise can come in the middle of it. */
  | { kind: 'wait'; ms: number; boilsOver?: true };

const { pourMs: POUR_MS, heatMs: HEAT_MS, doneMs: DONE_MS, cookMs: COOK_MS, strokes: STROKES } = RECIPE;

export const SPAGHETTI: { id: Recipe; steps: readonly [readonly Task[], readonly Task[], readonly Task[]] } = {
  id: 'spaghetti',
  steps: [
    [
      { kind: 'drag', item: 'jug', onto: 'pot', word: 'pour', times: 1, doneMs: POUR_MS },
      { kind: 'tap', item: 'knob', word: 'heat', times: 1, doneMs: HEAT_MS },
      { kind: 'drag', item: 'pasta', onto: 'pot', word: 'add', times: 1, doneMs: DONE_MS },
      { kind: 'wait', ms: COOK_MS, boilsOver: true },
      { kind: 'drag', item: 'pot', onto: 'plate', word: 'serve', times: 1, doneMs: POUR_MS },
    ],
    [
      { kind: 'drag', item: 'can', onto: 'pan', word: 'add', times: 1, doneMs: 0 },
      { kind: 'tap', item: 'can', word: 'open', times: 1, doneMs: POUR_MS },
      { kind: 'tap', item: 'knob', word: 'heat', times: 1, doneMs: HEAT_MS },
      { kind: 'rub', item: 'spoon', word: 'stir', strokes: STROKES, doneMs: DONE_MS },
      { kind: 'wait', ms: COOK_MS },
      { kind: 'drag', item: 'pan', onto: 'plate', word: 'pour', times: 1, doneMs: POUR_MS },
    ],
    [
      { kind: 'drag', item: 'grater', onto: 'plate', word: 'grate', times: 1, doneMs: 0 },
      // The basil can be used at once: the parmesan goes on for as long as the player holds it.
      { kind: 'rub', item: 'parmesan', word: 'grate', strokes: STROKES, doneMs: 0 },
      { kind: 'drag', item: 'basil', onto: 'plate', word: 'add', times: RECIPE.leaves, doneMs: DONE_MS },
      { kind: 'drag', item: 'oil', onto: 'plate', word: 'pour', times: 1, doneMs: POUR_MS },
    ],
  ],
};
