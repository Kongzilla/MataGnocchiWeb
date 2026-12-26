import { TRANSPARENT } from './constants';
import { isPaletteKey, resolveColor } from './palette';
import type { PaletteKey, Recolor } from './palette';

/** [x, y] in pixels. In a sprite: from its top-left corner. */
export type Point = readonly [number, number];

/**
 * Named attachment points. Body parts provide them, every other layer attaches to one:
 * - headTop: top of the head (headband, béret, sulking lines, Zzz)
 * - eyes: between the eyes, on the top row of the eyes (eyes, glasses, dark circles)
 * - mouth: the mouth (mouth, mustache)
 * - cheeks: the cheek row (blush, round or hollow cheeks, dust spots)
 * - handL / handR: center of each hand (cane, held props)
 * - footL / footR: center of each foot
 */
export const ANCHOR_NAMES = ['headTop', 'eyes', 'mouth', 'cheeks', 'handL', 'handR', 'footL', 'footR'] as const;
export type AnchorName = (typeof ANCHOR_NAMES)[number];

export interface SpriteDef {
  /** Unique id, used by the library (for example `gnocchi.trunk`, `eyes.open`). */
  name: string;
  /** One string per row, one character per pixel: a palette key, or `.` for transparent. */
  rows: readonly string[];
  /** The point placed on the anchor (or on the pet origin) the sprite is attached to. */
  origin: Point;
  anchors?: Partial<Record<AnchorName, Point>>;
  /**
   * Colors of this sprite alone, by character: `#rrggbb`, or `#rrggbbaa` for a shadow or steam. They win over
   * the palette, and no palette swap changes them. Only the kitchen has them (spec 7.1).
   */
  colors?: Readonly<Record<string, string>>;
}

export interface Sprite {
  name: string;
  width: number;
  height: number;
  rows: readonly string[];
  origin: Point;
  anchors: Readonly<Partial<Record<AnchorName, Point>>>;
  colors?: Readonly<Record<string, string>>;
}

function inBounds([x, y]: Point, width: number, height: number): boolean {
  return Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < width && y < height;
}

const isOwnColor = (colors: SpriteDef['colors'], c: string) => colors !== undefined && Object.hasOwn(colors, c);

/** Everything wrong with a sprite definition (empty when it is valid). */
export function validateSprite(def: SpriteDef): string[] {
  const problems: string[] = [];
  const height = def.rows.length;
  const width = def.rows[0]?.length ?? 0;
  if (height === 0 || width === 0) problems.push('empty sprite');
  def.rows.forEach((row, y) => {
    if (row.length !== width) problems.push(`row ${y} is ${row.length} wide, expected ${width}`);
    [...row].forEach((c, x) => {
      if (c !== TRANSPARENT && !isPaletteKey(c) && !isOwnColor(def.colors, c))
        problems.push(`unknown color '${c}' at ${x},${y}`);
    });
  });
  for (const [c, hex] of Object.entries(def.colors ?? {})) {
    if ([...c].length !== 1 || c === TRANSPARENT || !/^#([0-9a-f]{6}|[0-9a-f]{8})$/.test(hex))
      problems.push(`bad color '${c}': ${hex}`);
  }
  if (!inBounds(def.origin, width, height))
    problems.push(`origin ${def.origin.join(',')} is outside ${width}×${height}`);
  for (const [name, p] of Object.entries(def.anchors ?? {})) {
    if (!(ANCHOR_NAMES as readonly string[]).includes(name)) problems.push(`unknown anchor ${name}`);
    if (p && !inBounds(p, width, height)) problems.push(`anchor ${name} ${p.join(',')} is outside ${width}×${height}`);
  }
  return problems;
}

/** Check a sprite definition and freeze it into a Sprite. Throws on any problem. */
export function defineSprite(def: SpriteDef): Sprite {
  const problems = validateSprite(def);
  if (problems.length) throw new Error(`Sprite ${def.name}: ${problems.join('; ')}`);
  return {
    name: def.name,
    width: def.rows[0]!.length,
    height: def.rows.length,
    rows: def.rows,
    origin: def.origin,
    anchors: def.anchors ?? {},
    ...(def.colors && { colors: def.colors }),
  };
}

/** The color of one of the sprite's characters: its own colors first, then the palette with the swap. */
export function spriteColor(sprite: Sprite, key: string, recolor: Recolor | null): string {
  return isOwnColor(sprite.colors, key) ? sprite.colors![key]! : resolveColor(key as PaletteKey, recolor);
}

const halos = new WeakMap<Sprite, Sprite>();

/**
 * A 1 px yellow line around the sprite, drawn under it when it blinks: with colors of its own, its outline isn't
 * the `k` that a palette swap can light up. It leaves out what is see-through (a shadow). Cached.
 */
export function haloOf(sprite: Sprite): Sprite {
  const cached = halos.get(sprite);
  if (cached) return cached;
  const solid = (x: number, y: number) => {
    const c = sprite.rows[y]?.[x] ?? TRANSPARENT;
    return c !== TRANSPARENT && spriteColor(sprite, c, null).length === 7;
  };
  const rows = Array.from({ length: sprite.height + 2 }, (_, row) =>
    Array.from({ length: sprite.width + 2 }, (_, column) => {
      const [x, y] = [column - 1, row - 1];
      const beside = solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1);
      return beside && !solid(x, y) ? 'y' : TRANSPARENT;
    }).join(''),
  );
  const [originX, originY] = sprite.origin;
  const halo = defineSprite({ name: `halo.${sprite.name}`, rows, origin: [originX + 1, originY + 1] });
  halos.set(sprite, halo);
  return halo;
}

