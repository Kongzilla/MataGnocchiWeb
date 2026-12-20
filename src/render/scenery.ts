import { FRAME_MS, SCREEN_WIDTH } from './constants';
import type { Sprite, SpriteLibrary } from './sprite';

// Scenery (spec 7.1): a background behind the pet and an optional foreground in front of it,
// for the walk (park), busking and the farewell (supermarket). Not a pet layer: never
// palette-swapped. Scrolling layers move in steps of one 500 ms frame, computed from elapsed
// time, so they land on the right place after any time jump.

/** A sprite placed on the screen. Within a scrolling layer, x is its place in the loop. */
export interface SceneryItem {
  /** Sprite id, `scenery.<name>.<part>` by convention. */
  id: string;
  /** Top-left corner, in screen pixels. */
  x: number;
  y: number;
}

export interface SceneryLayer {
  /** Drawn behind the pet and its props (`back`), or in front of them (`front`). */
  depth: 'back' | 'front';
  items: readonly SceneryItem[];
  /** Scrolling: pixels moved to the left on each frame (none: the layer stays still). */
  pxPerFrame?: number;
  /** Scrolling: the layer repeats every this many pixels. Needed when pxPerFrame > 0. */
  loopWidth?: number;
}

export interface Scenery {
  name: string;
  /** Drawn in order, within each depth. */
  layers: readonly SceneryLayer[];
  /**
   * The edges a screen's light catches (`PoseFrame.light`): a sprite as big as the game screen, drawn
   * after the dark room's filter, in the light's colors (`ScreenLight.room`).
   */
  lit?: string;
  /** Dark at the top (a night sky): the minutes beside the busy clock are white (9.4). */
  dark?: boolean;
}

/** A scenery sprite to draw, top-left corner in screen pixels. Never palette-swapped. */
export interface SceneryCommand {
  sprite: Sprite;
  x: number;
  y: number;
  recolor: null;
}

/** How far a scrolling layer has moved `elapsedMs` after the scenery appeared, in [0, loopWidth). */
export function scrollShift(layer: SceneryLayer, elapsedMs: number): number {
  const px = layer.pxPerFrame ?? 0;
  if (px <= 0) return 0;
  const loop = layer.loopWidth ?? 0;
  if (!(loop > 0)) throw new Error('A scrolling scenery layer needs a positive loopWidth');
  const frames = elapsedMs > 0 ? Math.floor(elapsedMs / FRAME_MS) : 0;
  // Reduce before multiplying, so huge elapsed times stay exact.
  return ((frames % loop) * px) % loop;
}

const mod = (n: number, m: number) => ((n % m) + m) % m;

/**
 * The scenery sprites of one depth, `elapsedMs` after the scenery appeared, back to front.
 * A scrolling item is repeated every loopWidth pixels; only the copies on screen are kept.
 * Items with no sprite in the library are skipped.
 */
export function sceneryCommands(
  scenery: Scenery,
  depth: SceneryLayer['depth'],
  elapsedMs: number,
  library: SpriteLibrary,
): SceneryCommand[] {
  const out: SceneryCommand[] = [];
  for (const layer of scenery.layers) {
    if (layer.depth !== depth) continue;
    const scrolls = (layer.pxPerFrame ?? 0) > 0;
    const shift = scrollShift(layer, elapsedMs);
    for (const item of layer.items) {
      const sprite = library.get(item.id);
      if (!sprite) continue;
      if (!scrolls) {
        out.push({ sprite, x: item.x, y: item.y, recolor: null });
        continue;
      }
      const loop = layer.loopWidth!;
      for (let x = mod(item.x - shift, loop) - loop; x < SCREEN_WIDTH; x += loop) {
        if (x + sprite.width > 0) out.push({ sprite, x, y: item.y, recolor: null });
      }
    }
  }
  return out;
}
