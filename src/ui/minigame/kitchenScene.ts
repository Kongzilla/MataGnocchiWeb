import { poseFrameAt } from '../../render/animation';
import type { Appearance } from '../../render/appearance';
import { composeAppearance } from '../../render/compose';
import { kitchenRoom } from '../../render/kitchen';
import { shineOf } from '../../render/sprite';
import type { Point } from '../../render/sprite';
import type { CookedStep, Recipe } from '../../sim';
import { COOK, KITCHEN_LAYOUT, KITCHEN_SIZES, PAGE_LAYOUT, STAGE_LAYOUT, STAR_SHINE } from '../constants';
import { GAME_ASSETS } from '../scene';
import type { ScreenCommand } from '../scene';
import { BURGER_SCENE } from './burgerScene';
import { cookKey, cookView, plateBar, settle, taskNow } from './cooking';
import type { CookPlay, CookView } from './cooking';
import type { GameRules, StageDraw } from './game';
import { bench, halo } from './kitchenBench';
import type { RecipeScene } from './kitchenBench';
import { kitchenHit, kitchenHold, kitchenHover, kitchenTap, petEatsAt } from './kitchenHands';
import { RICE_SCENE } from './riceScene';
import { SPAGHETTI_SCENE } from './spaghettiScene';
import { NOTHING_AROUND } from './stage';
import { FOCUSED, placer, stageSprite } from './stageScene';

// The kitchen's stage (milestone 12), as a list of sprites in stage pixels, back to front: the wall, the pet, the
// worktop over its feet, what cooks and what to use (each recipe's own picture), the word or the plate's bar, Back. Pure: the DOM draws the list.

const SCENES: Readonly<Record<Recipe, RecipeScene>> = {
  spaghetti: SPAGHETTI_SCENE,
  burger: BURGER_SCENE,
  friedRice: RICE_SCENE,
};
/** The bar: its icon, its first point, and from one point to the next. */
const BAR = { icon: [3, 2], points: [17, 3], step: 11, half: 5 } as const;

/** The pet as it looks outside, awake and free, in one of its poses of the kitchen, `ms` after the pose started. */
export function petCommands(name: string, ms: number, origin: Point, draw: StageDraw): ScreenCommand[] {
  const { pet, realNow, assets = GAME_ASSETS } = draw;
  const look: Appearance = {
    ...pet,
    asleep: false,
    inBed: false,
    action: null,
    actionStartedAt: null,
    actionLengthMs: undefined,
    shaking: false,
    sneezing: false,
  };
  const anim = assets.animations.get(`pose.cooking.${name}`);
  if (!anim) throw new Error(`Missing pose.cooking.${name}`);
  const pose = poseFrameAt(anim, ms, realNow);
  return composeAppearance(look, pose, assets.library, origin).map(({ layer, ...c }) => c);
}

/**
 * The wall and its shelves, the pet behind the worktop (or not yet: `pet` null), the worktop over its feet. What the
 * pet thinks of, if anything, takes the place of a shelf.
 */
export function backdrop(draw: StageDraw, pet: ScreenCommand[] | null, thought: Thought | null): ScreenCommand[] {
  const { layout, assets } = draw;
  const place = KITCHEN_LAYOUT[layout.orientation];
  const at = placer(assets);
  const { wall, worktop } = kitchenRoom({ ...layout, top: place.top }, draw.around ?? NOTHING_AROUND);
  const room = (sprite: typeof wall, y: number): ScreenCommand => ({
    sprite,
    x: 0 - sprite.origin[0],
    y: y - sprite.origin[1],
    recolor: null,
  });
  const page = PAGE_LAYOUT[layout.orientation];
  const shelves = (['oil', 'wine'] as const).flatMap((id, i) =>
    thought && page.shelf === i ? [] : [at(`cooking.shelf.${id}`, ...place.shelves[i as 0 | 1])],
  );
  const bubble = thought ? thoughtCommands(thought, draw) : [];
  return [room(wall, 0), ...shelves, ...(pet ?? []), ...bubble, room(worktop, place.top)];
}

