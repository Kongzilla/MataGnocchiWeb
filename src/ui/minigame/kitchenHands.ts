import type { Point } from '../../render/sprite';
import type { Recipe } from '../../sim';
import {
  DISH_SIZES,
  KITCHEN_LAYOUT,
  KITCHEN_SIZES,
  KNIFE,
  POT_REACH,
  RECIPE,
  ROLL,
  SERVE_SIZES,
  STAGE_SIZE,
  TOOL_REACH,
  TOSS,
} from '../constants';
import type { Orientation } from '../constants';
import {
  act,
  cookView,
  drawSauce,
  endTossing,
  isDone,
  isLine,
  sauceNow,
  settle,
  stroke,
  taskNow,
  tasksOf,
  toss,
  tossOf,
} from './cooking';
import type { CookPlay } from './cooking';
import type { HoldEvent } from './game';
import { droppedOn, heldAt, rubTo, touchBox } from './gestures';
import type { Box, Hold } from './gestures';
import type { KitchenItem, Target } from './recipes';
import type { StageLayout } from './stage';
import { hitsBack, inBox } from './stageScene';

// The player's hands in the kitchen (milestone 12): what the pointer hits, holds, drops and rubs.

const box = ([x, y]: Point, [width, height]: Point): Box => [x, y, width, height];
const within = (x: number, y: number, [left, top, width, height]: Box) => inBox(x, y, [left, top], width, height);

/** Where each leaf to pick is on the plant: the last one goes first, so what is left stays put. */
export function leafAt(orientation: Orientation, leaf: number): Point {
  const [x, y] = KITCHEN_LAYOUT[orientation].items.basil;
  const [dx, dy] = KITCHEN_LAYOUT[orientation].leaves[leaf]!;
  return [x + dx, y + dy];
}

/** Where an item is now, when nobody holds it: at home, put somewhere by its task, or rolling. */
export function itemAt(play: CookPlay, item: KitchenItem, orientation: Orientation, realNow: number): Point {
  const place = KITCHEN_LAYOUT[orientation];
  const p = settle(play, realNow);
  const task = taskNow(p);
  const from = task && task.kind !== 'wait' && task.kind !== 'toss' && task.item === item ? task.from : undefined;
  if (!from) return place.items[item];
  if (from !== 'rolling') return place[from];
  const far = Math.max(0, Math.min(1, (realNow - p.since) / ROLL.ms));
  const along = (i: 0 | 1) => Math.round(place.onBoard[i] + (place.rolling[i] - place.onBoard[i]) * far);
  return [along(0), along(1)];
}

/** The pet's origin while it takes its bite, behind the dish of this step. */
export function petEatsAt({ recipe, step }: CookPlay, orientation: Orientation): Point {
  const { petEats, petLower } = KITCHEN_LAYOUT[orientation].dishes[recipe];
  return [petEats[0], petEats[1] + (petLower?.[step - 1] ?? 0)];
}

/** How far the tomato has turned at this moment, as one of its pictures. */
export function rollFrame(p: CookPlay, orientation: Orientation, realNow: number): number {
  const far = Math.max(0, Math.min(1, (realNow - p.since) / ROLL.ms));
  return Math.floor(far * ROLL.turns[orientation] * ROLL.frames) % ROLL.frames;
}

/** What the thin tools stir in: a press anywhere on it takes them too. */
function stirredIn(play: CookPlay, item: KitchenItem, realNow: number): 'pot' | 'pan' | 'wok' | null {
  if (item === 'spatula') return 'wok';
  if (item !== 'spoon') return null;
  const task = taskNow(settle(play, realNow));
  return task?.kind === 'rub' && task.from === 'inPot' ? 'pot' : 'pan';
}

/** Where the sink stands: beside the rice cooker, or beside the bigger stove. */
export const sinkAt = (recipe: Recipe, orientation: Orientation): Point =>
  KITCHEN_LAYOUT[orientation][recipe === 'spaghetti' ? 'sinkByHob' : 'sink'];

