import { randomInt } from '../../sim';
import type { CookedStep, PlateOffer, Recipe, RngHolder } from '../../sim';
import type { Point } from '../../render/sprite';
import { COOK, SAUCE, STAGE_BLINK_MS, TOSS } from '../constants';
import type { Orientation } from '../constants';
import type { Hold, Rub, SlideBack } from './gestures';
import { backKey, isEnter } from './keyboard';
import type { KeyboardPlace } from './keyboard';
import { RECIPE_STEPS } from './recipes';
import type { CookWord, KitchenItem, Task } from './recipes';

// Cooking (spec 5.3, 9.8): where the player is in the recipe, what each gesture does, the
// two surprises, the plates. No failing: a gesture that isn't the one asked for gives the same play. Everything
// follows from the seed, the gestures and their times. What the pointer hits is in `kitchenHands.ts`.

/** The keyboard at a plate: `cursor` 1 is Eat, anything else the next item. */
export interface CookPlay extends KeyboardPlace {
  recipe: Recipe;
  /** It is the dish the pet craves. */
  craved: boolean;
  /** What each plate gives and costs: read once, at the start, since nothing else can change them meanwhile. */
  offers: readonly PlateOffer[];
  /** `own`: the recipe's own surprise comes. `bite`: the plate the pet takes a bite from. */
  surprises: { own: boolean; bite: CookedStep | null };
  /** `bite`: the pet is eating from the plate, just before the player's turn at it. */
  phase: 'cook' | 'bite' | 'plate';
  /** The step being cooked, or the one on the plate. */
  step: CookedStep;
  /** The task of this step, from 0. */
  task: number;
  /** Real ms the task (or the bite, or the plate) starts. Later than now while the last gesture's result shows. */
  since: number;
  /** The gestures or strokes already done in this task. */
  count: number;
  /** The item under the pointer, its strokes when it is a tool, and an item on its way back. */
  hold: Hold | null;
  rub: Rub | null;
  slide: SlideBack | null;
  lastRubKey: RubKey | null;
  /** The strokes of parmesan, for the look only. */
  flakes: number;
  /** The lines of sauce, from the corner of the bottom bun or of the finished dish: for the look only. */
  sauces: Readonly<Record<SauceLine, readonly Point[]>>;
  /** The knife that follows the pointer over the board, and its way back once the pointer has left: for the look only. */
  knife: Knife;
  /** Where the wok's last move up started, in the hand; and when it last tossed the rice: for the look only. */
  lift: Lift | null;
  tossedAt: number | null;
  /** The plate the player chose to eat: the game is over. */
  eaten: CookedStep | null;
}

/** The height the wok goes up from, in stage pixels, and when. `fresh`: it hasn't tossed the food since it was taken. */
export interface Lift {
  y: number;
  at: number;
  fresh: boolean;
}

/** The ketchup on the bottom bun, then the two lines on the lettuce. */
export type SauceLine = 'bun' | 'ketchup' | 'mustard';

export interface Knife {
  /** The pointer over the board, in stage pixels of this orientation; null when it is anywhere else. */
  at: Point | null;
  orientation: Orientation;
  slide: SlideBack | null;
}

type RubKey = 'ArrowLeft' | 'ArrowRight';

export interface CookView {
  phase: CookPlay['phase'];
  step: CookedStep;
  task: number;
  /** The name of the task the player is at; null at a plate and during a bite. */
  now: string | null;
  count: number;
  /** What blinks: the thing to press. */
  waits: KitchenItem | 'pet' | 'eat' | null;
  /** It blinks: lit on every other frame. */
  lit: boolean;
  word: CookWord | null;
  /** The item whose gesture has just been done, while its result shows. */
  result: KitchenItem | null;
  /** The recipe's own surprise waits for the player. */
  surprise: boolean;
  /** Something heats or cooks: the wait is normal. */
  clock: boolean;
  /** At a plate: what it gives and costs, and whether the next step can be cooked. */
  offer: PlateOffer | null;
  canGoOn: boolean;
  /** ms since the plate came, for the pet's reaction; null anywhere else. */
  plateMs: number | null;
  keyboard: 'item' | 'eat' | 'back';
}

export function startCooking(
  seed: number,
  realNow: number,
  offers: readonly PlateOffer[],
  recipe: Recipe,
  craved = false,
): CookPlay {
  // Always three draws, in this order, so that one surprise never changes the other.
  const h: RngHolder = { rng: seed >>> 0 };
  const own = randomInt(h, 0, 99) < COOK.surpriseChance;
  const bites = randomInt(h, 0, 99) < COOK.surpriseChance;
  const plate = randomInt(h, 1, 3) as CookedStep;
  return {
    recipe,
    craved,
    offers,
    surprises: { own, bite: bites ? plate : null },
    phase: 'cook',
    step: 1,
    task: 0,
    since: realNow,
    count: 0,
    hold: null,
    rub: null,
    slide: null,
    lastRubKey: null,
    flakes: 0,
    sauces: { bun: [], ketchup: [], mustard: [] },
    knife: { at: null, orientation: 'upright', slide: null },
    lift: null,
    tossedAt: null,
    eaten: null,
  };
}