/** The dish the pet craves, with a heart once it gets it. */
export interface Thought {
  recipe: Recipe;
  heart: boolean;
}
/** The white of the bubble, from its sprite's corner: its small bubble hangs off on the left. */
const BUBBLE = { left: 4, width: 28, height: 24 } as const;
const HEART: Point = [21, 1];

function thoughtCommands({ recipe, heart }: Thought, { layout, assets }: StageDraw): ScreenCommand[] {
  const at = placer(assets);
  const [x, y] = PAGE_LAYOUT[layout.orientation].thought;
  const dish = stageSprite(`cooking.craving.${recipe}`, assets);
  const left = x + BUBBLE.left + Math.floor((BUBBLE.width - dish.width) / 2);
  const top = y + Math.floor((BUBBLE.height - dish.height) / 2);
  return [
    at('numberGuessing.thought', x, y),
    at(dish.name, left, top),
    ...(heart ? [at('cooking.heart', x + HEART[0], y + HEART[1])] : []),
  ];
}

/** The first item of the next step, in the hand at a plate, already shows that step: where it goes. */
function showsNext(p: CookPlay, held: boolean): CookPlay {
  return held && p.phase === 'plate' ? { ...p, phase: 'cook', step: (p.step + 1) as CookedStep, task: 0, count: 0 } : p;
}

/** What the pet that eats slurps, over the plate. */
const isStrand = ({ sprite: { name } }: ScreenCommand) => name.startsWith('prop.cooking.strand');

/** Everything on the stage, back to front. */
export function kitchenCommands(play: CookPlay, draw: StageDraw): ScreenCommand[] {
  const { layout, realNow, assets } = draw;
  const { orientation } = layout;
  // An item turned with the phone is back home, whatever the last event said.
  const hold = play.hold?.orientation === orientation ? play.hold : null;
  const p: CookPlay = { ...showsNext(settle(play, realNow), hold !== null), hold };
  const view = cookView(p, realNow);
  const place = KITCHEN_LAYOUT[orientation];
  const dishes = place.dishes[p.recipe];
  const at = placer(assets);
  const b = bench(p, view, draw, hold);
  const { put } = b;
  const scene = SCENES[p.recipe];

  const eats = view.waits === 'pet';
  const isOver = (c: ScreenCommand) =>
    isStrand(c) || (scene.grabs === true && c.sprite.name.startsWith('gnocchi.arms'));
  const happy = view.plateMs !== null && view.plateMs < COOK.petReactMs;
  const pose = view.surprise ? 'surprised' : eats ? scene.bite : happy ? 'happy' : 'watch';
  const pet = petCommands(
    pose,
    happy ? realNow - view.plateMs! : 0,
    eats ? petEatsAt(p, orientation) : place.pet,
    draw,
  );
  // The dish it craves, finished.
  const gets = p.craved && view.offer?.step === 3;
  const out = backdrop(draw, eats ? null : pet, gets ? { recipe: p.recipe, heart: true } : null);
  const [petX, petY] = eats ? petEatsAt(p, orientation) : place.pet;
  out.push(put('shadow.pet', [petX - 15, eats ? petY - 3 : place.top + 1]));
  // Up on the worktop, behind the plate: its light first, so it stays around the whole pet.
  if (eats) {
    const body = pet.filter((c) => !isStrand(c));
    out.push(...(view.lit ? body.map(halo) : []), ...body.filter((c) => !isOver(c)));
  }

  // The step's last result still shows: its scene stays until the plate comes.
  const cooks = p.phase === 'cook' || view.result !== null;
  out.push(...(cooks ? scene.cook(b) : scene.dish(b, dishes.dish)));
  if (eats) out.push(...pet.filter(isOver));

  if (view.offer) {
    const next = view.canGoOn ? taskNow(p) : null;
    if (next && next.kind !== 'wait') out.push(...b.item(next.item));
    out.push(...barCommands(p, view, draw));
    // Yellow under the keyboard; alone, it blinks. Its letters stay black.
    const yellow = view.waits === 'eat' ? view.lit : view.keyboard === 'eat';
    out.push(put(`eat.${view.offer.cost}`, view.canGoOn ? dishes.eat : dishes.eatAlone, yellow ? FOCUSED : null));
  }
  if (view.word) {
    const id = `word.${view.word}`;
    const [middle, top] = (eats ? dishes.biteWord : undefined) ?? place.word;
    out.push(put(id, [middle - Math.floor(stageSprite(`cooking.${id}`, assets).width / 2), top]));
  }
  if (view.clock) out.push(put('clock', [place.word[0] - (KITCHEN_SIZES.clock[0] - 1) / 2, place.word[1]]));
  out.push(...b.inHand);
  const [backX, backY] = STAGE_LAYOUT[orientation].back;
  out.push(at('boardGames.button.back', backX, backY, view.keyboard === 'back' ? FOCUSED : null));
  return out;
}

