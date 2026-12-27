import type { CookedStep, PlateOffer, Recipe } from '../../src/sim';
import { DISH_SIZES, KITCHEN_LAYOUT, KITCHEN_SIZES, SAUCE, SERVE_SIZES } from '../../src/ui/constants';
import { cookView, settle, startCooking, tasksOf } from '../../src/ui/minigame/cooking';
import type { CookPlay } from '../../src/ui/minigame/cooking';
import { itemAt, kitchenHold, kitchenTap, petEatsAt, sinkAt } from '../../src/ui/minigame/kitchenHands';
import { RECIPE_STEPS } from '../../src/ui/minigame/recipes';
import type { KitchenItem, Target } from '../../src/ui/minigame/recipes';
import { layoutOf } from './stage';

// A player in the kitchen (milestone 12), for the tests: the gestures, and cooking up to a moment.

export const offers = (...cost: number[]): PlateOffer[] =>
  [1.5, 2.5, 3.5].map((hunger, i) => ({
    step: (i + 1) as CookedStep,
    hunger,
    cost: cost[i] ?? 99,
    affordable: cost[i] !== undefined,
  }));
export const YOUNG = offers(1, 1, 2);
export const ADULT = offers(1, 2, 3).map((o) => (o.step === 2 ? { ...o, hunger: 3 } : o));
export const UP = layoutOf('upright');

/** A seed whose surprises are these. */
export function seedWith(own: boolean, bite: CookedStep | null): number {
  for (let seed = 1; seed < 5000; seed++) {
    const { surprises } = startCooking(seed, 0, YOUNG, 'spaghetti');
    if (surprises.own === own && surprises.bite === bite) return seed;
  }
  throw new Error('no such seed');
}
export const CALM = seedWith(false, null);
/** Every recipe the kitchen can cook. */
export const COOKABLE = Object.keys(RECIPE_STEPS) as Recipe[];
export const cook = (recipe: Recipe, seed = CALM, plates = YOUNG) => startCooking(seed, 0, plates, recipe);

export type At = readonly [number, number];
export const middle = (item: KitchenItem, o = UP): At => {
  const place = KITCHEN_LAYOUT[o.orientation];
  const [x, y] = place.items[item];
  const [w, h] = KITCHEN_SIZES[item];
  return [x + Math.floor(w / 2), y + Math.floor(h / 2)];
};
/** The middle of what waits, where it is now: over the pan, on the board, rolling. */
export const waiting = (play: CookPlay, t: number, o = UP): At => {
  const { waits } = cookView(play, t);
  if (waits === null || waits === 'pet' || waits === 'eat') throw new Error(`no item waits, but ${waits}`);
  const [x, y] = itemAt(play, waits, o.orientation, t);
  const [w, h] = KITCHEN_SIZES[waits];
  return [x + Math.floor(w / 2), y + Math.floor(h / 2)];
};
/** Where a drag ends, and its size. */
export function targetBox(onto: Target, o = UP, recipe: Recipe = 'spaghetti'): [At, At] {
  const place = KITCHEN_LAYOUT[o.orientation];
  if (onto === 'serve') return [place.dishes[recipe].serve, SERVE_SIZES[recipe]];
  if (onto === 'dish') return [place.dishes[recipe].dish, DISH_SIZES[recipe]];
  if (onto === 'board') return [place.board, place.boardSize];
  if (onto === 'sink') return [sinkAt(recipe, o.orientation), KITCHEN_SIZES.sink];
  if (onto === 'bun' || onto === 'cooker') return [place[onto], KITCHEN_SIZES[onto]];
  return [place.items[onto], KITCHEN_SIZES[onto]];
}
export const target = (onto: Target, o = UP, recipe: Recipe = 'spaghetti'): At => {
  const [[x, y], [w, h]] = targetBox(onto, o, recipe);
  return [x + w / 2, y + h / 2];
};

export const down = (play: CookPlay, at: At, t: number, o = UP): CookPlay => {
  const next = kitchenTap(play, o, at[0], at[1], t);
  if (next === 'cancel') throw new Error('that was the Back button');
  return next;
};
export const move = (play: CookPlay, at: At, t: number, o = UP) =>
  kitchenHold(play, o, { kind: 'move', x: at[0], y: at[1] }, t);
export const up = (play: CookPlay, at: At, t: number, o = UP) =>
  kitchenHold(play, o, { kind: 'up', x: at[0], y: at[1] }, t);
export const tap = (play: CookPlay, at: At, t: number, o = UP) => up(down(play, at, t, o), at, t, o);
export const drag = (play: CookPlay, from: At, to: At, t: number, o = UP) =>
  up(move(down(play, from, t, o), to, t, o), to, t, o);