/** Where a press takes an item. */
function pressBox(play: CookPlay, item: KitchenItem, orientation: Orientation, realNow: number): Box {
  const at = itemAt(play, item, orientation, realNow);
  const under = stirredIn(play, item, realNow);
  if (!under) return box(at, KITCHEN_SIZES[item]);
  const [left, top] = KITCHEN_LAYOUT[orientation].items[under];
  const [width, height] = KITCHEN_SIZES[under];
  const from = Math.min(top, at[1]);
  return [left, from, width, top + height - from];
}

/** What a press at stage pixel (x, y) hits: the Back button, something that can be used now, or nothing. */
export function kitchenHit(
  play: CookPlay,
  layout: StageLayout,
  x: number,
  y: number,
  realNow: number,
): KitchenItem | 'pet' | 'eat' | 'back' | null {
  if (hitsBack(layout, x, y)) return 'back';
  const { waits, phase, canGoOn } = cookView(play, realNow);
  const place = KITCHEN_LAYOUT[layout.orientation];
  const { eat, eatAlone } = place.dishes[play.recipe];
  if (phase === 'plate' && waits !== null) {
    if (within(x, y, touchBox(box(canGoOn ? eat : eatAlone, KITCHEN_SIZES.eat), layout))) return 'eat';
    if (waits === 'eat') return null;
  }
  if (waits === 'pet') {
    const [w, h] = KITCHEN_SIZES.petEating;
    const [petX, petY] = petEatsAt(settle(play, realNow), layout.orientation);
    return within(x, y, touchBox([petX - w / 2, petY + 4 - h, w, h], layout)) ? 'pet' : null;
  }
  if (waits === null || waits === 'eat') return null;
  return within(x, y, touchBox(pressBox(play, waits, layout.orientation, realNow), layout)) ? waits : null;
}

/** A press: it plays what is tapped, and takes what is dragged or rubbed. */
export function kitchenTap(
  play: CookPlay,
  layout: StageLayout,
  x: number,
  y: number,
  realNow: number,
): CookPlay | 'cancel' {
  const hit = kitchenHit(play, layout, x, y, realNow);
  if (hit === null) return play;
  if (hit === 'back') return 'cancel';
  const p = settle(play, realNow);
  const task = taskNow(p);
  const rubs = task?.kind === 'rub' && task.item === hit;
  const { orientation } = layout;
  if (hit === 'eat' || hit === 'pet' || (!rubs && task?.kind !== 'drag' && task?.kind !== 'toss')) {
    return act(play, hit, realNow);
  }

  // A leaf comes under the finger, wherever it picks the plant; so does the tip of a sauce, turned over.
  const [leafWidth, leafHeight] = KITCHEN_SIZES.leaf;
  const [bottleWidth, bottleHeight] = KITCHEN_SIZES[hit];
  const home: Point =
    hit === 'basil'
      ? [Math.round(x - leafWidth / 2), Math.round(y - leafHeight / 2)]
      : sauceNow(p)
        ? [Math.round(x - bottleWidth / 2), Math.round(y - bottleHeight)]
        : itemAt(p, hit, orientation, realNow);
  const hold: Hold = { item: hit, orientation, home, start: [x, y], at: [x, y] };
  return {
    ...p,
    hold,
    rub: rubs ? { from: [x, y], dir: null, strokes: 0 } : null,
    slide: null,
    lift: hit === 'wok' ? { y, at: realNow, fresh: true } : null,
    onBack: false,
  };
}

/** The leaves of basil still to pick. */
export function leavesLeft(p: CookPlay): number {
  if (p.recipe !== 'spaghetti' || p.step !== 3 || isDone(p, 'basil')) return 0;
  return RECIPE.leaves - (isDone(p, 'parmesan') ? p.count : 0);
}

