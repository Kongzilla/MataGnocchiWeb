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

const EPSILON = 1e-9;

/** The stage for a window of `width`×`height` css px (safe areas already taken off) and its pixel ratio. */
export function stageLayout(width: number, height: number, dpr: number): StageLayout {
  const orientation: Orientation = width > height ? 'sideways' : 'upright';
  const [w, h] = STAGE_SIZE[orientation];
  const fits = Math.min(width / w, height / h);
  const devicePixels = Math.max(1, Math.floor(fits * dpr + EPSILON));
  return { orientation, width: w, height: h, scale: devicePixels / dpr };
}

/** A point in css px from the stage box's top left → stage pixels, or null outside it. */
export function toStage(layout: StageLayout, cssX: number, cssY: number): [number, number] | null {
  const x = Math.floor(cssX / layout.scale);
  const y = Math.floor(cssY / layout.scale);
  if (cssX < 0 || cssY < 0 || x >= layout.width || y >= layout.height) return null;
  return [x, y];
}