/** The Hunger bar under the plate: what the pet has, what this plate adds, and the star of the finished recipe. */
function barCommands(p: CookPlay, view: CookView, { layout, hunger, assets }: StageDraw): ScreenCommand[] {
  const at = placer(assets);
  const [x, y] = KITCHEN_LAYOUT[layout.orientation].dishes[p.recipe].bar;
  const bar = plateBar(hunger?.value ?? 0, hunger?.max ?? 5, p.offers, view.step as CookedStep);
  const [left, top] = [x + BAR.points[0], y + BAR.points[1]];
  const out = [at('cooking.bar', x, y), at('icon.hunger', x + BAR.icon[0], y + BAR.icon[1])];
  for (let i = 0; i < Math.ceil(bar.max); i++) {
    out.push(at('cooking.bar.point', left + i * BAR.step, top));
    for (const half of [0, 1]) {
      const to = i + (half + 1) / 2;
      const id = to <= bar.have ? 'have' : to <= bar.have + bar.gain ? 'gain' : null;
      if (id) out.push(at(`cooking.bar.${id}`, left + i * BAR.step + 1 + half * BAR.half, top + 1));
    }
  }
  // Empty until the recipe is finished, even when an earlier plate already fills the bar up to it.
  const star = stageSprite(view.step === 3 ? 'cooking.star' : 'cooking.star.empty', assets);
  const lit = at(star.name, left + Math.round(bar.star * BAR.step) - star.origin[0], top + 4 - star.origin[1]);
  out.push(lit);
  if (view.step === 3) out.push(...starShine(lit, view.plateMs ?? 0));
  return out;
}

/** The star of the finished recipe: a thin white shine crosses it from left to right, again and again (9.8). */
function starShine(star: ScreenCommand, plateMs: number): ScreenCommand[] {
  const { afterMs, sweepMs, everyMs, width } = STAR_SHINE;
  const ms = (plateMs - afterMs) % everyMs;
  if (ms < 0 || ms >= sweepMs) return [];
  const { sprite } = star;
  // It leans, so it starts further left than the bottom row's edge.
  const from = -width - Math.floor(sprite.height / 2);
  const at = from + 1 + Math.floor((ms / sweepMs) * (sprite.width - from - 1));
  return [{ ...star, sprite: shineOf(sprite, at, width) }];
}

/** The rules of a dish being cooked, once its recipe is chosen (`recipePage.ts`). */
export const RECIPE_RULES: Omit<GameRules<CookPlay>, 'start'> = {
  over: ({ recipe, eaten }) => (eaten === null ? null : { recipe, step: eaten }),
  key: cookKey,
  tap: kitchenTap,
  hold: kitchenHold,
  hover: kitchenHover,
  isTarget: (play, layout, x, y, realNow) => kitchenHit(play, layout, x, y, realNow) !== null,
  commands: kitchenCommands,
  solution: ({ recipe, surprises: { own, bite } }) =>
    [own && SCENES[recipe].surprise, bite && `a bite at plate ${bite}`].filter(Boolean).join(', ') || 'no surprise',
};
