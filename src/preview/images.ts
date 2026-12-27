import { appearanceFromState } from '../render/appearance';
import type { Appearance } from '../render/appearance';
import { composeAppearance } from '../render/compose';
import { PET_SCREEN_ORIGIN, SCREEN_HEIGHT, SCREEN_WIDTH } from '../render/constants';
import { ANIMATIONS, LIBRARY } from '../render/sprites';
import {
  ADULT_FROM_AGE,
  EGG_DURATION_MS,
  advanceTo,
  celebrateBirthday,
  createGame,
  debugSetField,
  debugSetLook,
  startAction,
} from '../sim';
import type { ActionId, DebugField, GameState, HairStyle, PetType } from '../sim';
import { noEffects } from '../ui/effects';
import { sceneLayers } from '../ui/scene';
import { type Deflate, encodePng, encodeSvg } from './encode';
import { type Box, Raster } from './raster';
import { kitchenRaster, lostRoundRaster } from './stages';

// The link preview image (Open Graph, 1200×630) and the icons (favicon, app icon), drawn
// from the game's own sprites and scene code with made-up pets. Never imported by the game: only
// scripts/make-images.mjs runs it (`npm run images`), and the files it writes go in public/.

/** Layout of the link preview image. Every scale is a whole number, so the pixel art stays sharp. */
export const PREVIEW = {
  width: 1200,
  height: 630,
  /** The page's background (index.html `--bg`, light theme). */
  background: '#f4efe1',
  /** Around each game screen, like the canvas border on the page (`--border`). */
  border: { color: '#1a1a1a', width: 4 },
  /** The four screens: 160×144 at ×2, two per side, stacked. */
  screenScale: 2,
  screenGap: 12,
  sideMargin: 24,
  /** The pet in the middle, cropped to its pixels. */
  petScale: 12,
} as const;

/**
 * The app icon's pictures (9.6), by file: the size, and the part of it, from the center, that holds the
 * whole pet. Android guarantees only 0.4 of a maskable icon.
 */
export const ICONS = {
  appBackground: '#c8423a',
  files: {
    'apple-touch-icon.png': { size: 180, safeRadius: 0.46 },
    'icon-192.png': { size: 192, safeRadius: 0.46 },
    'icon-512.png': { size: 512, safeRadius: 0.46 },
    'icon-maskable-512.png': { size: 512, safeRadius: 0.4 },
  },
} as const;

/** A made-up pet for one picture: young without a haircut, else an adult (under the cane's age). */
export interface PreviewPet {
  type: PetType;
  hair: HairStyle | null;
  mustache: boolean;
  /** 3 and up: blush; 4 and up: the smile (7.2). */
  happiness: number;
  art?: number;
  /** When its egg came (game time): what a picture shows can follow from it. */
  bornAt?: number;
  /** What it is doing, and how far into its pose (real time, ms). */
  action?: { id: ActionId; atMs: number };
}

/** The middle pet: the plain regular gnocchi (young, no haircut, no type trait), blushing and smiling. */
export const MIDDLE_PET: PreviewPet = { type: 'regular', hair: null, mustache: false, happiness: 4 };

/** A screen of the preview: its pet, and how it is drawn. */
export interface PreviewScreen {
  pet: PreviewPet;
  draw(pet: PreviewPet): Raster;
}

/** A minigame's screen: the pet as the game outside shows it, on the stage. */
const onStage = (raster: (look: Appearance) => Raster) => (pet: PreviewPet) =>
  raster(appearanceFromState(previewState(pet).state));

/** The four screens, left column top to bottom, then the right one. The minigames are on a diagonal. */
export const SCREENS: readonly PreviewScreen[] = [
  {
    pet: { type: 'hyperphagic', hair: 'sidePartFlower', mustache: false, happiness: 5 },
    draw: onStage(kitchenRaster),
  },
  // Busking at Art 5: the pink and gold notes and the butterflies (5.8).
  {
    pet: {
      type: 'artistic',
      hair: 'sideSweep',
      mustache: true,
      happiness: 3.5,
      art: 5,
      action: { id: 'busking', atMs: 6_500 },
    },
    draw: screenRaster,
  },
  // Drinks at night. The evening follows from its time (5.9): two friends of different types, three different drinks.
  {
    pet: {
      type: 'regular',
      hair: 'kissCurl',
      mustache: false,
      happiness: 4,
      bornAt: Date.UTC(2026, 0, 1, 0, 52),
      action: { id: 'drinks', atMs: 8_250 },
    },
    draw: screenRaster,
  },
  {
    pet: { type: 'active', hair: 'springCurl', mustache: false, happiness: 4 },
    draw: onStage(lostRoundRaster),
  },
];

const T0 = Date.UTC(2026, 0, 1);

/** A newborn turned into `pet`, its action started; returns the state and the game time to draw at. */
export function previewState(pet: PreviewPet): { state: GameState; now: number } {
  const bornAt = pet.bornAt ?? T0;
  const s = createGame(1, bornAt, pet.type);
  let now = bornAt + EGG_DURATION_MS;
  advanceTo(s, now);
  const stats: Partial<Record<DebugField, number>> = {
    age: pet.hair ? ADULT_FROM_AGE + 5 : 0,
    health: 5,
    hunger: 4,
    hygiene: 5,
    // Not tired (7.2).
    energy: 2,
    fitness: 0,
    happiness: pet.happiness,
    art: pet.art ?? 0,
    // Enough for the drinks (5.9).
    money: 50,
  };
  for (const [field, value] of Object.entries(stats)) debugSetField(s, now, field as DebugField, value);
  if (pet.hair) {
    debugSetLook(s, now, pet.hair, pet.mustache);
    // Its adult birthday cake has played (8.5), so the haircut shows (7.3).
    celebrateBirthday(s, now);
  }
  if (pet.action) {
    const result = startAction(s, now, pet.action.id);
    if (!result.ok) throw new Error(`${pet.type} refused ${pet.action.id}: ${result.reason}`);
    now += pet.action.atMs;
    advanceTo(s, now);
  }
  return { state: s, now };
}

