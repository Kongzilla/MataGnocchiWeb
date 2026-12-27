import type { Point } from '../../render/sprite';
import { DRAG, RUB } from '../constants';
import type { Orientation } from '../constants';
import type { StageLayout } from './stage';

// Dragging an item and rubbing on the minigame stage (milestone 12), whatever the game. In stage pixels.

export type Box = readonly [x: number, y: number, width: number, height: number];

/** An item under the player's finger. */
export interface Hold {
  item: string;
  /** The stage's shape when it was taken: its places are no longer the same after a turn. */
  orientation: Orientation;
  /** The item's top left where it lies when nobody holds it. */
  home: Point;
  /** Where the finger took it, and where it is now. */
  start: Point;
  at: Point;
}

/** An item let go beside its target, on its way back home. */
export interface SlideBack {
  item: string;
  from: Point;
  startedAt: number;
}

/** A finger rubbing. A stroke is a move of `RUB.strokePx` one way: turning back makes the next one. */
export interface Rub {
  /** The furthest point of the stroke. */
  from: Point;
  /** The way of the stroke, one pixel long; null before the first. */
  dir: Point | null;
  strokes: number;
}

/** The top left of the item now. */
export function heldAt({ home, start, at }: Hold): Point {
  return [home[0] + at[0] - start[0], home[1] + at[1] - start[1]];
}

/** The top left of an item sliding back, on whole pixels; null once it is home. */
export function slideAt({ from, startedAt }: SlideBack, home: Point, realNow: number): Point | null {
  const left = 1 - (realNow - startedAt) / DRAG.slideBackMs;
  if (left <= 0) return null;
  // Fast first, slower at the end.
  const along = (a: number, b: number) => Math.round(b + (a - b) * left * left);
  return [along(from[0], home[0]), along(from[1], home[1])];
}

const inside = ([px, py]: Point, [x, y, width, height]: Box): boolean =>
  px >= x && py >= y && px < x + width && py < y + height;

/**
 * Let go here, the item (`size`) falls on the target: its centre or the finger is on it, or just beside. Never where it
 * was pressed: some items wait close to their target, and a tap isn't a drag.
 */
export function droppedOn(hold: Hold, size: Point, target: Box): boolean {
  const [x, y, width, height] = target;
  const margin = DRAG.dropMargin;
  const near: Box = [x - margin, y - margin, width + 2 * margin, height + 2 * margin];
  const [left, top] = heldAt(hold);
  if (Math.hypot(hold.at[0] - hold.start[0], hold.at[1] - hold.start[1]) < DRAG.leastPx) return false;
  return inside(hold.at, near) || inside([left + size[0] / 2, top + size[1] / 2], near);
}

/** Where a finger can press for this box: around the same centre, big enough on a small screen. */
export function touchBox([x, y, width, height]: Box, { scale }: StageLayout): Box {
  const atLeast = DRAG.touchCss / scale;
  const beside = (length: number) => Math.max(0, Math.ceil((atLeast - length) / 2));
  const [dx, dy] = [beside(width), beside(height)];
  return [x - dx, y - dy, width + 2 * dx, height + 2 * dy];
}

/** The rub once the finger is at `p`. The same one when nothing changes. */
export function rubTo(rub: Rub, p: Point): Rub {
  const { from, dir, strokes } = rub;
  const [dx, dy] = [p[0] - from[0], p[1] - from[1]];
  if (dir && dx * dir[0] + dy * dir[1] > 0) return { ...rub, from: p };
  const length = Math.hypot(dx, dy);
  if (length < RUB.strokePx) return rub;
  return { from: p, dir: [dx / length, dy / length], strokes: strokes + 1 };
}