/** Where a drag onto this ends. */
function targetBox({ recipe }: CookPlay, onto: Target, orientation: Orientation): Box {
  const place = KITCHEN_LAYOUT[orientation];
  switch (onto) {
    case 'serve':
      return box(place.dishes[recipe].serve, SERVE_SIZES[recipe]);
    case 'dish':
      return box(place.dishes[recipe].dish, DISH_SIZES[recipe]);
    case 'board':
      return box(place.board, place.boardSize);
    case 'sink':
      return box(sinkAt(recipe, orientation), KITCHEN_SIZES.sink);
    case 'bun':
    case 'cooker':
      return box(place[onto], KITCHEN_SIZES[onto]);
    default:
      return box(place.items[onto], KITCHEN_SIZES[onto]);
  }
}

/** What is in the hand, now: under the finger, but the spoon, the spatula and the rice being washed stay in their pot. */
export function inHandAt(hold: Hold): Point {
  if (hold.item !== 'spoon' && hold.item !== 'spatula' && hold.item !== 'grains') return heldAt(hold);
  const inPot = hold.item === 'spoon' && hold.home[1] === KITCHEN_LAYOUT[hold.orientation].inPot[1];
  const most = hold.item === 'grains' || inPot ? POT_REACH : TOOL_REACH;
  const [x, y] = hold.home;
  const reach = (by: number, far: number) => Math.max(-far, Math.min(far, by));
  return [x + reach(hold.at[0] - hold.start[0], most[0]), y + reach(hold.at[1] - hold.start[1], most[1])];
}

/** The parmesan in the hand touches the grater. */
function onGrater(hold: Hold): boolean {
  const [x, y] = heldAt(hold);
  const [width, height] = KITCHEN_SIZES.parmesan;
  const [left, top] = KITCHEN_LAYOUT[hold.orientation].overPlate;
  const [graterWidth, graterHeight] = KITCHEN_SIZES.grater;
  return x < left + graterWidth && x + width > left && y < top + graterHeight && y + height > top;
}

/** The pointer that pressed an item moves, or is let go. */
export function kitchenHold(play: CookPlay, layout: StageLayout, e: HoldEvent, realNow: number): CookPlay {
  const { hold, rub } = play;
  if (!hold) return play;
  // The phone turned: every place has moved. The item is back home at once.
  if (hold.orientation !== layout.orientation)
    return { ...play, hold: null, rub: null, slide: null, lift: null, lastRubKey: null };
  const item = hold.item as KitchenItem;

  if (e.kind === 'cancel') return letGo(play, hold, realNow);
  const moved: Hold = { ...hold, at: [e.x, e.y] };
  const line = sauceNow(play);
  if (line) {
    const place = KITCHEN_LAYOUT[layout.orientation];
    const [left, top] = line === 'bun' ? place.bun : place.dishes[play.recipe].dish;
    const sauce = drawSauce(line, play.sauces[line], [e.x - left, e.y - top]);
    const drawn = { ...play, hold: moved, sauces: { ...play.sauces, [line]: sauce } };
    if (e.kind === 'move') return drawn;
    return isLine(sauce) ? act(drawn, item, realNow) : letGo(drawn, moved, realNow);
  }
  if (!rub) {
    if (e.kind === 'move') {
      const held = { ...play, hold: moved };
      if (!play.lift) return held;
      const { lift, tossed } = tossOf(play.lift, e.y, realNow);
      return tossed ? toss({ ...held, lift }, realNow) : { ...held, lift };
    }
    const task = taskNow(settle(play, realNow));
    const onto = task?.kind === 'drag' ? task.onto : null;
    const size = item === 'basil' ? KITCHEN_SIZES.leaf : KITCHEN_SIZES[item];
    if (!onto || !droppedOn(moved, size, targetBox(play, onto, layout.orientation))) return letGo(play, moved, realNow);
    const dropped = act(play, item, realNow);
    if (dropped === play) return letGo(play, moved, realNow);
    // These stay where they are put, over the pan or the plate, or on the board: they glide to its middle.
    const stays = item === 'can' || item === 'grater' || item === 'tomato' || item === 'lettuce';
    return stays ? { ...dropped, slide: { item, from: heldAt(moved), startedAt: realNow } } : dropped;
  }

  // Away from the grater, the parmesan only moves: its next stroke starts where it touches.
  const rubbed = item === 'parmesan' && !onGrater(moved) ? { ...rub, from: moved.at, dir: null } : rubTo(rub, moved.at);
  let next: CookPlay = { ...play, hold: moved, rub: rubbed };
  if (rubbed.strokes > rub.strokes) next = stroke(next, item, realNow);
  // The last stroke puts the tool down.
  if (!next.hold) return next;
  return e.kind === 'up' ? letGo(next, moved, realNow) : next;
}