/**
 * The game screen (160×144) of this pet, as the game draws it: scenery, pet, a filter if the scene has one
 * (over the background and the world only), then the Health bar and the busy clock on top.
 */
export function screenRaster(pet: PreviewPet): Raster {
  const { state, now } = previewState(pet);
  // The action's pose plays from its start (no clock yet: it starts as far back as the action ran).
  const scene = sceneLayers({ state, gameNow: now, realNow: now, effects: noEffects() });
  const screen = new Raster(SCREEN_WIDTH, SCREEN_HEIGHT).fill(scene.background).draw(scene.world);
  if (scene.filter) screen.multiply(scene.filter);
  return screen.draw(scene.glow).draw(scene.overlay);
}

/** The pet alone (first frame of the plain idle pose), cropped to its pixels, transparent around it. */
export function petRaster(pet: PreviewPet): Raster {
  const { state } = previewState(pet);
  const idle = ANIMATIONS.get('pose.idle');
  if (!idle) throw new Error('The idle animation is missing');
  const commands = composeAppearance(appearanceFromState(state), idle.frames[0]!, LIBRARY, PET_SCREEN_ORIGIN);
  const full = new Raster(SCREEN_WIDTH, SCREEN_HEIGHT).draw(commands);
  const bounds = full.opaqueBounds();
  if (!bounds) throw new Error('The pet drew nothing');
  return full.crop(bounds);
}

/** Where each screen (its border included) and the middle pet go on the preview image. */
export function previewLayout(petSize: { width: number; height: number }): { screens: Box[]; pet: Box } {
  const { width, height, border, screenScale, screenGap, sideMargin, petScale } = PREVIEW;
  const w = SCREEN_WIDTH * screenScale + 2 * border.width;
  const h = SCREEN_HEIGHT * screenScale + 2 * border.width;
  const top = Math.floor((height - (2 * h + screenGap)) / 2);
  const columns = [sideMargin, width - sideMargin - w];
  const screens = columns.flatMap((x) =>
    [0, 1].map((row) => ({ x, y: top + row * (h + screenGap), width: w, height: h })),
  );
  const pw = petSize.width * petScale;
  const ph = petSize.height * petScale;
  return { screens, pet: { x: Math.floor((width - pw) / 2), y: Math.floor((height - ph) / 2), width: pw, height: ph } };
}

/** The link preview image (1200×630). */
export function previewRaster(): Raster {
  const { background, border, screenScale, petScale } = PREVIEW;
  const pet = petRaster(MIDDLE_PET);
  const layout = previewLayout(pet);
  const out = new Raster(PREVIEW.width, PREVIEW.height).fill(background);
  SCREENS.forEach(({ pet: p, draw }, i) => {
    const box = layout.screens[i]!;
    out.rect(box, border.color).blit(draw(p).scaled(screenScale), box.x + border.width, box.y + border.width);
  });
  return out.blit(pet.scaled(petScale), layout.pet.x, layout.pet.y);
}

/** The middle pet in a transparent square, centered (the favicon). */
export function iconRaster(): Raster {
  const pet = petRaster(MIDDLE_PET);
  const side = Math.max(pet.width, pet.height);
  return new Raster(side, side).blit(pet, Math.floor((side - pet.width) / 2), Math.floor((side - pet.height) / 2));
}

/** How far the raster's opaque pixels reach from the center of a `size` square when placed at (left, top). */
function reachFromCenter(r: Raster, size: number, left: number, top: number): number {
  const center = size / 2;
  // To the farthest corner of the pixel at this position, along one axis.
  const far = (at: number) => Math.max(center - at, at + 1 - center);
  let reach = 0;
  for (let y = 0; y < r.height; y++)
    for (let x = 0; x < r.width; x++)
      if (r.pixel(x, y)[3] > 0) reach = Math.max(reach, Math.hypot(far(left + x), far(top + y)));
  return reach;
}

/**
 * The app icon (9.6), `size` square: the whole middle pet, centered on plain tomato red, at the
 * largest whole scale that keeps all of it within `safeRadius` × `size` of the center, so nothing is
 * cut when a phone crops the icon round.
 */
export function appIconRaster(size: number, safeRadius: number): Raster {
  const pet = petRaster(MIDDLE_PET);
  const place = (scale: number) => {
    const picture = pet.scaled(scale);
    const left = Math.floor((size - picture.width) / 2);
    const top = Math.floor((size - picture.height) / 2);
    return { picture, left, top, fits: reachFromCenter(picture, size, left, top) <= safeRadius * size };
  };
  let best = place(1);
  if (!best.fits) throw new Error(`The pet doesn't fit in a ${size} px icon`);
  for (let next = place(2), scale = 3; next.fits; next = place(scale++)) best = next;
  return new Raster(size, size).fill(ICONS.appBackground).blit(best.picture, best.left, best.top);
}

/** Every file `npm run images` writes into public/, by name. */
export function previewFiles(deflate: Deflate): Record<string, Uint8Array | string> {
  return {
    'og-image.png': encodePng(previewRaster(), deflate),
    'favicon.svg': encodeSvg(iconRaster()),
    ...Object.fromEntries(
      Object.entries(ICONS.files).map(([name, icon]) => [
        name,
        encodePng(appIconRaster(icon.size, icon.safeRadius), deflate),
      ]),
    ),
  };
}
