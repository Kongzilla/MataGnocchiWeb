import { hexToRgba } from './palette';
import { defineSprite } from './sprite';
import type { Point, Sprite } from './sprite';

// The kitchen's room (spec 7.1, 9.8): a tiled wall lit from a window on the left, and a wooden worktop seen from
// above, its planks running to a point behind the pet. The only art drawn by code, not by hand: its size follows
// the window. Two sprites, so the pet can stand between them.

/** The stage, in stage pixels: `top` is the worktop's far edge. */
export interface KitchenStage {
  width: number;
  height: number;
  top: number;
}
/** How many stage pixels of room go on around the stage. */
interface Around {
  left: number;
  top: number;
  right: number;
  bottom: number;
}
export interface KitchenRoom {
  wall: Sprite;
  worktop: Sprite;
}

type Rgb = readonly [number, number, number];
const rgb = (hex: string): Rgb => {
  const [r, g, b] = hexToRgba(hex);
  return [r, g, b];
};
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [
  Math.round(a[0] + (b[0] - a[0]) * t),
  Math.round(a[1] + (b[1] - a[1]) * t),
  Math.round(a[2] + (b[2] - a[2]) * t),
];

const TILE = 14;
const WALL = {
  near: rgb('#f4efdc'),
  far: rgb('#cfc7ae'),
  joint: rgb('#9d957c'),
  lit: rgb('#ffffff'),
  dark: rgb('#a89f85'),
};
/** The light falls off over this many pixels from the upper left, in so many steps. */
const LIGHT = { from: [10, 10], reach: 190, steps: 24 } as const;

/** The wall's color at a stage pixel: a tile, its joint, its lit edge and its dark one. */
function wallColor(x: number, y: number): Rgb {
  const at = (v: number) => ((v % TILE) + TILE) % TILE;
  const [u, v] = [at(x + 4), at(y + 6)];
  const far = Math.min(1, Math.hypot(x - LIGHT.from[0], y - LIGHT.from[1]) / LIGHT.reach);
  const tile = mix(WALL.near, WALL.far, Math.round(far * LIGHT.steps) / LIGHT.steps);
  if (u === 0 || v === 0) return mix(tile, WALL.joint, 0.42);
  if (u === 1 || v === 1) return mix(tile, WALL.lit, 0.55);
  if (u === TILE - 1 || v === TILE - 1) return mix(tile, WALL.dark, 0.25);
  return tile;
}

/** Dark to light. */
const WOOD = ['#5f3516', '#81491f', '#a5642f', '#b97740', '#cf9058'].map(rgb);
const wood = (light: number): Rgb => WOOD[Math.max(0, Math.min(WOOD.length - 1, Math.floor(light * WOOD.length)))]!;
const PLANK = 27;
/** How far above its far edge the planks would meet, and the thickness of its front edge. */
const VANISH = 150;
const FRONT = 4;

/** The stage pixel where the planks meet, and the sides of what lies square on the worktop (its hob). */
export const vanishingPoint = ({ width, top }: KitchenStage): Point => [width / 2, top - VANISH];

/** The worktop's color at a stage pixel, for a worktop whose last row is `bottom`. */
function woodColor(x: number, y: number, stage: KitchenStage, bottom: number): Rgb {
  const { width, top } = stage;
  if (y === top) return wood(0);
  if (y === top + 1) return wood(0.95);
  const front = bottom - FRONT + 1;
  const depth = (y - top) / (front - top);
  const [middle, vanish] = vanishingPoint(stage);
  const scale = (y - vanish) / (front - vanish);
  const across = (x - middle) / scale + 300;
  const plank = Math.floor(across / PLANK);
  const from = across - plank * PLANK;
  if (y >= front) return wood(y === front ? 0.95 : y === bottom || from < 0.9 ? 0.02 : 0.22);
  if (from < 0.9) return wood(0.05);
  // Each plank its own shade, darker away from the window.
  const away = Math.max(0, (plank + 0.5) * PLANK - 300 - 0.08 * width) / (3.5 * width);
  let light = 0.62 - 0.1 * depth - away + Math.sin(plank * 5.3) * 0.07;
  // Its lit edge, then the grain: a few wavy lines that come and go.
  if (from < 1.9) light += 0.2;
  for (let line = 0; line < 4; line++) {
    const wave = Math.sin(plank * 7.7 + line * 3.1) * 2 + Math.sin(depth * 2.4 + plank * 1.7 + line) * 1.3;
    const shows = Math.sin(depth * 4 + plank * 2.9 + line * 1.9) > -0.45;
    if (shows && Math.abs(from - (4 + line * 6 + wave)) < 0.5 / scale) light -= 0.17;
  }
  return wood(light);
}

/** A sprite from a color for each pixel, from (x0, y0): each color met gets a character of its own. */
function painted(
  name: string,
  [x0, y0, width, height]: readonly [number, number, number, number],
  origin: readonly [number, number],
  color: (x: number, y: number) => Rgb,
): Sprite {
  const keys = new Map<number, string>();
  const colors: Record<string, string> = {};
  const rows = Array.from({ length: height }, (_, row) => {
    let out = '';
    for (let column = 0; column < width; column++) {
      const [r, g, b] = color(x0 + column, y0 + row);
      const value = r * 65536 + g * 256 + b;
      let key = keys.get(value);
      if (!key) {
        key = String.fromCharCode(0x100 + keys.size);
        keys.set(value, key);
        colors[key] = `#${value.toString(16).padStart(6, '0')}`;
      }
      out += key;
    }
    return out;
  });
  return defineSprite({ name, rows, origin, colors });
}

/** The rooms drawn so far, by size: a window being resized asks for many, so only a few are kept. */
const rooms = new Map<string, KitchenRoom>();
const KEPT = 6;

/** The wall and the worktop of this stage and of what surrounds it. Their origins go to the stage's corner and to the worktop's. */
export function kitchenRoom(stage: KitchenStage, around: Around): KitchenRoom {
  const { width, height, top } = stage;
  const key = [width, height, top, around.left, around.top, around.right, around.bottom].join();
  const drawn = rooms.get(key);
  if (drawn) return drawn;
  const wide = around.left + width + around.right;
  const bottom = height + around.bottom - 1;
  const room: KitchenRoom = {
    wall: painted(
      'cooking.wall',
      [-around.left, -around.top, wide, around.top + top],
      [around.left, around.top],
      wallColor,
    ),
    worktop: painted('cooking.worktop', [-around.left, top, wide, bottom - top + 1], [around.left, 0], (x, y) =>
      woodColor(x, y, stage, bottom),
    ),
  };
  if (rooms.size >= KEPT) rooms.delete(rooms.keys().next().value!);
  rooms.set(key, room);
  return room;
}
