import type { DrawCommand } from './compose';
import { SCREEN_HEIGHT, SCREEN_LIGHTS, SCREEN_WIDTH, TRANSPARENT } from './constants';
import type { ScreenLightName } from './constants';
import type { PaletteKey, Recolor } from './palette';
import { defineSprite } from './sprite';
import type { Sprite } from './sprite';

// The light of a cinema screen (spec 7.1). The room is dark, the screen is in front of the pet and
// above it: the edges that face it shine, on the pet and on the room. The pet's are worked out from
// its outline, so they follow any haircut, accessory or pose. Pure: scene.ts draws the result after
// the dark room's filter, so it stays bright.

type Pixels = string[][];
const blank = (): Pixels => Array.from({ length: SCREEN_HEIGHT }, () => Array<string>(SCREEN_WIDTH).fill(TRANSPARENT));

/** The parts whose outline catches the light: the body and what it wears. Not the legs, which the seat shades. */
function catchesLight(name: string): boolean {
  return (name.startsWith('gnocchi.') && !name.startsWith('gnocchi.legs')) || name.startsWith('trait.');
}

const OUTLINE = 'k' satisfies PaletteKey;

/** The first pixel inside the outline, seen from straight above or from either side above. */
function facesScreen(shape: Pixels, x: number, y: number): boolean {
  const key = (px: number, py: number) => shape[py]?.[px] ?? TRANSPARENT;
  const own = key(x, y);
  if (own === TRANSPARENT || own === OUTLINE) return false;
  return [0, -1, 1].some(
    (dx) =>
      key(x + dx, y - 1) === OUTLINE && key(x + 2 * dx, y - 2) === TRANSPARENT && key(x + dx, y - 2) === TRANSPARENT,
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
  const { edge, room: roomColors } = SCREEN_LIGHTS[light];
  const shape = blank();
  const out = blank();
  /** What is on top at each pixel: a part that catches the light, or something drawn over it. */
  const lit: (boolean | undefined)[][] = blank().map((row) => row.map(() => undefined));
  for (const { sprite, x, y } of pet) {
    const catches = catchesLight(sprite.name);
    paint(sprite, x, y, (px, py, key) => {
      if (catches) shape[py]![px] = key;
      lit[py]![px] = catches;
    });
  }
  if (room) {
    paint(room, 0, 0, (px, py, key) => {
      if (lit[py]![px] === undefined) out[py]![px] = (roomColors as Recolor)[key as PaletteKey] ?? key;
    });
  }
  for (let y = 0; y < SCREEN_HEIGHT; y++) {
    for (let x = 0; x < SCREEN_WIDTH; x++) if (lit[y]![x] && facesScreen(shape, x, y)) out[y]![x] = edge;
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