export const tasksOf = (recipe: Recipe, step: CookedStep): readonly Task[] => RECIPE_STEPS[recipe][step - 1]!;

/** The task the player is at; at a plate, the first of the next step (null: there is nothing to go on with). */
export function taskNow(play: CookPlay): Task | null {
  if (play.phase === 'cook') return tasksOf(play.recipe, play.step)[play.task]!;
  return play.phase === 'plate' && canGoOn(play) ? tasksOf(play.recipe, (play.step + 1) as CookedStep)[0]! : null;
}

function canGoOn({ offers, step }: CookPlay): boolean {
  return offers.some((o) => o.step === step + 1 && o.affordable);
}

/** This task isn't played: a surprise that wasn't drawn. */
const isSkipped = (p: CookPlay, task: Task | undefined) => task?.surprise === true && !p.surprises.own;

/** This task of the step is over. Always, once the step is. */
export function isDone(p: CookPlay, id: string): boolean {
  const at = tasksOf(p.recipe, p.step).findIndex((task) => task.id === id);
  if (at < 0) throw new Error(`No task ${id} in step ${p.step}`);
  return p.phase !== 'cook' || p.task > at;
}

/** The task played before the one the player is at. */
function lastTask(p: CookPlay): Task | undefined {
  const tasks = tasksOf(p.recipe, p.step);
  let at = (p.phase === 'cook' ? p.task : tasks.length) - 1;
  while (isSkipped(p, tasks[at])) at--;
  return tasks[at];
}

/** The task is over at `since`: the next one, or the end of the step. */
function goOn(p: CookPlay, since: number): CookPlay {
  const tasks = tasksOf(p.recipe, p.step);
  let task = p.task + 1;
  while (isSkipped(p, tasks[task])) task++;
  if (task < tasks.length) return { ...p, task, count: 0, since };
  return { ...p, phase: p.surprises.bite === p.step ? 'bite' : 'plate', count: 0, since };
}

/** The play once every wait that has ended by `realNow` is over. The next task starts when the wait ended, not at this call. */
export function settle(play: CookPlay, realNow: number): CookPlay {
  let p = play;
  for (;;) {
    const task = p.phase === 'cook' ? taskNow(p) : null;
    if (task?.kind !== 'wait' || realNow < p.since + task.ms) return p;
    p = goOn(p, p.since + task.ms);
  }
}

/** What the player can play now, at a settled play. */
function waiting(p: CookPlay, realNow: number): CookView['waits'] {
  if (realNow < p.since || p.eaten !== null) return null;
  if (p.phase === 'bite') return 'pet';
  const task = taskNow(p);
  if (task === null) return 'eat';
  return task.kind === 'wait' ? null : task.item;
}

/**
 * There is enough parmesan, but it still falls while the player holds it (or rubs with the keyboard): only the look
 * changes. Once it is let go, the grater is put away.
 */
export function gratesFreely(p: CookPlay): boolean {
  const last = p.phase === 'cook' ? lastTask(p) : undefined;
  return (
    last?.kind === 'rub' &&
    last.item === 'parmesan' &&
    p.count === 0 &&
    (p.hold?.item === 'parmesan' || p.lastRubKey !== null)
  );
}

/** The last gesture's task, while its result shows. */
function resultTask(p: CookPlay, realNow: number): Exclude<Task, { kind: 'wait' }> | null {
  if (realNow >= p.since) return null;
  const last = p.phase === 'cook' && p.count > 0 ? taskNow(p) : lastTask(p);
  return last && last.kind !== 'wait' ? last : null;
}

/** What to show at `realNow`. */
export function cookView(play: CookPlay, realNow: number): CookView {
  const p = settle(play, realNow);
  const waits = waiting(p, realNow);
  const task = p.phase === 'cook' ? taskNow(p)! : null;
  const plate = p.phase === 'plate' && realNow >= p.since;
  const result = resultTask(p, realNow);
  const cooks = task?.kind === 'wait' && realNow >= p.since;
  let word: CookWord | null = null;
  if (waits === 'pet') word = 'catch';
  // Tossed enough: the word leaves the player to it, until the wok is let go.
  else if (waits && task && task.kind !== 'wait' && !(p.hold && isTossed(p))) word = task.word;
  return {
    phase: p.phase,
    step: p.step,
    task: p.task,
    now: task?.id ?? null,
    count: p.count,
    waits,
    lit: waits !== null && Math.floor((realNow - p.since) / STAGE_BLINK_MS) % 2 === 1,
    word,
    result: result?.item ?? null,
    surprise: waits !== null && task?.surprise === true,
    clock: cooks || result?.word === 'heat',
    offer: plate ? (p.offers.find((o) => o.step === p.step) ?? null) : null,
    canGoOn: plate && canGoOn(p),
    plateMs: plate ? realNow - p.since : null,
    keyboard: p.onBack ? 'back' : p.phase === 'plate' && (p.cursor === 1 || !canGoOn(p)) ? 'eat' : 'item',
  };
}

