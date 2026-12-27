import type { CookedStep, PlateOffer } from '../../src/sim';
import { DISH_SIZES, KITCHEN_LAYOUT, KITCHEN_SIZES } from '../../src/ui/constants';
import { cookView, settle, startCooking, taskNow, tasksOf } from '../../src/ui/minigame/cooking';
import type { CookPlay } from '../../src/ui/minigame/cooking';
import { kitchenHold, kitchenTap } from '../../src/ui/minigame/kitchenHands';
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

export type At = readonly [number, number];
export const middle = (item: KitchenItem, o = UP): At => {
  const [x, y] = KITCHEN_LAYOUT[o.orientation].items[item];
  const [w, h] = KITCHEN_SIZES[item];
  return [x + Math.floor(w / 2), y + Math.floor(h / 2)];
};
/** The middle of what waits: the can stands over the pan once it has been put there. */
export const waiting = (play: CookPlay, t: number, o = UP): At => {
  const { waits } = cookView(play, t);
  if (waits === null || waits === 'pet' || waits === 'eat') throw new Error(`no item waits, but ${waits}`);
  const task = taskNow(settle(play, t));
  if (task?.kind !== 'tap' || !task.from) return middle(waits, o);
  const [x, y] = KITCHEN_LAYOUT[o.orientation][task.from];
  return [x + KITCHEN_SIZES[waits][0] / 2, y + KITCHEN_SIZES[waits][1] / 2];
};
export const target = (onto: Target, o = UP): At => {
  const place = KITCHEN_LAYOUT[o.orientation];
  const [[x, y], [w, h]] =
    onto === 'serve'
      ? [place.dishes.spaghetti.serve, DISH_SIZES.spaghetti]
      : onto === 'dish'
        ? [place.dishes.spaghetti.dish, DISH_SIZES.spaghetti]
        : [place.items[onto], KITCHEN_SIZES[onto]];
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
  if (waits === 'pet') return tap(play, [place.petEats[0], place.petEats[1] - 15], t, o);
  const now =
    phase === 'plate' ? tasksOf(play.recipe, (step + 1) as CookedStep)[0]! : tasksOf(play.recipe, step)[task]!;
  if (now.kind === 'drag') {
    return drag(play, middle(waits, o), target(now.onto, o), t, o);
  }
  if (waits === 'parmesan') return grate(play, now.kind === 'rub' ? now.strokes : 0, t, o);
  if (now.kind === 'rub') return rub(play, middle(waits, o), now.strokes, t, o);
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
export const atPlate = (step: CookedStep) => (p: CookPlay, t: number) => {
  const v = cookView(p, t);
  return v.phase === 'plate' && v.step === step;
};
