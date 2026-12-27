import { RECIPES } from '../../sim';
import type { PlateOffer, Recipe } from '../../sim';
import type { Point } from '../../render/sprite';
import { KITCHEN_LAYOUT, PAGE, PAGE_LAYOUT, PAGE_SIZES, STAGE_BLINK_MS, STAGE_LAYOUT } from '../constants';
import type { Orientation } from '../constants';
import type { ScreenCommand } from '../scene';
import { startCooking } from './cooking';
import type { CookPlay } from './cooking';
import type { GameRules, StageDraw } from './game';
import { touchBox } from './gestures';
import { cardRowKey } from './keyboard';
import type { KeyboardPlace } from './keyboard';
import { halo } from './kitchenBench';
import { RECIPE_RULES, backdrop, petCommands } from './kitchenScene';
import type { StageLayout } from './stage';
import { FOCUSED, hitsBack, inBox, placer } from './stageScene';

// The kitchen as the player finds it (spec 5.3, 9.8): the page of the recipes, with the dish the pet craves in its
// thought, then what is being cooked. Leaving is the same everywhere: there is no way back to the page.

/** The keyboard on the page: `cursor` is a dish, from left to right. */
export interface KitchenPlay extends KeyboardPlace {
  seed: number;
  /** Real ms the page opened, for its blink. */
  openedAt: number;
  offers: readonly PlateOffer[];
  craving: Recipe | null;
  /** What is being cooked; null on the page. */
  cook: CookPlay | null;
}

export function startKitchen(
  seed: number,
  realNow: number,
  offers: readonly PlateOffer[],
  craving: Recipe | null,
): KitchenPlay {
  return { seed, openedAt: realNow, offers, craving, cook: null };
}

/** The recipe starts, a moment later: the second tap of a double tap does nothing. */
export function chooseRecipe(k: KitchenPlay, recipe: Recipe, realNow: number): KitchenPlay {
  if (k.cook) return k;
  return { ...k, cook: startCooking(k.seed, realNow + PAGE.pickMs, k.offers, recipe, recipe === k.craving) };
}

/** A dish of the page. */
interface PageDish {
  recipe: Recipe;
  row: 'back' | 'front';
  at: Point;
  size: Point;
}

/** The dishes from left to right: the one the pet craves is in the middle, at the front (the burger without a craving). */
export function pageDishes(craving: Recipe | null, orientation: Orientation): readonly PageDish[] {
  const front = craving ?? 'burger';
  const [left, right] = RECIPES.filter((recipe) => recipe !== front);
  return [left!, front, right!].map((recipe, i) => {
    const row = i === 1 ? 'front' : 'back';
    const size = PAGE_SIZES[row][recipe];
    const [middle, bottom] = PAGE_LAYOUT[orientation].dishes[i]!;
    return { recipe, row, at: [middle - size[0] / 2, bottom - size[1]], size };
  });
}

/** The dish under stage pixel (x, y), the Back button, or nothing. */
export function pageHit(craving: Recipe | null, layout: StageLayout, x: number, y: number): Recipe | 'back' | null {
  if (hitsBack(layout, x, y)) return 'back';
  const dishes = pageDishes(craving, layout.orientation);
  // On the dish itself first: around them, two can be near each other.
  const on = dishes.find(({ at, size }) => inBox(x, y, at, ...size));
  if (on) return on.recipe;
  const beside = dishes.find(({ at, size }) => {
    const [left, top, width, height] = touchBox([...at, ...size], layout);
    return inBox(x, y, [left, top], width, height);
  });
  return beside?.recipe ?? null;
}

/** The page, back to front. */
function pageCommands(k: KitchenPlay, draw: StageDraw): ScreenCommand[] {
  const { layout, realNow, assets } = draw;
  const { orientation } = layout;
  const { pet, top } = KITCHEN_LAYOUT[orientation];
  const at = placer(assets);
  const thought = k.craving && { recipe: k.craving, heart: false };
  const out = backdrop(draw, petCommands('watch', 0, pet, draw), thought);
  out.push(at('cooking.shadow.pet', pet[0] - 15, top + 1));
  const lit = Math.floor((realNow - k.openedAt) / STAGE_BLINK_MS) % 2 === 1;
  pageDishes(k.craving, orientation).forEach(({ recipe, row, at: [x, y], size: [width, height] }, i) => {
    const dish = at(`cooking.page.${row}.${recipe}`, x, y);
    // All of them, or the one under the keyboard.
    const waits = !k.onBack && (k.cursor === undefined || k.cursor === i);
    out.push(at('cooking.shadow.pot', x + Math.floor((width - 48) / 2) + 2, y + height - 13));
    out.push(...(lit && waits ? [halo(dish)] : []), dish);
  });
  const [backX, backY] = STAGE_LAYOUT[orientation].back;
  out.push(at('boardGames.button.back', backX, backY, k.onBack ? FOCUSED : null));
  return out;
}

/** The same kitchen with this play of the recipe, or with nothing changed. */
const cooked = (k: KitchenPlay, next: CookPlay | 'cancel'): KitchenPlay | 'cancel' =>
  next === 'cancel' ? next : next === k.cook ? k : { ...k, cook: next };

/** The rules of the kitchen. Its play starts with the pet's plates and craving, so it has no `start` from a seed alone. */
export const COOKING_RULES: Omit<GameRules<KitchenPlay>, 'start'> = {
  over: ({ cook }, realNow) => (cook ? RECIPE_RULES.over(cook, realNow) : null),
  key: (k, key, realNow) => {
    if (k.cook) return cooked(k, RECIPE_RULES.key(k.cook, key, realNow));
    const next = cardRowKey(k, key, RECIPES.length, true);
    if (typeof next !== 'object' || !('pick' in next)) return next;
    // The same order whatever the phone's side.
    return chooseRecipe(k, pageDishes(k.craving, 'upright')[next.pick]!.recipe, realNow);
  },
  tap: (k, layout, x, y, realNow) => {
    if (k.cook) return cooked(k, RECIPE_RULES.tap(k.cook, layout, x, y, realNow));
    const hit = pageHit(k.craving, layout, x, y);
    return hit === 'back' ? 'cancel' : hit ? chooseRecipe(k, hit, realNow) : k;
  },
  hold: (k, layout, e, realNow) => {
    const next = k.cook && RECIPE_RULES.hold!(k.cook, layout, e, realNow);
    return next === k.cook ? k : { ...k, cook: next };
  },
  hover: (k, layout, at, realNow) => {
    const next = k.cook && RECIPE_RULES.hover!(k.cook, layout, at, realNow);
    return next === k.cook ? k : { ...k, cook: next };
  },
  isTarget: (k, layout, x, y, realNow) =>
    k.cook ? RECIPE_RULES.isTarget(k.cook, layout, x, y, realNow) : pageHit(k.craving, layout, x, y) !== null,
  commands: (k, draw) => (k.cook ? RECIPE_RULES.commands(k.cook, draw) : pageCommands(k, draw)),
  solution: (k, realNow) =>
    k.cook ? RECIPE_RULES.solution(k.cook, realNow) : k.craving ? `it craves ${k.craving}` : 'no craving',
};