/** The next step starts: its first item is being used. The plate, its bar and Eat go away. */
function nextStep(p: CookPlay, realNow: number): CookPlay {
  const step = (p.step + 1) as CookedStep;
  return { ...p, phase: 'cook', step, task: 0, count: 0, since: realNow, cursor: undefined, lastRubKey: null };
}

/** One gesture (or stroke) of the task is done: the next one, the next task, or the end of the step. */
function done(p: CookPlay, realNow: number): CookPlay {
  const task = taskNow(p)!;
  if (task.kind === 'wait') return p;
  const count = p.count + 1;
  const rubs = task.kind === 'rub';
  if (rubs && count < task.strokes) return { ...p, count };
  const free = { ...p, hold: null, rub: null, slide: null, lastRubKey: null, onBack: false };
  if (!rubs && count < task.times) {
    const waitMs = task.kind === 'tap' ? (task.betweenMs ?? task.doneMs) : task.doneMs;
    return { ...free, count, since: realNow + waitMs };
  }
  const since = realNow + task.doneMs;
  // The parmesan stays in the hand: the grating goes on.
  return goOn(task.item === 'parmesan' ? { ...p, slide: null } : free, since);
}

/** The player did what `what` is for: a tap on it, or its drop on the target. The same play when it isn't its turn. */
export function act(play: CookPlay, what: KitchenItem | 'pet' | 'eat', realNow: number): CookPlay {
  const p = settle(play, realNow);
  const waits = waiting(p, realNow);
  if (what === 'eat') {
    const free = { ...p, hold: null, rub: null, slide: null };
    return p.phase === 'plate' && waits !== null ? { ...free, eaten: p.step } : play;
  }
  if (waits !== what) return play;
  if (what === 'pet') return { ...p, phase: 'plate', since: realNow, onBack: false };
  const q = p.phase === 'plate' ? nextStep(p, realNow) : p;
  const { kind } = taskNow(p)!;
  // A tool only takes strokes.
  if (kind === 'rub') return play;
  if (kind === 'toss') {
    if (isFlying(p, realNow)) return play;
    return isTossed(p) ? endTossing(p, realNow) : toss(p, realNow);
  }
  // The keyboard draws the line by itself.
  const line = sauceNow(q);
  const sauces = line && !isLine(q.sauces[line]) ? { ...q.sauces, [line]: ZIGZAGS[line] } : q.sauces;
  return done({ ...q, sauces }, realNow);
}

/** The line of sauce the player is at. */
export function sauceNow(p: CookPlay): SauceLine | null {
  const task = p.phase === 'cook' ? taskNow(p) : null;
  if (task?.kind !== 'drag') return null;
  if (task.item === 'mustard') return 'mustard';
  return task.item === 'ketchup' ? (task.onto === 'bun' ? 'bun' : 'ketchup') : null;
}

/** Enough sauce: more than a dab. */
export const isLine = (sauce: readonly Point[]): boolean => sauce.length >= SAUCE.enough;

/** Where each line can be drawn. */
const ovalOf = (which: SauceLine) => SAUCE.ovals[which === 'bun' ? 'bun' : 'lettuce'];

/** The line of sauce with this point: the same one off the bun or the lettuce, too close to its last point, or full. */
export function drawSauce(which: SauceLine, line: readonly Point[], at: Point): readonly Point[] {
  const { middle, radii } = ovalOf(which);
  const far = Math.hypot((at[0] - middle[0]) / radii[0], (at[1] - middle[1]) / radii[1]);
  const last = line.at(-1);
  const near = last !== undefined && Math.hypot(at[0] - last[0], at[1] - last[1]) < SAUCE.apartPx;
  return far > 1 || near || line.length >= SAUCE.points ? line : [...line, at];
}

/** The keyboard's line: up and down, from left to right. The mustard crosses the ketchup. */
function zigzag(which: SauceLine): readonly Point[] {
  const { middle, radii } = ovalOf(which);
  const first = which === 'mustard' ? 1 : -1;
  return Array.from({ length: 9 }, (_, i) => [
    Math.round(middle[0] + ((i - 4) * radii[0]) / 5),
    Math.round(middle[1] + (i % 2 === 0 ? first : -first) * radii[1] * 0.45),
  ]);
}
export const ZIGZAGS: Readonly<Record<SauceLine, readonly Point[]>> = {
  bun: zigzag('bun'),
  ketchup: zigzag('ketchup'),
  mustard: zigzag('mustard'),
};

