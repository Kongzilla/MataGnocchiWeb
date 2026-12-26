import { TRANSPARENT } from '../render/constants';
import { hexToRgba } from '../render/palette';
import type { Recolor } from '../render/palette';
import { spriteColor } from '../render/sprite';
import type { Sprite } from '../render/sprite';

// An RGBA pixel buffer the preview images are drawn into, without a canvas: the same sprites and
// palette as the game, turned into pixels in plain TypeScript, so a Node script can write them.

/** A sprite placed on the buffer, top-left corner in buffer pixels (a scene or compose command). */
export interface Placed {
  sprite: Sprite;
  x: number;
  y: number;
  recolor: Recolor | null;
}

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function hexToRgb(hex: string): [number, number, number] {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export class Raster {
  /** Row by row, 4 bytes (red, green, blue, alpha) per pixel. Starts fully transparent. */
  readonly data: Uint8Array;

  constructor(
    readonly width: number,
    readonly height: number,
  ) {
    if (!Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0)
      throw new Error(`Bad raster size ${width}×${height}`);
    this.data = new Uint8Array(width * height * 4);
  }

  /** Every pixel opaque in this color (#rrggbb). */
  fill(hex: string): this {
    const [r, g, b] = hexToRgb(hex);
    for (let i = 0; i < this.data.length; i += 4) this.data.set([r, g, b, 255], i);
    return this;
  }

  /** The pixel at (x, y): [r, g, b, a]. */
  pixel(x: number, y: number): [number, number, number, number] {
    const i = (y * this.width + x) * 4;
    return [this.data[i]!, this.data[i + 1]!, this.data[i + 2]!, this.data[i + 3]!];
  }

  /** Sets one opaque pixel; outside the buffer it is dropped (sprites can hang off the screen). */
  setPixel(x: number, y: number, [r, g, b]: readonly [number, number, number]): void {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return;
    this.data.set([r, g, b, 255], (y * this.width + x) * 4);
  }

  /** The same with an opacity: a see-through color is mixed with the pixel under it, like the canvas does. */
  private mixPixel(x: number, y: number, [r, g, b, opacity]: readonly [number, number, number, number]): void {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return;
    const under = this.pixel(x, y);
    const top = opacity / 255;
    const left = (under[3] / 255) * (1 - top);
    const all = top + left;
    if (all === 0) return;
    const mix = (over: number, below: number) => Math.round((over * top + below * left) / all);
    const mixed = [mix(r, under[0]), mix(g, under[1]), mix(b, under[2]), Math.round(all * 255)];
    this.data.set(mixed, (y * this.width + x) * 4);
  }

  /** Draws the sprites in order, back to front, at 1 pixel per pixel, moved by (dx, dy). */
  draw(commands: readonly Placed[], dx = 0, dy = 0): this {
    for (const { sprite, x, y, recolor } of commands) {
      sprite.rows.forEach((row, sy) => {
        [...row].forEach((c, sx) => {
          if (c !== TRANSPARENT) this.mixPixel(dx + x + sx, dy + y + sy, hexToRgba(spriteColor(sprite, c, recolor)));
        });
      });
    }
    return this;
  }

  /**
   * Multiplies every opaque pixel by this color (#rrggbb), channel by channel, like the canvas's
   * `multiply` composite over the whole screen (the night filter, 5.4).
   */
  multiply(hex: string): this {
    const rgb = hexToRgb(hex);
    for (let i = 0; i < this.data.length; i += 4) {
      if (this.data[i + 3] === 0) continue;
      for (let c = 0; c < 3; c++) this.data[i + c] = Math.round((this.data[i + c]! * rgb[c]!) / 255);
    }
    return this;
  }

  /** Fills a rectangle with an opaque color (clipped to the buffer). */
  rect({ x, y, width, height }: Box, hex: string): this {
    const rgb = hexToRgb(hex);
    for (let py = y; py < y + height; py++) for (let px = x; px < x + width; px++) this.setPixel(px, py, rgb);
    return this;
  }

  /** A copy blown up `scale` times, each pixel a `scale`×`scale` square (pixel art stays sharp). */
  scaled(scale: number): Raster {
    if (!Number.isInteger(scale) || scale < 1) throw new Error(`Bad scale ${scale}`);
    const out = new Raster(this.width * scale, this.height * scale);
    for (let y = 0; y < out.height; y++) {
      for (let x = 0; x < out.width; x++) {
        const from = (Math.floor(y / scale) * this.width + Math.floor(x / scale)) * 4;
        out.data.set(this.data.subarray(from, from + 4), (y * out.width + x) * 4);
      }
    }
    return out;
  }

  /** The part of the buffer inside `box`. */
  crop({ x, y, width, height }: Box): Raster {
    const out = new Raster(width, height);
    for (let row = 0; row < height; row++) {
      const from = ((y + row) * this.width + x) * 4;
      out.data.set(this.data.subarray(from, from + width * 4), row * width * 4);
    }
    return out;
  }

  /** Copies the opaque pixels of `src` with its top-left corner at (x, y). */
  blit(src: Raster, x: number, y: number): this {
    for (let sy = 0; sy < src.height; sy++) {
      for (let sx = 0; sx < src.width; sx++) {
        const [r, g, b, a] = src.pixel(sx, sy);
        if (a > 0) this.setPixel(x + sx, y + sy, [r, g, b]);
      }
    }
    return this;
  }

  /** The smallest box holding every opaque pixel, or null when there is none. */
  opaqueBounds(): Box | null {
    let minX = this.width;
    let minY = this.height;
    let maxX = -1;
    let maxY = -1;
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        if (this.data[(y * this.width + x) * 4 + 3] === 0) continue;
        minX = Math.min(minX, x);
        minY = Math.min(minY, y);
        maxX = Math.max(maxX, x);
        maxY = Math.max(maxY, y);
      }
    }
    return maxX < 0 ? null : { x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1 };
  }
}
