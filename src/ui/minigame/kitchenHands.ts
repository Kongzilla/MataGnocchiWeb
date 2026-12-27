import type { Point } from '../../render/sprite';
import { DISH_SIZES, KITCHEN_LAYOUT, KITCHEN_SIZES, RECIPE, TOOL_REACH } from '../constants';
import { act, cookView, isDone, settle, stroke, taskNow } from './cooking';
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
export function leafAt(orientation: StageLayout['orientation'], leaf: number): Point {
  const [x, y] = KITCHEN_LAYOUT[orientation].items.basil;
  const [dx, dy] = KITCHEN_LAYOUT[orientation].leaves[leaf]!;
  return [x + dx, y + dy];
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
  const { eat, eatAlone, petEats } = place.dishes[play.recipe];
  if (phase === 'plate' && waits !== null) {
    if (within(x, y, touchBox(box(canGoOn ? eat : eatAlone, KITCHEN_SIZES.eat), layout))) return 'eat';
    if (waits === 'eat') return null;
  }
  if (waits === 'pet') {
    const [w, h] = KITCHEN_SIZES.petEating;
    const [petX, petY] = petEats;
    return within(x, y, touchBox([petX - w / 2, petY + 4 - h, w, h], layout)) ? 'pet' : null;
  }
  if (waits === null || waits === 'eat') return null;
  const task = taskNow(settle(play, realNow));
  const at = (task?.kind === 'tap' || task?.kind === 'drag') && task.from ? place[task.from] : place.items[waits];
  return within(x, y, touchBox(box(at, KITCHEN_SIZES[waits]), layout)) ? waits : null;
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
  const { items } = KITCHEN_LAYOUT[orientation];
  if (hit === 'eat' || hit === 'pet' || (!rubs && task?.kind !== 'drag')) {
    return act(play, hit, realNow);
  }

  // A leaf comes under the finger, wherever it picks the plant.
  const [leafWidth, leafHeight] = KITCHEN_SIZES.leaf;
  const leaf: Point = [Math.round(x - leafWidth / 2), Math.round(y - leafHeight / 2)];
  const home = hit === 'basil' ? leaf : items[hit];
  const hold: Hold = { item: hit, orientation, home, start: [x, y], at: [x, y] };
  return { ...p, hold, rub: rubs ? { from: [x, y], dir: null, strokes: 0 } : null, slide: null, onBack: false };
}

/** The leaves of basil still to pick. */
export function leavesLeft(p: CookPlay): number {
  if (p.recipe !== 'spaghetti' || p.step !== 3 || isDone(p, 'basil')) return 0;
  return RECIPE.leaves - (isDone(p, 'parmesan') ? p.count : 0);
}

/** Where a drag onto this ends. */
function targetBox({ recipe }: CookPlay, onto: Target, orientation: StageLayout['orientation']): Box {
  const place = KITCHEN_LAYOUT[orientation];
  if (onto === 'serve' || onto === 'dish') return box(place.dishes[recipe][onto], DISH_SIZES[recipe]);
  return box(place.items[onto], KITCHEN_SIZES[onto]);
}

/** What is in the hand, now: under the finger, but the spoon stays in the pan. */
export function inHandAt(hold: Hold): Point {
  if (hold.item !== 'spoon') return heldAt(hold);
  const [x, y] = hold.home;
  const reach = (by: number, most: number) => Math.max(-most, Math.min(most, by));
  return [x + reach(hold.at[0] - hold.start[0], TOOL_REACH[0]), y + reach(hold.at[1] - hold.start[1], TOOL_REACH[1])];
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
  if (hold.orientation !== layout.orientation) return { ...play, hold: null, rub: null, slide: null, lastRubKey: null };
  const item = hold.item as KitchenItem;

  if (e.kind === 'cancel') return letGo(play, hold, realNow);
  const moved: Hold = { ...hold, at: [e.x, e.y] };
  if (!rub) {
    if (e.kind === 'move') return { ...play, hold: moved };
    const task = taskNow(settle(play, realNow));
    const onto = task?.kind === 'drag' ? task.onto : null;
    const size = item === 'basil' ? KITCHEN_SIZES.leaf : KITCHEN_SIZES[item];
    if (!onto || !droppedOn(moved, size, targetBox(play, onto, layout.orientation))) return letGo(play, moved, realNow);
    const dropped = act(play, item, realNow);
    if (dropped === play) return letGo(play, moved, realNow);
    // These two stay over the pan or the plate: they glide to its middle.
    const stays = item === 'can' || item === 'grater';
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
  return { ...play, hold: null, rub: null, slide, lastRubKey: null };
}
