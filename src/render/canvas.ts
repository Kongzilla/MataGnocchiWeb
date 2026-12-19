import type { DrawCommand } from './compose';
import { TRANSPARENT } from './constants';
import { resolveColor } from './palette';
import type { PaletteKey, Recolor } from './palette';
import type { Sprite } from './sprite';

// Canvas drawing: the only file of src/render that touches the DOM. Everything it draws is
// decided by the pure modules (compose, animation, appearance).

const cache = new WeakMap<Sprite, Map<string, HTMLCanvasElement>>();

function recolorKey(recolor: Recolor | null): string {
  return recolor ? JSON.stringify(Object.entries(recolor).sort()) : '';
}

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** The sprite drawn at 1 pixel per pixel into a small canvas, cached per palette swap. */
export function spriteCanvas(sprite: Sprite, recolor: Recolor | null = null): HTMLCanvasElement {
  let byRecolor = cache.get(sprite);
  if (!byRecolor) {
    byRecolor = new Map();
    cache.set(sprite, byRecolor);
  }
  const key = recolorKey(recolor);
  const hit = byRecolor.get(key);
  if (hit) return hit;

  const canvas = document.createElement('canvas');
  canvas.width = sprite.width;
  canvas.height = sprite.height;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(sprite.width, sprite.height);
  sprite.rows.forEach((row, y) => {
    [...row].forEach((c, x) => {
      if (c === TRANSPARENT) return;
      const [r, g, b] = hexToRgb(resolveColor(c as PaletteKey, recolor));
      const i = (y * sprite.width + x) * 4;
      img.data[i] = r;
      img.data[i + 1] = g;
      img.data[i + 2] = b;
      img.data[i + 3] = 255;
    });
  });
  ctx.putImageData(img, 0, 0);
  byRecolor.set(key, canvas);
  return canvas;
}

/**
 * A canvas showing a `width`×`height` logical screen at a whole number of canvas pixels per logical
 * pixel (`scale`). Its backing store is the scaled size, with smoothing off and
 * `image-rendering: pixelated`, so pixels stay square.
 */
export class PixelScreen {
  readonly ctx: CanvasRenderingContext2D;
  scale = 1;

  constructor(
    readonly canvas: HTMLCanvasElement,
    readonly width: number,
    readonly height: number,
  ) {
    this.ctx = canvas.getContext('2d')!;
    canvas.style.imageRendering = 'pixelated';
    this.setScale(1);
  }

  /**
   * `scale`: CSS pixels per logical pixel. `dpr`: the display's pixels per CSS pixel. The canvas holds
   * the display's own pixels, a whole number per logical pixel (`this.scale`), and its CSS size brings
   * it back to `scale`. Without a ratio (1), the canvas is shown at its own size.
   */
  setScale(scale: number, dpr = 1): void {
    this.scale = Math.round(scale * dpr);
    const { canvas } = this;
    const width = this.width * this.scale;
    const height = this.height * this.scale;
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    // content-box: the size set here is the picture's, without the canvas's border.
    canvas.style.boxSizing = dpr === 1 ? '' : 'content-box';
    canvas.style.width = dpr === 1 ? '' : `${this.width * scale}px`;
    canvas.style.height = dpr === 1 ? '' : `${this.height * scale}px`;
    this.ctx.imageSmoothingEnabled = false;
  }

  /** Clear to transparent, or fill with a color. */
  clear(color: string | null = null): void {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    if (color) {
      this.ctx.fillStyle = color;
      this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }
  }

  /** Multiply everything drawn so far by a color (the night filter: darker and bluer). */
  multiply(color: string): void {
    this.ctx.save();
    this.ctx.globalCompositeOperation = 'multiply';
    this.ctx.fillStyle = color;
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    this.ctx.restore();
  }

  drawSprite(sprite: Sprite, x: number, y: number, recolor: Recolor | null = null): void {
    const s = this.scale;
    this.ctx.drawImage(spriteCanvas(sprite, recolor), x * s, y * s, sprite.width * s, sprite.height * s);
  }

  /** Draw a list of sprites (pet layers, or anything with a sprite, a position and a palette swap). */
  draw(commands: readonly Pick<DrawCommand, 'sprite' | 'x' | 'y' | 'recolor'>[]): void {
    for (const c of commands) this.drawSprite(c.sprite, c.x, c.y, c.recolor);
  }

  /** Outline one logical pixel (debug markers for origins and anchors). */
  markPixel(x: number, y: number, color: string): void {
    const s = this.scale;
    this.ctx.strokeStyle = color;
    this.ctx.lineWidth = Math.max(1, Math.floor(s / 4));
    const w = this.ctx.lineWidth;
    this.ctx.strokeRect(x * s + w / 2, y * s + w / 2, s - w, s - w);
  }
}