export function rub(play: CookPlay, from: At, strokes: number, t: number, o = UP): CookPlay {
  let p = down(play, from, t, o);
  let at = from;
  for (let i = 0; i < strokes; i++) {
    at = [from[0] + (i % 2 === 0 ? 12 : 0), from[1]];
    p = move(p, at, t, o);
  }
  return up(p, at, t, o);
}

/** Takes the parmesan to the grater, rubs it up and down there, and lets it go. */
export function grate(play: CookPlay, strokes: number, t: number, o = UP): CookPlay {
  const [x, y] = KITCHEN_LAYOUT[o.orientation].overPlate;
  const [w, h] = KITCHEN_SIZES.grater;
  const on = (up: number): At => [x + w / 2, y + h / 2 - up];
  let p = move(down(play, middle('parmesan', o), t, o), on(0), t, o);
  for (let i = 0; i < strokes; i++) p = move(p, on(i % 2 === 0 ? 12 : 0), t, o);
  return p.hold ? up(p, on(strokes % 2 === 0 ? 0 : 12), t, o) : p;
}

/** Draws a line of the sauce that waits across the bottom bun or the lettuce, `far` px long, and lets it go. */
export function squeeze(play: CookPlay, far: number, t: number, o = UP): CookPlay {
  const place = KITCHEN_LAYOUT[o.orientation];
  const [on, [x, y]] =
    cookView(play, t).step === 1 ? (['bun', place.bun] as const) : (['lettuce', place.dishes.burger.dish] as const);
  const { middle: mid, radii } = SAUCE.ovals[on];
  const along = (dx: number): At => [x + mid[0] - radii[0] + 5 + dx, y + mid[1]];
  let p = move(down(play, waiting(play, t, o), t, o), along(0), t, o);
  for (let dx = 2; dx <= far; dx += 2) p = move(p, along(dx), t, o);
  return up(p, along(far), t, o);
}

/** Takes the wok, tosses `times` times, 600 ms apart from `t` on, and lets it go if it still can. */
export function shake(play: CookPlay, times: number, t: number, o = UP): CookPlay {
  const [x, y] = waiting(play, t, o);
  let p = down(play, [x, y], t, o);
  for (let i = 0; i < times; i++) {
    const at = t + 600 * i;
    p = move(move(p, [x, y], at + 1, o), [x, y - 12], at + 50, o);
  }
  return p.hold ? up(p, [x, y - 12], t + 600 * times, o) : p;
}

/** The first moment from `t` on when something waits for the player. */
export function ready(play: CookPlay, t: number): number {
  for (let at = t; at < t + 20_000; at += 50) if (cookView(play, at).waits) return at;
  throw new Error('nothing waits');
}
/** The gesture that what blinks asks for. */
export function gesture(play: CookPlay, t: number, o = UP): CookPlay {
  const { waits, step, task, phase } = cookView(play, t);
  if (waits === null) throw new Error('nothing waits');
  const place = KITCHEN_LAYOUT[o.orientation].dishes[play.recipe];
  if (waits === 'eat') return tap(play, [place.eatAlone[0] + 5, place.eatAlone[1] + 5], t, o);
  if (waits === 'pet') {
    const [x, y] = petEatsAt(settle(play, t), o.orientation);
    return tap(play, [x, y - 15], t, o);
  }
  const now =
    phase === 'plate' ? tasksOf(play.recipe, (step + 1) as CookedStep)[0]! : tasksOf(play.recipe, step)[task]!;
  if (waits === 'mustard' || waits === 'ketchup') return squeeze(play, 20, t, o);
  if (now.kind === 'toss') return shake(play, now.times, t, o);
  if (now.kind === 'drag') return drag(play, waiting(play, t, o), target(now.onto, o, play.recipe), t, o);
  if (waits === 'parmesan') return grate(play, now.kind === 'rub' ? now.strokes : 0, t, o);
  if (now.kind === 'rub') return rub(play, waiting(play, t, o), now.strokes, t, o);
  return tap(play, waiting(play, t, o), t, o);
}
/** Plays on until `stop`, and how many gestures it took. */
export function cookUntil(play: CookPlay, stop: (p: CookPlay, t: number) => boolean, o = UP) {
  let p = play;
  let t = 0;
  let gestures = 0;
  for (; gestures < 40; gestures++) {
    t = ready(p, t);
    if (stop(p, t)) return { p, t, gestures };
    p = gesture(p, t, o);
  }
  throw new Error('never got there');
}
/** The spoon waits: in the pot at step 1, in the pan at step 2. */
export const atSpoon = (step: CookedStep) => (p: CookPlay, t: number) => {
  const v = cookView(p, t);
  return v.waits === 'spoon' && v.step === step;
};
export const atPlate = (step: CookedStep) => (p: CookPlay, t: number) => {
  const v = cookView(p, t);
  return v.phase === 'plate' && v.step === step;
};
