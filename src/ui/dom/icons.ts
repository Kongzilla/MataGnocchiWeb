import { PixelScreen } from '../../render/canvas';
import type { Recolor } from '../../render/palette';
import { SEGMENT_SPRITES } from '../bars';
import type { Segment } from '../bars';
import { BAR_SEGMENTS, BAR_SEGMENT_HEIGHT, BAR_SEGMENT_STEP, BAR_SEGMENT_WIDTH, HTML_ICON_SCALE } from '../constants';
import { uiSprite } from '../scene';

// Pixel-art pieces of the HTML controls: each one is a small canvas drawn from sprite data.

/** A fresh canvas showing one sprite at an integer scale. */
export function iconCanvas(id: string, scale = HTML_ICON_SCALE, recolor: Recolor | null = null): HTMLCanvasElement {
  const sprite = uiSprite(id);
  const canvas = document.createElement('canvas');
  canvas.className = 'icon';
  const screen = new PixelScreen(canvas, sprite.width, sprite.height);
  screen.setScale(scale);
  screen.drawSprite(sprite, 0, 0, recolor);
  return canvas;
}

/** A 5-segment stat bar (spec 2) on one canvas, always 5 segments wide (a capped bar leaves the rest blank). */
export function barCanvas(
  segments: readonly Segment[],
  recolor: Recolor | null,
  scale = HTML_ICON_SCALE,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.className = 'bar';
  const width = (BAR_SEGMENTS - 1) * BAR_SEGMENT_STEP + BAR_SEGMENT_WIDTH;
  const screen = new PixelScreen(canvas, width, BAR_SEGMENT_HEIGHT);
  screen.setScale(scale);
  segments.forEach((seg, i) => {
    if (seg === 'none') return;
    screen.drawSprite(uiSprite(SEGMENT_SPRITES[seg]), i * BAR_SEGMENT_STEP, 0, recolor);
  });
  return canvas;
}
