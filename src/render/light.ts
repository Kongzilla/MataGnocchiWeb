import type { DrawCommand } from './compose';
import { SCREEN_HEIGHT, SCREEN_LIGHTS, SCREEN_WIDTH, TRANSPARENT } from './constants';
import type { LightFrom, ScreenLight, ScreenLightName } from './constants';
import type { PaletteKey, Recolor } from './palette';
import { defineSprite } from './sprite';
import type { Sprite } from './sprite';

// The light of a cinema screen (spec 7.1). The room is dark, the screen is in front of the pet and
// above it: the edges that face it shine, on the pet and on the room. The pet's are worked out from
// its outline, so they follow any haircut, accessory or pose. Pure: scene.ts draws the result after
// the dark room's filter, so it stays bright.

type Pixels = string[][];
const blank = (): Pixels => Array.from({ length: SCREEN_HEIGHT }, () => Array<string>(SCREEN_WIDTH).fill(TRANSPARENT));

/**
 * The side a part catches the light from, or null: the body and what it wears from the light's own side
 * (not the legs, which the seat shades), the light's props from theirs.
 */
function catchesFrom(name: string, from: LightFrom, props: Readonly<Record<string, LightFrom>>): LightFrom | null {
  if ((name.startsWith('gnocchi.') && !name.startsWith('gnocchi.legs')) || name.startsWith('trait.')) return from;
  const prop = Object.keys(props).find((prefix) => name.startsWith(prefix));
  return prop ? props[prop]! : null;
}

const OUTLINE = 'k' satisfies PaletteKey;

/** The directions an edge may face to catch the light: up and both upper sides, or the left, the upper left and up. */
const FACING = {
  above: [
    [0, -1],
    [-1, -1],
    [1, -1],
  ],
  top: [[0, -1]],
  left: [
    [-1, 0],
    [-1, -1],
    [0, -1],
  ],
} as const satisfies Record<LightFrom, readonly (readonly [number, number])[]>;

/** The first pixel inside the outline, seen from the light's side. */
function facesLight(shape: Pixels, x: number, y: number, from: LightFrom): boolean {
  const key = (px: number, py: number) => shape[py]?.[px] ?? TRANSPARENT;
  const own = key(x, y);
  if (own === TRANSPARENT || own === OUTLINE) return false;
  return FACING[from].some(
    ([dx, dy]) =>
      key(x + dx, y + dy) === OUTLINE &&
      key(x + 2 * dx, y + 2 * dy) === TRANSPARENT &&
      (dx === 0 || dy === 0 || key(x + dx, y + 2 * dy) === TRANSPARENT),
  );
}

function paint(sprite: Sprite, x: number, y: number, put: (px: number, py: number, key: string) => void): void {
  sprite.rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      const key = row[i]!;
      const [px, py] = [x + i, y + j];
      if (key !== TRANSPARENT && px >= 0 && px < SCREEN_WIDTH && py >= 0 && py < SCREEN_HEIGHT) put(px, py, key);
    }
  });
}

function drawLitEdges(pet: readonly DrawCommand[], room: Sprite | null, light: ScreenLightName): Sprite {
  const {
    edge,
    room: roomColors,
    from = 'above',
    catches = {},
    at,
    reach = Infinity,
  }: ScreenLight = SCREEN_LIGHTS[light];
  const inReach = (x: number, y: number) => !at || (x - at[0]) ** 2 + (y - at[1]) ** 2 <= reach ** 2;
  const shape = blank();
  const out = blank();
  /** What is on top at each pixel: a part that catches the light, or something drawn over it. */
  const lit: (boolean | undefined)[][] = blank().map((row) => row.map(() => undefined));
  /** The side each pixel's part catches the light from. */
  const side: (LightFrom | null)[][] = blank().map((row) => row.map(() => null));
  for (const { sprite, x, y } of pet) {
    const caught = catchesFrom(sprite.name, from, catches);
    paint(sprite, x, y, (px, py, key) => {
      if (caught) shape[py]![px] = key;
      side[py]![px] = caught;
      lit[py]![px] = caught !== null;
    });
  }
  if (room) {
    paint(room, 0, 0, (px, py, key) => {
      if (lit[py]![px] === undefined) out[py]![px] = (roomColors as Recolor)[key as PaletteKey] ?? key;
    });
  }
  for (let y = 0; y < SCREEN_HEIGHT; y++) {
    for (let x = 0; x < SCREEN_WIDTH; x++) {
      const facing = side[y]![x];
      if (lit[y]![x] && facing && inReach(x, y) && facesLight(shape, x, y, facing)) out[y]![x] = edge;
    }
  }
  return defineSprite({ name: `light.${light}`, rows: out.map((row) => row.join('')), origin: [0, 0] });
}

/** The pictures already worked out: the screen is redrawn far more often than a pose changes frame. */
const drawn = new Map<string, Sprite>();
/** More than the frames of a film, the head shake included. */
const DRAWN_MAX = 100;

/**
 * The lit edges of a dark room, as one sprite the size of the game screen: those of the pet (its
 * draw commands, props included, back to front), and those of the room (`Scenery.lit`) where the pet and
 * its props don't hide them.
 */
export function litEdges(pet: readonly DrawCommand[], room: Sprite | null, light: ScreenLightName): Sprite {
  const key = [light, room?.name, ...pet.map((c) => `${c.sprite.name}@${c.x},${c.y}`)].join(' ');
  const known = drawn.get(key);
  if (known) return known;
  const sprite = drawLitEdges(pet, room, light);
  if (drawn.size >= DRAWN_MAX) drawn.clear();
  drawn.set(key, sprite);
  return sprite;
}
