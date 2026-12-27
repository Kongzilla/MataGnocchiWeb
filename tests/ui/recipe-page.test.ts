import { describe, expect, it } from 'vitest';
import { RECIPES } from '../../src/sim';
import type { Recipe } from '../../src/sim';
import { KITCHEN_LAYOUT, PAGE, STAGE_SIZE } from '../../src/ui/constants';
import type { Orientation } from '../../src/ui/constants';
import { cookView, startCooking } from '../../src/ui/minigame/cooking';
import { COOKING_RULES, chooseRecipe, pageDishes, startKitchen } from '../../src/ui/minigame/recipePage';
import type { KitchenPlay } from '../../src/ui/minigame/recipePage';
import type { ScreenCommand } from '../../src/ui/scene';
import { CALM, YOUNG, atPlate, cook, cookUntil, seedWith } from './kitchen';
import { ORIENTATIONS, WIDEST_PET, backAt, isPet, layoutOf, named, painted } from './stage';

// The page of the recipes, and the dish the pet craves in its thought (spec 5.3, 9.8).

const page = (craving: Recipe | null = null, seed = CALM) => startKitchen(seed, 0, YOUNG, craving);
const draw = (k: KitchenPlay, t: number, o: Orientation = 'upright'): ScreenCommand[] =>
  COOKING_RULES.commands(k, { layout: layoutOf(o), pet: WIDEST_PET, realNow: t, hunger: { value: 1, max: 5 } });
const names = (k: KitchenPlay, t: number, o?: Orientation) => draw(k, t, o).map((c) => c.sprite.name);
const middleOf = (recipe: Recipe, o: Orientation, craving: Recipe | null = null) => {
  const { at, size } = pageDishes(craving, o).find((d) => d.recipe === recipe)!;
  const [[x, y], [w, h]] = [at, size];
  return [x + Math.floor(w / 2), y + Math.floor(h / 2)] as const;
};
const tap = (k: KitchenPlay, [x, y]: readonly [number, number], t: number, o: Orientation = 'upright') => {
  const next = COOKING_RULES.tap(k, layoutOf(o), x, y, t);
  if (next === 'cancel') throw new Error('that was the Back button');
  return next;
};
const keys = (k: KitchenPlay, t: number, ...all: string[]) =>
  all.reduce<KitchenPlay>((q, key) => {
    const next = COOKING_RULES.key(q, key, t);
    if (next === 'cancel') throw new Error('cancelled');
    return next;
  }, k);

describe('choosing a recipe', () => {
  it.each(ORIENTATIONS)('a tap on each dish starts its own recipe, %s', (o) => {
    for (const craving of [null, ...RECIPES]) {
      for (const recipe of RECIPES) {
        const at = middleOf(recipe, o, craving);
        const k = tap(page(craving), at, 1000, o);
        expect(k.cook).toMatchObject({ recipe, step: 1, task: 0, phase: 'cook' });
        expect(COOKING_RULES.isTarget(page(craving), layoutOf(o), ...at, 0)).toBe(true);
      }
    }
    expect(tap(page(), [2, KITCHEN_LAYOUT[o].top - 4], 0, o).cook).toBeNull();
  });

  it('the dish it craves is at the front, in the middle; the burger when it craves none', () => {
    for (const o of ORIENTATIONS) {
      for (const craving of [null, ...RECIPES]) {
        const dishes = pageDishes(craving, o);
        const front = craving ?? 'burger';
        expect(dishes.map((d) => d.recipe).sort()).toEqual([...RECIPES].sort());
        expect(dishes[1]).toMatchObject({ recipe: front, row: 'front' });
        const bottoms = dishes.map(({ at, size }) => at[1] + size[1]);
        expect(Math.max(...bottoms)).toBe(bottoms[1]);
        expect(names(page(craving), 0, o).filter((n) => n.startsWith('cooking.page.front'))).toEqual([
          `cooking.page.front.${front}`,
        ]);
      }
    }
  });

  it('the keyboard goes from left to right: the first arrow shows the middle one, Enter picks it', () => {
    for (const o of ORIENTATIONS) {
      const xs = pageDishes('friedRice', o).map(({ at }) => at[0]);
      expect(xs).toEqual([...xs].sort((a, b) => a - b));
    }
    for (const recipe of RECIPES) expect(keys(page(recipe), 0, 'ArrowLeft', 'Enter').cook?.recipe).toBe(recipe);
    expect(keys(page('spaghetti'), 0, 'ArrowRight', 'ArrowLeft', 'Enter').cook?.recipe).toBe('burger');
    expect(keys(page(), 0, 'Enter').cook).toBeNull(); // nothing is shown yet
    expect(keys(page(), 0, 'ArrowRight', 'Enter').cook?.recipe).toBe('burger');
    expect(keys(page(), 0, 'ArrowRight', 'ArrowLeft', ' ').cook?.recipe).toBe('spaghetti');
    expect(keys(page(), 0, 'ArrowRight', 'ArrowRight', 'Enter').cook?.recipe).toBe('friedRice');
  });

  it('the three dishes blink, then only the one under the keyboard', () => {
    const lit = (k: KitchenPlay, t: number) => names(k, t).filter((n) => n.startsWith('halo.'));
    expect(lit(page(), 0)).toEqual([]);
    expect(lit(page(), 500)).toHaveLength(3);
    expect(lit(keys(page(), 0, 'ArrowLeft'), 500)).toEqual(['halo.cooking.page.front.burger']);
    expect(lit(keys(page(), 0, 'ArrowUp'), 500)).toEqual([]);
  });

  it.each(ORIENTATIONS)('a second tap within 300 ms does nothing, wherever it falls, %s', (o) => {
    const [w, h] = STAGE_SIZE[o];
    for (const recipe of RECIPES) {
      const k = tap(page(), middleOf(recipe, o), 1000, o);
      for (const t of [1000, 1000 + PAGE.pickMs - 1]) {
        expect(tap(k, middleOf(recipe, o), t, o)).toBe(k);
        expect(keys(k, t, 'Enter')).toBe(k);
        for (let y = KITCHEN_LAYOUT[o].top; y < h; y += 7)
          for (let x = 0; x < w; x += 7)
            expect(COOKING_RULES.isTarget(k, layoutOf(o), x, y, t), `${recipe} ${x},${y}`).toBe(false);
      }
      expect(cookView(k.cook!, 1000 + PAGE.pickMs - 1)).toMatchObject({ waits: null, word: null, result: null });
      expect(cookView(k.cook!, 1000 + PAGE.pickMs).waits).not.toBeNull();
    }
  });

  it("the surprises are the seed's, whatever is chosen and whenever", () => {
    for (const seed of [CALM, seedWith(true, 2), seedWith(false, 3)]) {
      const { surprises } = startCooking(seed, 0, YOUNG, 'spaghetti');
      for (const recipe of RECIPES)
        expect(chooseRecipe(page('burger', seed), recipe, 5000).cook!.surprises).toEqual(surprises);
    }
  });

  it('Back leaves the kitchen, on the page and in a recipe: there is no way back to the page', () => {
    for (const o of ORIENTATIONS) {
      const cooking = chooseRecipe(page(), 'burger', 0);
      for (const k of [page(), cooking]) {
        expect(COOKING_RULES.tap(k, layoutOf(o), ...backAt(o), 1000)).toBe('cancel');
        expect(COOKING_RULES.key(keys(k, 1000, 'ArrowUp'), 'Enter', 1000)).toBe('cancel');
      }
    }
    // Down comes back to the dishes.
    expect(keys(page(), 0, 'ArrowUp', 'ArrowDown', 'Enter').cook?.recipe).toBe('burger');
  });
});