/** The wok held at this height now: from where it goes up, and whether that tosses the food. */
export function tossOf(lift: Lift, y: number, realNow: number): { lift: Lift; tossed: boolean } {
  const tossed = realNow - lift.at <= TOSS.withinMs && lift.y - y >= TOSS.upPx;
  const goesOn = !tossed && y < lift.y && realNow - lift.at <= TOSS.withinMs;
  return { lift: goesOn ? lift : { y, at: realNow, fresh: lift.fresh && !tossed }, tossed };
}

const isFlying = (p: CookPlay, realNow: number) => p.tossedAt !== null && realNow < p.tossedAt + TOSS.ms;

/** The food flies, unless it already does. It counts when the recipe asks for it. */
export function toss(p: CookPlay, realNow: number): CookPlay {
  if (isFlying(p, realNow)) return p;
  const flies = { ...p, tossedAt: realNow };
  const task = p.phase === 'cook' ? taskNow(p) : null;
  if (task?.kind !== 'toss' || realNow < p.since) return flies;
  return { ...flies, count: Math.min(task.times, p.count + 1) };
}

/** The recipe asks for tosses, and has them all: the player can go on tossing, or let go. */
export function isTossed(p: CookPlay): boolean {
  const task = p.phase === 'cook' ? taskNow(p) : null;
  return task?.kind === 'toss' && p.count >= task.times;
}

/** The wok goes back on the stove: once it is tossed, that ends the task. */
export function endTossing(p: CookPlay, realNow: number): CookPlay {
  const task = taskNow(p);
  if (task?.kind !== 'toss' || !isTossed(p)) return p;
  return goOn({ ...p, hold: null, lift: null, onBack: false }, realNow + task.doneMs);
}

/** One stroke of a tool. The same play when it isn't its turn. */
export function stroke(play: CookPlay, tool: KitchenItem, realNow: number): CookPlay {
  const p = settle(play, realNow);
  const grated = (q: CookPlay): CookPlay =>
    tool === 'parmesan' ? { ...q, flakes: Math.min(COOK.flakesMax, q.flakes + 1) } : q;
  if (tool === 'parmesan' && gratesFreely(p)) return grated(p);
  if (waiting(p, realNow) !== tool || taskNow(p)?.kind !== 'rub') return play;
  return done(grated(p), realNow);
}

const RUB_KEYS: readonly string[] = ['ArrowLeft', 'ArrowRight'] satisfies RubKey[];
/** The keyboard on Eat. */
const ON_EAT = 1;

/**
 * A key: Enter or Space does what blinks (a tap or a drag); left and right in turn are the strokes of a tool; at a
 * plate they move between Eat, on the left, and the next item, and they toss the food in the wok, for as long as the
 * player likes: once it is tossed enough, Enter puts it back. Up and down are the
 * Back button's (`backKey`).
 */
export function cookKey(play: CookPlay, key: string, realNow: number): CookPlay | 'cancel' {
  const back = backKey(play, key, null);
  if (back !== null) return back;
  if (play.onBack) return play;
  const p = settle(play, realNow);
  const waits = waiting(p, realNow);
  if (isEnter(key)) {
    if (waits === null) return play;
    return act(play, p.phase === 'plate' && p.cursor === ON_EAT ? 'eat' : waits, realNow);
  }
  if (!RUB_KEYS.includes(key)) return play;
  if (p.phase === 'plate') {
    return waits === null || !canGoOn(p) ? play : { ...p, cursor: key === 'ArrowLeft' ? ON_EAT : 0 };
  }
  if (waits === 'wok') return isFlying(p, realNow) ? play : toss(p, realNow);
  const tool = gratesFreely(p) ? 'parmesan' : taskNow(p)?.kind === 'rub' ? waits : null;
  // The same arrow again, or held down: no stroke.
  if (tool === null || tool === 'pet' || tool === 'eat' || key === p.lastRubKey) return play;
  const next = stroke(p, tool, realNow);
  return next === p
    ? play
    : { ...next, lastRubKey: next.task === p.task || tool === 'parmesan' ? (key as RubKey) : null };
}

/** The plate's Hunger bar, in points: what the pet has, what this plate adds, and the star, where the last step ends. */
export function plateBar(
  hunger: number,
  max: number,
  offers: readonly PlateOffer[],
  step: CookedStep,
): { have: number; gain: number; max: number; star: number } {
  const gives = (n: number) => offers.find((o) => o.step === n)?.hunger ?? 0;
  const have = Math.min(hunger, max);
  return {
    have,
    gain: Math.min(max - have, gives(step)),
    max,
    // Never past the last point.
    star: Math.min(max - 0.5, hunger + gives(3)),
  };
}
