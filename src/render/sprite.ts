import { TRANSPARENT } from './constants';
import { isPaletteKey } from './palette';

/** [x, y] in pixels. In a sprite: from its top-left corner. */
export type Point = readonly [number, number];

/**
 * Named attachment points. Body parts provide them, every other layer attaches to one:
 * - headTop: top of the head (headband, curly hair, sulking lines, Zzz)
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
}

export interface Sprite {
  name: string;
  width: number;
  height: number;
  rows: readonly string[];
  origin: Point;
  anchors: Readonly<Partial<Record<AnchorName, Point>>>;
}

function inBounds([x, y]: Point, width: number, height: number): boolean {
  return Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < width && y < height;
}

/** Everything wrong with a sprite definition (empty when it is valid). */
export function validateSprite(def: SpriteDef): string[] {
  const problems: string[] = [];
  const height = def.rows.length;
  const width = def.rows[0]?.length ?? 0;
  if (height === 0 || width === 0) problems.push('empty sprite');
  def.rows.forEach((row, y) => {
    if (row.length !== width) problems.push(`row ${y} is ${row.length} wide, expected ${width}`);
    [...row].forEach((c, x) => {
      if (c !== TRANSPARENT && !isPaletteKey(c)) problems.push(`unknown color '${c}' at ${x},${y}`);
    });
  });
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
  };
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