/** What was in the hand slides back to its place. */
function letGo(play: CookPlay, hold: Hold, realNow: number): CookPlay {
  const slide = { item: hold.item, from: inHandAt(hold), startedAt: realNow };
  const home = { ...play, hold: null, rub: null, slide, lift: null, lastRubKey: null };
  if (hold.item !== 'wok') return home;
  // The food flies as the wok goes back. When tossing is what is asked for, only if it was lifted and hasn't tossed yet:
  // a slow hand gets there too. After enough tosses, letting it go is what ends them.
  const asked = taskNow(settle(play, realNow))?.kind === 'toss';
  const lifted = play.lift?.fresh === true && hold.start[1] - hold.at[1] >= TOSS.upPx;
  const back = !asked || lifted ? toss(home, realNow) : home;
  return asked ? endTossing(settle(back, realNow), realNow) : back;
}

/** The board something is still to be chopped on in this step, or null. */
function choppingBoard(p: CookPlay, orientation: Orientation): Box | null {
  const chop = p.phase === 'cook' ? tasksOf(p.recipe, p.step).find((t) => t.id === 'chop') : undefined;
  if (chop?.kind !== 'tap' || isDone(p, 'chop')) return null;
  const place = KITCHEN_LAYOUT[orientation];
  return chop.from ? box(place.board, place.boardSize) : box(place.items[chop.item], KITCHEN_SIZES[chop.item]);
}

/** Where the knife is while it follows the pointer: its blade under it, whole on the stage. */
export function knifeAt(p: CookPlay, orientation: Orientation): Point | null {
  const { at, orientation: turned } = p.knife;
  if (!at || turned !== orientation) return null;
  const [width, height] = KNIFE.size[p.recipe === 'friedRice' ? 'small' : orientation];
  const [stageWidth, stageHeight] = STAGE_SIZE[orientation];
  const keep = (v: number, least: number, most: number) => Math.round(Math.max(least, Math.min(most, v)));
  const { top } = KITCHEN_LAYOUT[orientation];
  return [
    keep(at[0] - width / 2, 0, stageWidth - width),
    keep(at[1] - height * KNIFE.along, top + 2, stageHeight - height),
  ];
}

/** The pointer is here, pressed or not, or has left the stage: the knife comes to it over the board, and goes home after. */
export function kitchenHover(play: CookPlay, layout: StageLayout, at: Point | null, realNow: number): CookPlay {
  const { orientation } = layout;
  const board = at && choppingBoard(settle(play, realNow), orientation);
  const margin = KNIFE.beside;
  if (at && board) {
    const [x, y, width, height] = board;
    if (within(at[0], at[1], [x - margin, y - margin, width + 2 * margin, height + 2 * margin])) {
      return { ...play, knife: { at, orientation, slide: null } };
    }
  }
  if (!play.knife.at) return play;
  const from = knifeAt(play, orientation);
  return {
    ...play,
    knife: { at: null, orientation, slide: from && { item: 'knife', from, startedAt: realNow } },
  };
}