describe('the page', () => {
  it.each(ORIENTATIONS)('is all on the stage, and nothing covers a dish, the thought or Back, %s', (o) => {
    const [w, h] = STAGE_SIZE[o];
    for (const craving of [null, ...RECIPES]) {
      const commands = draw(page(craving), 500, o).filter((c) => !named('cooking.wall', 'cooking.worktop')(c));
      const off = commands.filter(
        (c) => !isPet(c) && (c.x < 0 || c.y < 0 || c.x + c.sprite.width > w || c.y + c.sprite.height > h),
      );
      expect(off.map((c) => c.sprite.name)).toEqual([]);
      const groups = [
        ...RECIPES.map((r) => named(`cooking.page.back.${r}`, `cooking.page.front.${r}`)),
        named('numberGuessing.thought', 'cooking.craving.'),
        named('boardGames.button.'),
        (c: ScreenCommand) => isPet(c),
        named('cooking.shelf.'),
      ].map((is) => painted(commands.filter(is)));
      const together = new Set(groups.flatMap((g) => [...g]));
      // The pet's feet are behind the worktop: only the dishes are near them.
      expect(together.size, `${craving}`).toBe(groups.reduce((sum, g) => sum + g.size, 0));
    }
  });

  it('the thought shows the craving, and nothing without one', () => {
    for (const recipe of RECIPES) {
      expect(names(page(recipe), 0)).toEqual(
        expect.arrayContaining(['numberGuessing.thought', `cooking.craving.${recipe}`]),
      );
      expect(names(page(recipe), 0)).not.toContain('cooking.heart');
      expect(COOKING_RULES.solution(page(recipe), 0)).toBe(`it craves ${recipe}`);
    }
    expect(names(page(), 0).filter((n) => /thought|craving/.test(n))).toEqual([]);
  });

  it.each(ORIENTATIONS)('the thought comes back with a heart at the finished plate of that dish only, %s', (o) => {
    const isThought = (n: string) => /thought|craving|heart/.test(n);
    for (const recipe of RECIPES) {
      for (const craved of [true, false]) {
        for (const step of [1, 2, 3] as const) {
          const { p, t } = cookUntil({ ...cook(recipe), craved }, atPlate(step), layoutOf(o));
          const seen = names({ ...page(recipe), cook: p }, t, o).filter(isThought);
          expect(seen, `${recipe} ${craved} ${step}`).toEqual(
            craved && step === 3 ? ['numberGuessing.thought', `cooking.craving.${recipe}`, 'cooking.heart'] : [],
          );
        }
      }
    }
  });

  it('knows the craved dish when it is chosen', () => {
    expect(chooseRecipe(page('burger'), 'burger', 0).cook!.craved).toBe(true);
    expect(chooseRecipe(page('burger'), 'spaghetti', 0).cook!.craved).toBe(false);
    expect(chooseRecipe(page(), 'spaghetti', 0).cook!.craved).toBe(false);
  });
});