const shines = new WeakMap<Sprite, Map<number, Sprite>>();

/**
 * A white band across the sprite, leaning like a `/`, `width` px wide: its left edge is at column `at` on the bottom
 * row. Drawn over the sprite, it covers its outline too. Cached.
 */
export function shineOf(sprite: Sprite, at: number, width: number): Sprite {
  const byPlace = shines.get(sprite) ?? new Map<number, Sprite>();
  shines.set(sprite, byPlace);
  const key = at * 100 + width;
  const cached = byPlace.get(key);
  if (cached) return cached;
  const rows = sprite.rows.map((row, y) => {
    const left = at + Math.floor((sprite.height - 1 - y) / 2);
    return [...row].map((c, x) => (c !== TRANSPARENT && x >= left && x < left + width ? 'w' : TRANSPARENT)).join('');
  });
  const shine = defineSprite({ name: `shine.${sprite.name}`, rows, origin: sprite.origin });
  byPlace.set(key, shine);
  return shine;
}

/** A quarter turn, clockwise or counterclockwise (on screen, y pointing down). */
export type Turn = 'cw' | 'ccw';

/** Where pixel [x, y] of a width×height sprite lands once the sprite is turned. */
function turnPixel([x, y]: Point, width: number, height: number, turn: Turn): Point {
  return turn === 'cw' ? [height - 1 - y, x] : [y, width - 1 - x];
}

/** A pixel `p` turned around the pixel `pivot` (both on the screen). */
export function turnAround(pivot: Point, p: Point, turn: Turn): Point {
  const dx = p[0] - pivot[0];
  const dy = p[1] - pivot[1];
  return turn === 'cw' ? [pivot[0] - dy, pivot[1] + dx] : [pivot[0] + dy, pivot[1] - dx];
}

const turnedSprites = new WeakMap<Sprite, Partial<Record<Turn, Sprite>>>();

/**
 * The sprite turned a quarter, with its origin and anchors. A 90° turn loses no pixels, so a
 * lying pose reuses every standing sprite. Same name (it is the same art), cached, so the turned
 * copy of a sprite is always the same object (the canvas cache keys on it).
 */
export function turnSprite(sprite: Sprite, turn: Turn): Sprite {
  const cached = turnedSprites.get(sprite)?.[turn];
  if (cached) return cached;
  const { width: w, height: h } = sprite;
  const rows: string[] = [];
  for (let y = 0; y < w; y++) {
    let row = '';
    for (let x = 0; x < h; x++) row += turn === 'cw' ? sprite.rows[h - 1 - x]![y] : sprite.rows[x]![w - 1 - y];
    rows.push(row);
  }
  const anchors = Object.fromEntries(
    Object.entries(sprite.anchors).map(([name, p]) => [name, turnPixel(p!, w, h, turn)]),
  ) as Sprite['anchors'];
  const turned: Sprite = {
    name: sprite.name,
    width: h,
    height: w,
    rows,
    origin: turnPixel(sprite.origin, w, h, turn),
    anchors,
    ...(sprite.colors && { colors: sprite.colors }),
  };
  turnedSprites.set(sprite, { ...turnedSprites.get(sprite), [turn]: turned });
  return turned;
}

/** A pixel `p` mirrored left to right across the column of the pixel `pivot` (both on the screen). */
export function mirrorAround(pivot: Point, p: Point): Point {
  return [2 * pivot[0] - p[0], p[1]];
}

const mirroredSprites = new WeakMap<Sprite, Sprite>();

/**
 * The sprite mirrored left to right, with its origin and anchors. Same name (it is the same art),
 * cached, so the mirrored copy of a sprite is always the same object (the canvas cache keys on it).
 */
export function mirrorSprite(sprite: Sprite): Sprite {
  const cached = mirroredSprites.get(sprite);
  if (cached) return cached;
  const w = sprite.width;
  const flipX = ([x, y]: Point): Point => [w - 1 - x, y];
  const mirrored: Sprite = {
    name: sprite.name,
    width: w,
    height: sprite.height,
    rows: sprite.rows.map((row) => [...row].reverse().join('')),
    origin: flipX(sprite.origin),
    anchors: Object.fromEntries(
      Object.entries(sprite.anchors).map(([name, p]) => [name, flipX(p!)]),
    ) as Sprite['anchors'],
    ...(sprite.colors && { colors: sprite.colors }),
  };
  mirroredSprites.set(sprite, mirrored);
  return mirrored;
}

export type SpriteLibrary = ReadonlyMap<string, Sprite>;

/** Index sprites by name. Throws on a duplicate name. */
export function buildLibrary(sprites: readonly Sprite[]): SpriteLibrary {
  const lib = new Map<string, Sprite>();
  for (const s of sprites) {
    if (lib.has(s.name)) throw new Error(`Duplicate sprite name ${s.name}`);
    lib.set(s.name, s);
  }
  return lib;
}
