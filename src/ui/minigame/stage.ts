import { STAGE_SIZE } from '../constants';
import type { Orientation } from '../constants';

// The minigame stage (milestone 11, decision 1a): a fixed pixel stage, upright (120×208) or sideways
// (208×120), drawn at the largest whole number of display pixels per stage pixel that fits the page.

export type { Orientation } from '../constants';

export interface StageLayout {
  orientation: Orientation;
  /** In stage pixels. */
  width: number;
  height: number;
  /** Css px per stage pixel. */
  scale: number;
}

/** A length on each side of a box. */
export interface Sides {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** The stage in the page: the room goes on around it, to the edges of the window. */
export interface StagePlace {
  layout: StageLayout;
  /** The stage's top left corner in the page, in css px. */
  x: number;
  y: number;
  /** The room drawn around the stage, in stage pixels: enough to reach every edge. */
  around: Sides;
}

export const NOTHING_AROUND: Sides = { left: 0, top: 0, right: 0, bottom: 0 };

const EPSILON = 1e-9;

/** The stage for a window of `width`×`height` css px (safe areas already taken off) and its pixel ratio. */
export function stageLayout(width: number, height: number, dpr: number): StageLayout {
  const orientation: Orientation = width > height ? 'sideways' : 'upright';
  const [w, h] = STAGE_SIZE[orientation];
  const fits = Math.min(width / w, height / h);
  const devicePixels = Math.max(1, Math.floor(fits * dpr + EPSILON));
  return { orientation, width: w, height: h, scale: devicePixels / dpr };
}

/**
 * The stage in the middle of a page of `width`×`height` css px, out of its `safe` areas (notch, home bar), on
 * whole display pixels. What surrounds it covers the safe areas too.
 */
export function placeStage(width: number, height: number, safe: Sides, dpr: number): StagePlace {
  const freeWidth = width - safe.left - safe.right;
  const freeHeight = height - safe.top - safe.bottom;
  const layout = stageLayout(freeWidth, freeHeight, dpr);
  const { scale } = layout;
  const w = layout.width * scale;
  const h = layout.height * scale;
  const snap = (at: number) => Math.round(at * dpr) / dpr;
  const x = snap(safe.left + (freeWidth - w) / 2);
  const y = snap(safe.top + (freeHeight - h) / 2);
  const cover = (gap: number) => Math.max(0, Math.ceil(gap / scale - EPSILON));
  return {
    layout,
    x,
    y,
    around: { left: cover(x), top: cover(y), right: cover(width - x - w), bottom: cover(height - y - h) },
  };
}

/** A point in css px from the stage box's top left → stage pixels, negative or past the stage's size outside it. */
export function stagePixel(layout: StageLayout, cssX: number, cssY: number): [number, number] {
  return [Math.floor(cssX / layout.scale), Math.floor(cssY / layout.scale)];
}

/** The same, or null outside the stage. */
export function toStage(layout: StageLayout, cssX: number, cssY: number): [number, number] | null {
  const [x, y] = stagePixel(layout, cssX, cssY);
  return x < 0 || y < 0 || x >= layout.width || y >= layout.height ? null : [x, y];
}
